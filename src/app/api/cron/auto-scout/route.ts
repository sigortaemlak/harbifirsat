import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';
import { XMLParser } from 'fast-xml-parser';

function attachAffiliateTag(rawUrl: string, amazonTag: string, affiliatePrefix?: string | null): string {
  try {
    const u = new URL(rawUrl.trim());
    if (u.hostname.includes('amazon.')) {
      u.searchParams.set('tag', amazonTag);
      return u.toString();
    }
    if (affiliatePrefix && !rawUrl.startsWith(affiliatePrefix.trim())) {
      return affiliatePrefix.trim() + encodeURIComponent(rawUrl.trim());
    }
    return rawUrl.trim();
  } catch {
    return rawUrl.trim();
  }
}

async function scrapeAmazonProduct(asinOrUrl: string, amazonTag: string, category: string) {
  try {
    const amzHost = ['www', 'amazon', 'com', 'tr'].join('.');
    const cleanUrl = asinOrUrl.startsWith('http')
      ? asinOrUrl.split('?')[0].split('/ref=')[0]
      : `https://${amzHost}/dp/${asinOrUrl}`;

    const res = await fetch(cleanUrl, {
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept-Language': 'tr-TR,tr;q=0.9',
      },
    });
    if (!res.ok) return null;
    const html = await res.text();

    const title = (
      html.match(/id="productTitle"[^>]*>\s*([^<]+)\s*</i)?.[1]
      || html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)?.[1]
      || ''
    ).replace(/: Amazon\.com\.tr.*$/i, '').trim();

    const image = html.match(/"hiRes"\s*:\s*"(https:\/\/m\.media-amazon\.com\/images\/I\/[^"]+)"/i)?.[1]
      || html.match(/"large"\s*:\s*"(https:\/\/m\.media-amazon\.com\/images\/I\/[^"]+)"/i)?.[1]
      || html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1];

    const priceWhole = html.match(/class="a-price-whole">([0-9.]+)/i)?.[1];
    const price = priceWhole ? parseFloat(priceWhole.replace(/\./g, '')) : 0;

    if (!title || !image || image.includes('logo') || image.includes('icon')) return null;

    const u = new URL(cleanUrl);
    u.searchParams.set('tag', amazonTag);

    return {
      title: title.slice(0, 140),
      image_url: image,
      price: price > 0 ? price : 599,
      original_price: Number(((price > 0 ? price : 599) * 1.2).toFixed(2)),
      affiliate_url: u.toString(),
      category,
    };
  } catch {
    return null;
  }
}

export async function GET() {
  try {
    const supabaseAdmin = getAdminSupabase();
    const { data: settings } = await supabaseAdmin
      .from('social_settings')
      .select('amazon_tag, affiliate_prefix')
      .eq('id', 1)
      .single();

    const amazonTag = settings?.amazon_tag?.trim() || 'harbifirsat0d-21';
    const amzHost = ['www', 'amazon', 'com', 'tr'].join('.');
    let totalAdded = 0;

    // 1. Önce kullanıcının eklediği özel XML/RSS ürün beslemeleri varsa onları tara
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
          const root = parsed.rss?.channel || parsed.feed || parsed.urunler || Object.values(parsed)[0];
          const rawItems = root?.item || root?.entry || root?.urun || [];
          for (const item of (Array.isArray(rawItems) ? rawItems : [rawItems]).slice(0, 8)) {
            const rawLink = String(item.link?.['@_href'] || item.link || '').trim();
            if (!rawLink.includes('amazon.')) continue;
            const prod = await scrapeAmazonProduct(rawLink, amazonTag, src.category || 'Günün Fırsatı');
            if (!prod) continue;

            const { data: exists } = await supabaseAdmin.from('products').select('id').eq('affiliate_url', prod.affiliate_url).maybeSingle();
            if (exists) continue;

            const { error } = await supabaseAdmin.from('products').insert([{
              ...prod,
              description: `${prod.title} ürününde güncel fırsat fiyatı. Doğrudan Amazon Türkiye üzerinden güvenle inceleyebilirsiniz.`,
              social_caption: `🔥 ${prod.title}\n\n💰 Fırsat Fiyatı: ${prod.price.toLocaleString('tr-TR')} ₺\n#harbifırsat #indirim #fırsat`,
              product_type: 'AFFILIATE',
              approval_status: 'PENDING_APPROVAL',
              found_by_agent: 'Katalog Ürün Avcısı',
              is_active: true,
            }]);
            if (!error) totalAdded++;
          }
        } catch {}
      }
    }

    // 2. Amazon Türkiye Resmi Çok Satanlar Sayfalarından Doğrudan Ürün Sayfası (/dp/ASIN) Çek
    if (totalAdded === 0) {
      const bestsellerPages = [
        { url: `https://${amzHost}/gp/bestsellers/electronics`, category: 'Elektronik' },
        { url: `https://${amzHost}/gp/bestsellers/kitchen`, category: 'Ev & Mutfak' },
        { url: `https://${amzHost}/gp/bestsellers/hpc`, category: 'Kişisel Bakım' },
      ];

      const collectedAsins: { asin: string; category: string }[] = [];

      for (const page of bestsellerPages) {
        try {
          const r = await fetch(page.url, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
              'Accept-Language': 'tr-TR,tr;q=0.9',
            },
          });
          if (!r.ok) continue;
          const html = await r.text();
          const matches = [...html.matchAll(/\/dp\/([A-Z0-9]{10})/g)].map(m => m[1]);
          const uniqueAsins = Array.from(new Set(matches)).slice(0, 4);
          uniqueAsins.forEach(asin => collectedAsins.push({ asin, category: page.category }));
        } catch {}
      }

      for (const item of collectedAsins) {
        if (totalAdded >= 5) break;
        const prod = await scrapeAmazonProduct(item.asin, amazonTag, item.category);
        if (!prod) continue;

        const { data: exists } = await supabaseAdmin
          .from('products')
          .select('id')
          .eq('affiliate_url', prod.affiliate_url)
          .maybeSingle();

        if (exists) continue;

        const { error } = await supabaseAdmin.from('products').insert([{
          ...prod,
          description: `${prod.title} — Amazon Türkiye çok satanlar listesinde öne çıkan fırsat ürünü. Doğrudan satıcı sayfasından inceleyip sipariş verebilirsiniz.`,
          social_caption: `🔥 ${prod.title}\n\n💰 Fırsat Fiyatı: ${prod.price.toLocaleString('tr-TR')} ₺\n#harbifırsat #indirim #amazonfırsatları`,
          product_type: 'AFFILIATE',
          approval_status: 'PENDING_APPROVAL',
          found_by_agent: 'Amazon Çok Satanlar Doğrudan Avcısı',
          is_active: true,
        }]);

        if (!error) totalAdded++;
      }
    }

    await supabaseAdmin.from('agent_logs').insert([{
      agent_name: 'Doğrudan Ürün Avcısı',
      action_summary: `Amazon Türkiye çok satan ürün sayfaları tarandı: ${totalAdded} adet birebir ürün sayfası ve resmi fotoğrafı onay havuzuna eklendi.`,
      items_processed: totalAdded,
    }]);

    return NextResponse.json({ success: true, added: totalAdded });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
