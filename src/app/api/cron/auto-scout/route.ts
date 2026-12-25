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

export async function GET(req: Request) {
  try {
    // Güvenlik Kontrolü: Sadece Vercel Cron veya Admin Paneli tetikleyebilir
    const authHeader = req.headers.get('authorization');
    const urlObj = new URL(req.url);
    const adminPass = urlObj.searchParams.get('key');
    const isVercelCron = authHeader === `Bearer ${process.env.CRON_SECRET}`;
    const isAdminTrigger = adminPass && adminPass === process.env.ADMIN_PASSWORD;

    if (process.env.CRON_SECRET && !isVercelCron && !isAdminTrigger) {
      return NextResponse.json({ error: 'Yetkisiz ajan tetikleme isteği engellendi.' }, { status: 401 });
    }

    const supabaseAdmin = getAdminSupabase();
    const { data: settings } = await supabaseAdmin
      .from('social_settings')
      .select('amazon_tag')
      .eq('id', 1)
      .single();

    const amazonTag = settings?.amazon_tag?.trim() || 'harbifirsat0d-21';
    let totalAdded = 0;

    // 1. Kayıtlı XML Mağaza Beslemelerini (ReklamAction / Admitad) tara
    const { data: dbSources } = await supabaseAdmin
      .from('scout_sources')
      .select('*')
      .eq('is_active', true);

    if (dbSources && dbSources.length > 0) {
      const parser = new XMLParser({ ignoreAttributes: false });
      for (const src of dbSources) {
        try {
          const res = await fetch(src.feed_url, { cache: 'no-store' });
          if (!res.ok) continue;
          const parsed = parser.parse(await res.text());
          const root = parsed.rss?.channel || parsed.feed || parsed.urunler || parsed.products || Object.values(parsed)[0];
          const rawItems = root?.item || root?.entry || root?.urun || root?.product || [];
          const itemsArray = (Array.isArray(rawItems) ? rawItems : [rawItems]).slice(0, 10);

          for (const item of itemsArray) {
            if (totalAdded >= 5) break;
            const title = String(item.title || item['g:title'] || item.ad || item.baslik || '').trim();
            const link = String(item.link?.['@_href'] || item.link || item['g:link'] || item.url || '').trim();
            const image = String(
              item['g:image_link'] ||
              item['media:content']?.['@_url'] ||
              item.enclosure?.['@_url'] ||
              item.resim ||
              item.image ||
              ''
            ).trim();

            const rawPrice = String(item['g:sale_price'] || item['g:price'] || item.fiyat || item.price || '0');
            const price = parseFloat(rawPrice.replace(/[^0-9.,]/g, '').replace(',', '.')) || 0;
            const rawOldPrice = String(item['g:price'] || item.eski_fiyat || '0');
            const oldPrice = parseFloat(rawOldPrice.replace(/[^0-9.,]/g, '').replace(',', '.')) || 0;

            if (!title || !link || !image || !price) continue;

            const { data: exists } = await supabaseAdmin
              .from('products')
              .select('id')
              .eq('affiliate_url', link)
              .maybeSingle();

            if (exists) continue;

            const { error } = await supabaseAdmin.from('products').insert([{
              title: title.slice(0, 140),
              description: `${title} — ${src.source_name} resmi mağaza kampanyası. Doğrudan satıcı güvencesiyle inceleyip sipariş verebilirsiniz.`,
              social_caption: `🔥 ${title.slice(0, 90)}\n\n💰 Fırsat Fiyatı: ${price.toLocaleString('tr-TR')} ₺\n#harbifırsat #indirim #kampanya`,
              price,
              original_price: oldPrice > price ? oldPrice : Number((price * 1.2).toFixed(2)),
              image_url: image,
              category: detectSmartCategory(title, src.source_name),
              product_type: 'AFFILIATE',
              affiliate_url: link,
              approval_status: 'PENDING_APPROVAL',
              found_by_agent: `${src.source_name} XML Ajanı`,
              is_active: true,
            }]);

            if (!error) totalAdded++;
          }
        } catch {}
      }
    }

    // 2. Amazon Türkiye Çok Satanlar Taraması (ScraperAPI)
    const scraperKey = process.env.SCRAPER_API_KEY;
    if (totalAdded < 4 && scraperKey) {
      const amzHost = ['www', 'amazon', 'com', 'tr'].join('.');
      const categoryUrls = [
        { url: `https://${amzHost}/gp/bestsellers/electronics`, cat: 'Elektronik' },
        { url: `https://${amzHost}/gp/bestsellers/kitchen`, cat: 'Ev & Mutfak' },
        { url: `https://${amzHost}/gp/bestsellers/hpc`, cat: 'Kişisel Bakım' },
      ];

      const chosen = categoryUrls[Math.floor(Math.random() * categoryUrls.length)];
      const listHtml = await fetchViaProAgent(chosen.url, scraperKey);

      if (listHtml) {
        const asins = Array.from(new Set([...listHtml.matchAll(/\/dp\/([A-Z0-9]{10})/g)].map(m => m[1]))).slice(0, 8);

        for (const asin of asins) {
          if (totalAdded >= 5) break;
          const prodUrl = `https://${amzHost}/dp/${asin}`;
          const affUrl = `${prodUrl}?tag=${amazonTag}`;

          const { data: exists } = await supabaseAdmin
            .from('products')
            .select('id')
            .eq('affiliate_url', affUrl)
            .maybeSingle();

          if (exists) continue;

          const prodHtml = await fetchViaProAgent(prodUrl, scraperKey);
          if (!prodHtml) continue;

          const title = (prodHtml.match(/id="productTitle"[^>]*>\s*([^<]+)\s*</i)?.[1] || '').trim();
          const image = prodHtml.match(/"hiRes"\s*:\s*"(https:\/\/m\.media-amazon\.com\/images\/I\/[^"]+)"/i)?.[1]
            || prodHtml.match(/"large"\s*:\s*"(https:\/\/m\.media-amazon\.com\/images\/I\/[^"]+)"/i)?.[1];
          const priceStr = prodHtml.match(/class="a-price-whole">([0-9.]+)/i)?.[1];
          const price = priceStr ? parseFloat(priceStr.replace(/\./g, '')) : 0;

          if (!title || !image || !price) continue;

          const { error } = await supabaseAdmin.from('products').insert([{
            title: title.slice(0, 140),
            description: `${title} — Amazon Türkiye çok satanlar listesinde yer alan güncel fırsat ürünü. Doğrudan satıcı sayfasından inceleyip güvenle sipariş verebilirsiniz.`,
            social_caption: `🔥 ${title.slice(0, 90)}\n\n💰 Fırsat Fiyatı: ${price.toLocaleString('tr-TR')} ₺\n#harbifırsat #indirim #amazonfırsatları`,
            price,
            original_price: Number((price * 1.18).toFixed(2)),
            image_url: image,
            category: detectSmartCategory(title, chosen.cat),
            product_type: 'AFFILIATE',
            affiliate_url: affUrl,
            approval_status: 'PENDING_APPROVAL',
            found_by_agent: 'Kıdemli E-Ticaret Veri Ajanı',
            is_active: true,
          }]);

          if (!error) totalAdded++;
        }
      }
    }

    await supabaseAdmin.from('agent_logs').insert([{
      agent_name: 'Kıdemli Çoklu Mağaza Veri Ajanı',
      action_summary: `Otomatik tarama tamamlandı: ${totalAdded} adet birebir fotoğraflı fırsat ürünü onay havuzuna eklendi.`,
      items_processed: totalAdded,
    }]);

    return NextResponse.json({ success: true, added: totalAdded });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
