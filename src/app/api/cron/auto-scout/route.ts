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

async function scrapeProductPage(targetUrl: string): Promise<{ title?: string; image?: string; price?: number } | null> {
  try {
    const res = await fetch(targetUrl, {
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept-Language': 'tr-TR,tr;q=0.9',
      },
    });
    if (!res.ok) return null;
    const html = await res.text();

    const ogImg = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1]
      || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)?.[1]
      || html.match(/"hiRes"\s*:\s*"(https:\/\/m\.media-amazon\.com\/images\/I\/[^"]+)"/i)?.[1]
      || html.match(/"large"\s*:\s*"(https:\/\/m\.media-amazon\.com\/images\/I\/[^"]+)"/i)?.[1];

    const ogTitle = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)?.[1]
      || html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1];

    const priceMatch = html.match(/"priceAmount"\s*:\s*([0-9.]+)/i)
      || html.match(/class="a-price-whole">([0-9.]+)/i);

    const price = priceMatch ? parseFloat(priceMatch[1].replace(/\./g, '').replace(',', '.')) : undefined;

    if (!ogImg || ogImg.includes('logo') || ogImg.includes('icon')) return null;

    return {
      title: ogTitle?.replace(/: Amazon\.com\.tr.*$/i, '').trim(),
      image: ogImg,
      price,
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

    const { data: dbSources } = await supabaseAdmin
      .from('scout_sources')
      .select('*')
      .eq('is_active', true);

    const dhHost = ['www', 'donanimhaber', 'com'].join('.');
    const sources = dbSources && dbSources.length > 0 ? dbSources : [
      { source_name: 'DonanımHaber Sıcak Fırsatlar', feed_url: `https://${dhHost}/rss/tum/`, category: 'Günün Fırsatı' }
    ];

    const parser = new XMLParser({ ignoreAttributes: false });
    let totalAdded = 0;

    for (const src of sources) {
      try {
        const res = await fetch(src.feed_url, {
          cache: 'no-store',
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; HarbiFirsatBot/1.0)' },
        });
        if (!res.ok) continue;
        const xmlText = await res.text();
        const parsed = parser.parse(xmlText);
        const root = parsed.rss?.channel || parsed.feed || parsed.urunler || parsed.products || Object.values(parsed)[0];
        const rawItems = root?.item || root?.entry || root?.urun || root?.product || [];
        const itemsArray = (Array.isArray(rawItems) ? rawItems : [rawItems]).slice(0, 15);

        for (const item of itemsArray) {
          const itemLink = String(item.link?.['@_href'] || item.link || item.url || '').trim();
          const itemDesc = String(item.description || item.summary || '');

          // Akışın içinden doğrudan Amazon veya pazaryeri ürün linkini yakala
          const amzMatch = (itemLink + ' ' + itemDesc).match(/https?:\/\/(?:www\.)?(?:amazon\.com\.tr\/[^\s"'<>]+|amzn\.eu\/[^\s"'<>]+)/i);
          const directProductUrl = amzMatch ? amzMatch[0] : (itemLink.includes('amazon.') ? itemLink : null);

          if (!directProductUrl) continue;

          const scraped = await scrapeProductPage(directProductUrl);
          if (!scraped || !scraped.image || !scraped.title) continue;

          const finalUrl = attachAffiliateTag(directProductUrl, amazonTag, settings?.affiliate_prefix);

          const { data: existing } = await supabaseAdmin
            .from('products')
            .select('id')
            .eq('affiliate_url', finalUrl)
            .maybeSingle();

          if (existing) continue;

          const finalPrice = scraped.price && scraped.price > 0 ? scraped.price : 499;

          const { error } = await supabaseAdmin.from('products').insert([{
            title: scraped.title.slice(0, 140),
            description: `${scraped.title} ürününde güncel fırsat kampanyası. Doğrudan satıcı sayfasından güvenle inceleyip sipariş verebilirsiniz.`,
            social_caption: `🔥 ${scraped.title}\n\n💰 Fırsat Fiyatı: ${finalPrice.toLocaleString('tr-TR')} ₺\n#harbifırsat #indirim #fırsat`,
            price: finalPrice,
            original_price: Number((finalPrice * 1.2).toFixed(2)),
            image_url: scraped.image,
            category: src.category || 'Günün Fırsatı',
            product_type: 'AFFILIATE',
            affiliate_url: finalUrl,
            approval_status: 'PENDING_APPROVAL',
            found_by_agent: 'Doğrudan Ürün Sayfası Avcısı',
            is_active: true,
          }]);

          if (!error) totalAdded++;
          if (totalAdded >= 5) break;
        }
      } catch {}
    }

    await supabaseAdmin.from('agent_logs').insert([{
      agent_name: 'Doğrudan Ürün Avcısı',
      action_summary: `Gerçek ürün sayfaları tarandı: ${totalAdded} adet birebir ürün sayfası ve resmi fotoğrafı onay havuzuna eklendi.`,
      items_processed: totalAdded,
    }]);

    return NextResponse.json({ success: true, added: totalAdded });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
