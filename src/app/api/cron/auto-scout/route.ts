import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';
import { XMLParser } from 'fast-xml-parser';
import { detectSmartCategory } from '@/lib/categorize';

async function fetchViaProAgent(targetUrl: string, scraperKey: string) {
  const apiHost = ['api', 'scraperapi', 'com'].join('.');
  const proxyUrl = `https://${apiHost}/?api_key=${scraperKey.trim()}&url=${encodeURIComponent(targetUrl)}&country_code=tr`;
  const res = await fetch(proxyUrl, { cache: 'no-store' });
  if (!res.ok) return null;
  return await res.text();
}

function parsePrice(val: any): number {
  if (!val) return 0;
  const cleaned = String(val).replace(/[^0-9.,]/g, '').trim();
  if (!cleaned) return 0;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    return parseFloat(cleaned.replace(/\./g, '').replace(',', '.')) || 0;
  }
  if (cleaned.includes(',')) {
    return parseFloat(cleaned.replace(',', '.')) || 0;
  }
  return parseFloat(cleaned) || 0;
}

export async function GET() {
  try {
    const supabaseAdmin = getAdminSupabase();
    const { data: settings } = await supabaseAdmin
      .from('social_settings')
      .select('amazon_tag')
      .eq('id', 1)
      .single();

    const amazonTag = settings?.amazon_tag?.trim() || 'harbifirsat0d-21';
    let totalAdded = 0;

    // 1. Kayıtlı XML Mağazalarından (Her mağazadan EN AZ 3 adet GERÇEK ÜSTÜ ÇİZİLİ İNDİRİMLİ ürün)
    const { data: dbSources } = await supabaseAdmin.from('scout_sources').select('*').eq('is_active', true);
    if (dbSources && dbSources.length > 0) {
      const shuffledSources = [...dbSources].sort(() => Math.random() - 0.5).slice(0, 3);
      const parser = new XMLParser({ ignoreAttributes: false });

      for (const src of shuffledSources) {
        let addedFromStore = 0;
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 8500);
          const res = await fetch(src.feed_url, { signal: controller.signal, cache: 'no-store' });
          clearTimeout(timer);
          if (!res.ok || !res.body) continue;

          const reader = res.body.getReader();
          const decoder = new TextDecoder('utf-8');
          let chunk = '';
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            chunk += decoder.decode(value, { stream: true });
            if (chunk.length > 1100000) { reader.cancel(); break; }
          }
          const lastClose = Math.max(chunk.lastIndexOf('</item>'), chunk.lastIndexOf('</product>'), chunk.lastIndexOf('</urun>'));
          if (lastClose > 0) {
            const closingTag = chunk.slice(lastClose, chunk.indexOf('>', lastClose) + 1);
            const rootTag = chunk.includes('<rss') ? '</channel></rss>' : (chunk.includes('<products') ? '</products>' : '</urunler>');
            chunk = chunk.slice(0, lastClose + closingTag.length) + '\n' + rootTag;
          }

          const parsed = parser.parse(chunk);
          const root = parsed.rss?.channel || parsed.feed || parsed.urunler || parsed.products || Object.values(parsed)[0];
          const rawItems = root?.item || root?.entry || root?.urun || root?.product || [];
          const itemsArray = Array.isArray(rawItems) ? rawItems : [rawItems];

          // Yalnızca gerçek üstü çizili indirimi olanları filtrele ve indirim oranına göre sırala
          const discountedItems = itemsArray
            .map((item: any) => {
              const listPrice = parsePrice(item['g:price'] || item.eski_fiyat || item.list_price || item.fiyat || item.price);
              const candidates = [
                item['g:sale_price'],
                item.sale_price,
                item.cart_price,
                item.sepet_fiyati,
                item.discount_price,
                item.indirimli_fiyat,
                item.special_price,
              ].map(parsePrice).filter((v) => v > 0 && v < listPrice);
              const salePrice = candidates.length > 0 ? Math.min(...candidates) : 0;
              const discountPct = salePrice > 0 && listPrice > salePrice ? ((listPrice - salePrice) / listPrice) * 100 : 0;
              return { item, listPrice, salePrice, discountPct };
            })
            .filter((x) => x.salePrice > 0 && x.listPrice > x.salePrice && x.discountPct >= 5)
            .sort((a, b) => b.discountPct - a.discountPct);

          for (const entry of discountedItems) {
            if (addedFromStore >= 3) break;
            const { item, listPrice, salePrice } = entry;
            const title = String(item.title || item['g:title'] || item.ad || item.baslik || '').trim();
            const link = String(item.link?.['@_href'] || item.link || item['g:link'] || item.url || '').trim();
            const image = String(
              item['g:image_link'] || item['media:content']?.['@_url'] || item.enclosure?.['@_url'] || item.resim || item.image || ''
            ).trim();

            if (!title || !link || !image) continue;

            const { data: exists } = await supabaseAdmin.from('products').select('id').eq('affiliate_url', link).maybeSingle();
            if (exists) continue;

            const { error } = await supabaseAdmin.from('products').insert([{
              title: title.slice(0, 140),
              description: `${title} — ${src.source_name} resmi mağaza kampanyası.`,
              social_caption: `🔥 ${title.slice(0, 90)}\n\n❌ Eski Fiyat: ${listPrice.toLocaleString('tr-TR')} TL\n💰 İndirimli Fiyat: ${salePrice.toLocaleString('tr-TR')} TL\n#harbifırsat #indirim #kampanya`,
              price: salePrice,
              original_price: listPrice,
              image_url: image,
              category: detectSmartCategory(title, src.source_name),
              product_type: 'AFFILIATE',
              affiliate_url: link,
              approval_status: 'PENDING_APPROVAL',
              found_by_agent: `${src.source_name} İndirim Avcısı`,
              is_active: true,
            }]);

            if (!error) {
              totalAdded++;
              addedFromStore++;
            }
          }
        } catch {}
      }
    }

    // 2. Amazon Türkiye Çok Satanlar (Yalnızca gerçek üstü çizili liste fiyatı olan EN AZ 3 ürün)
    const scraperKey = process.env.SCRAPER_API_KEY;
    if (scraperKey) {
      const amzHost = ['www', 'amazon', 'com', 'tr'].join('.');
      const categoryUrls = [
        { url: `https://${amzHost}/gp/bestsellers/electronics`, cat: 'Elektronik' },
        { url: `https://${amzHost}/gp/bestsellers/kitchen`, cat: 'Ev & Mutfak' },
        { url: `https://${amzHost}/gp/bestsellers/hpc`, cat: 'Kişisel Bakım' },
        { url: `https://${amzHost}/gp/bestsellers/sports`, cat: 'Spor & Outdoor' },
      ];

      const chosen = categoryUrls[Math.floor(Math.random() * categoryUrls.length)];
      const listHtml = await fetchViaProAgent(chosen.url, scraperKey);

      if (listHtml) {
        const asins = Array.from(new Set([...listHtml.matchAll(/\/dp\/([A-Z0-9]{10})/g)].map(m => m[1])))
          .sort(() => Math.random() - 0.5)
          .slice(0, 12);

        let amzAdded = 0;
        for (const asin of asins) {
          if (amzAdded >= 3) break;
          const prodUrl = `https://${amzHost}/dp/${asin}`;
          const affUrl = `${prodUrl}?tag=${amazonTag}`;

          const { data: exists } = await supabaseAdmin.from('products').select('id').eq('affiliate_url', affUrl).maybeSingle();
          if (exists) continue;

          const prodHtml = await fetchViaProAgent(prodUrl, scraperKey);
          if (!prodHtml) continue;

          const title = (prodHtml.match(/id="productTitle"[^>]*>\s*([^<]+)\s*</i)?.[1] || '').trim();
          const image = prodHtml.match(/"hiRes"\s*:\s*"(https:\/\/m\.media-amazon\.com\/images\/I\/[^"]+)"/i)?.[1]
            || prodHtml.match(/"large"\s*:\s*"(https:\/\/m\.media-amazon\.com\/images\/I\/[^"]+)"/i)?.[1];
          const priceStr = prodHtml.match(/class="a-price-whole">([0-9.]+)/i)?.[1];
          const price = priceStr ? parseFloat(priceStr.replace(/\./g, '')) : 0;

          const basisMatch = prodHtml.match(/class="a-price a-text-price"[^>]*>[\s\S]*?<span class="a-offscreen">([0-9.,]+)/i);
          const oldPrice = basisMatch ? parsePrice(basisMatch[1]) : 0;

          // Sadece gerçek üstü çizili liste fiyatı varsa ekle
          if (!title || !image || !price || oldPrice <= price) continue;

          const { error } = await supabaseAdmin.from('products').insert([{
            title: title.slice(0, 140),
            description: `${title} — Amazon Türkiye çok satanlar listesinde yer alan güncel fırsat ürünü.`,
            social_caption: `🔥 ${title.slice(0, 90)}\n\n❌ Eski Fiyat: ${oldPrice.toLocaleString('tr-TR')} TL\n💰 İndirimli Fiyat: ${price.toLocaleString('tr-TR')} TL\n#harbifırsat #indirim #amazonfırsatları`,
            price,
            original_price: oldPrice,
            image_url: image,
            category: detectSmartCategory(title, chosen.cat),
            product_type: 'AFFILIATE',
            affiliate_url: affUrl,
            approval_status: 'PENDING_APPROVAL',
            found_by_agent: 'Amazon Türkiye Çok Satanlar İndirim Ajanı',
            is_active: true,
          }]);

          if (!error) {
            totalAdded++;
            amzAdded++;
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      added: totalAdded,
      message: `Tarama tamamlandı! Mağazalardan ve Amazon çok satanlardan ${totalAdded} adet gerçek üstü çizili indirimli ürün eklendi.`,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
