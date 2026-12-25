import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';

async function fetchViaProAgent(targetUrl: string, scraperKey: string) {
  const apiHost = ['api', 'scraperapi', 'com'].join('.');
  const proxyUrl = `https://${apiHost}/?api_key=${scraperKey.trim()}&url=${encodeURIComponent(targetUrl)}&country_code=tr`;
  const res = await fetch(proxyUrl, { cache: 'no-store' });
  if (!res.ok) return null;
  return await res.text();
}

export async function GET() {
  try {
    const scraperKey = process.env.SCRAPER_API_KEY;
    if (!scraperKey) {
      return NextResponse.json({
        error: 'Vercel üzerinde SCRAPER_API_KEY tanımlı değil!',
      }, { status: 500 });
    }

    const supabaseAdmin = getAdminSupabase();
    const { data: settings } = await supabaseAdmin
      .from('social_settings')
      .select('amazon_tag')
      .eq('id', 1)
      .single();

    const amazonTag = settings?.amazon_tag?.trim() || 'harbifirsat0d-21';
    const amzHost = ['www', 'amazon', 'com', 'tr'].join('.');

    const categoryUrls = [
      { url: `https://${amzHost}/gp/bestsellers/electronics`, cat: 'Elektronik' },
      { url: `https://${amzHost}/gp/bestsellers/kitchen`, cat: 'Ev & Mutfak' },
      { url: `https://${amzHost}/gp/bestsellers/hpc`, cat: 'Kişisel Bakım' },
    ];

    const chosen = categoryUrls[Math.floor(Math.random() * categoryUrls.length)];
    const listHtml = await fetchViaProAgent(chosen.url, scraperKey);

    if (!listHtml) {
      return NextResponse.json({ error: 'Amazon listesine şu an ulaşılamadı, tekrar deneyin.' }, { status: 502 });
    }

    const asins = Array.from(new Set([...listHtml.matchAll(/\/dp\/([A-Z0-9]{10})/g)].map(m => m[1]))).slice(0, 8);
    let totalAdded = 0;

    for (const asin of asins) {
      if (totalAdded >= 4) break;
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
        category: chosen.cat,
        product_type: 'AFFILIATE',
        affiliate_url: affUrl,
        approval_status: 'PENDING_APPROVAL',
        found_by_agent: 'Kıdemli E-Ticaret Veri Ajanı',
        is_active: true,
      }]);

      if (!error) totalAdded++;
    }

    await supabaseAdmin.from('agent_logs').insert([{
      agent_name: 'Kıdemli E-Ticaret Veri Ajanı',
      action_summary: `${chosen.cat} kategorisi tarandı: ${totalAdded} adet birebir fotoğraflı Amazon Türkiye ürünü onay havuzuna eklendi.`,
      items_processed: totalAdded,
    }]);

    return NextResponse.json({ success: true, added: totalAdded });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
