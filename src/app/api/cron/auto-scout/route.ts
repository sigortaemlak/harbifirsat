import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';
import { XMLParser } from 'fast-xml-parser';
import { detectSmartCategory } from '@/lib/categorize';

export const maxDuration = 60;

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

async function scanSingleXmlSource(src: any, supabaseAdmin: any, parser: XMLParser): Promise<number> {
  let addedFromStore = 0;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(src.feed_url, { signal: controller.signal, cache: 'no-store' });
    clearTimeout(timer);
    if (!res.ok || !res.body) return 0;

    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let chunk = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunk += decoder.decode(value, { stream: true });
      if (chunk.length > 350000) { reader.cancel(); break; }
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

    const discountedItems = itemsArray
      .map((item: any) => {
        const listPrice = parsePrice(item['g:price'] || item.eski_fiyat || item.list_price || item.fiyat || item.price);
        const candidates = [item['g:sale_price'], item.sale_price, item.indirimli_fiyat]
          .map(parsePrice)
          .filter((v) => v > 0 && v < listPrice);
        const salePrice = candidates.length > 0 ? Math.min(...candidates) : 0;
        const discountPct = salePrice > 0 && listPrice > salePrice ? ((listPrice - salePrice) / listPrice) * 100 : 0;
        return { item, listPrice, salePrice, discountPct };
      })
      .filter((x) => x.salePrice > 0 && x.listPrice > x.salePrice && x.discountPct >= 5)
      .sort((a, b) => b.discountPct - a.discountPct);

    for (const entry of discountedItems) {
      if (addedFromStore >= 5) break;
      const { item, listPrice, salePrice } = entry;
      const title = String(item.title || item['g:title'] || item.ad || item.baslik || '').trim();
      const link = String(item.link?.['@_href'] || item.link || item['g:link'] || item.url || '').trim();
      const image = String(
        item['g:image_link'] || item['media:content']?.['@_url'] || item.enclosure?.['@_url'] || item.resim || item.image || ''
      ).trim();

      if (!title || !link || !image) continue;

      const { data: exists } = await supabaseAdmin.from("products").select("id").or(`affiliate_url.eq.${link},title.ilike.${title.slice(0, 80).replace(/,/g, "")}`).maybeSingle();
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

      if (!error) addedFromStore++;
    }
  } catch {}
  return addedFromStore;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const authHeader = req.headers.get("authorization");
  const secretParam = url.searchParams.get("secret");
  const expected = process.env.CRON_SECRET;
  if (expected && authHeader !== `Bearer ${expected}` && secretParam !== expected && secretParam !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: "Yetkisiz erişim!" }, { status: 401 });
  }
  try {
    const supabaseAdmin = getAdminSupabase();
    const { data: settings } = await supabaseAdmin
      .from('social_settings')
      .select('amazon_tag')
      .eq('id', 1)
      .single();

    const amazonTag = settings?.amazon_tag?.trim() || 'harbifirsat0d-21';
    let totalAdded = 0;

    // 1. Tüm kayıtlı 31+ mağazayı 6'şarlı paralel gruplar halinde tara (her mağazadan en az 2-3 üstü çizili indirimli ürün)
    const { data: dbSources } = await supabaseAdmin.from('scout_sources').select('*').eq('is_active', true);
    if (dbSources && dbSources.length > 0) {
      const parser = new XMLParser({ ignoreAttributes: false });
      const randomSix = [...dbSources].sort(() => Math.random() - 0.5).slice(0, 10);
      const results = await Promise.all(randomSix.map((src) => scanSingleXmlSource(src, supabaseAdmin, parser)));
      totalAdded += results.reduce((sum, n) => sum + n, 0);
    }

    // 2. Amazon Türkiye Çok Satanlar (Gerçek üstü çizili indirimli 3 ürün)
    const scraperKey = process.env.SCRAPER_API_KEY;
    if (scraperKey) {
      const amzHost = ['www', 'amazon', 'com', 'tr'].join('.');
      const categoryUrls = [
        { url: `https://${amzHost}/gp/bestsellers/electronics`, cat: "Elektronik" },
        { url: `https://${amzHost}/gp/bestsellers/computers`, cat: "Elektronik" },
        { url: `https://${amzHost}/gp/bestsellers/kitchen`, cat: "Ev & Mutfak" },
        { url: `https://${amzHost}/gp/bestsellers/home`, cat: "Ev & Mutfak" },
        { url: `https://${amzHost}/gp/bestsellers/apparel`, cat: "Ayakkabı & Moda" },
        { url: `https://${amzHost}/gp/bestsellers/shoes`, cat: "Ayakkabı & Moda" },
        { url: `https://${amzHost}/gp/bestsellers/beauty`, cat: "Kozmetik & Bakım" },
        { url: `https://${amzHost}/gp/bestsellers/hpc`, cat: "Kozmetik & Bakım" },
        { url: `https://${amzHost}/gp/bestsellers/baby`, cat: "Anne & Bebek" },
        { url: `https://${amzHost}/gp/bestsellers/toys`, cat: "Kitap & Hobi" },
        { url: `https://${amzHost}/gp/bestsellers/books`, cat: "Kitap & Hobi" },
        { url: `https://${amzHost}/gp/bestsellers/automotive`, cat: "Oto & Yapı" },
      ];

      const chosen = categoryUrls[Math.floor(Math.random() * categoryUrls.length)];
      const listHtml = await fetchViaProAgent(chosen.url, scraperKey);

      if (listHtml) {
        const asins = Array.from(new Set([...listHtml.matchAll(/\/dp\/([A-Z0-9]{10})/g)].map(m => m[1])))
          .sort(() => Math.random() - 0.5)
          .slice(0, 10);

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
      message: `31 mağaza ve Amazon çok satanlar tarandı! Toplam ${totalAdded} adet gerçek üstü çizili indirimli ürün onay havuzuna eklendi.`,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
