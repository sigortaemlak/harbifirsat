import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';

export async function GET() {
  try {
    const supabaseAdmin = getAdminSupabase();
    const { data: products } = await supabaseAdmin
      .from('products')
      .select('id, title, price, original_price, affiliate_url, image_url')
      .eq('is_active', true)
      .eq('approval_status', 'APPROVED')
      .order('created_at', { ascending: true })
      .limit(12);

    if (!products || products.length === 0) {
      return NextResponse.json({ success: true, checked: 0 });
    }

    const scraperKey = process.env.SCRAPER_API_KEY;
    let deactivated = 0;
    let priceUpdated = 0;

    for (const p of products) {
      try {
        // 1. Görsel linki hâlâ çalışıyor mu?
        if (p.image_url) {
          const imgCheck = await fetch(p.image_url, { method: 'HEAD' }).catch(() => null);
          if (imgCheck && imgCheck.status === 404) {
            await supabaseAdmin.from('products').update({ is_active: false }).eq('id', p.id);
            deactivated++;
            continue;
          }
        }

        // 2. Satıcı sayfası stok ve güncel fiyat denetimi
        if (!p.affiliate_url) continue;
        const targetUrl = String(p.affiliate_url);
        const fetchUrl = scraperKey
          ? `https://scraperapi.com{scraperKey.trim()}&url=${encodeURIComponent(targetUrl)}&country_code=tr`
          : targetUrl;

        const res = await fetch(fetchUrl, { cache: 'no-store' });
        if (res.status === 404 || res.status === 410) {
          await supabaseAdmin.from('products').update({ is_active: false }).eq('id', p.id);
          deactivated++;
          continue;
        }
        if (!res.ok) continue;

        const html = await res.text();
        const lowerHtml = html.toLowerCase();

        // Stok tükendi ibaresi varsa ürünü vitrinden kaldır
        if (
          lowerHtml.includes('bu ürün tükendi') ||
          lowerHtml.includes('stokta yok') ||
          lowerHtml.includes('currently unavailable') ||
          lowerHtml.includes('satışa kapalı')
        ) {
          await supabaseAdmin.from('products').update({ is_active: false }).eq('id', p.id);
          deactivated++;
          continue;
        }

        // JSON-LD içerisinden güncel gerçek satıcı fiyatını yakala
        const priceMatch = html.match(/"price"\s*:\s*"?([0-9]+(?:\.[0-9]+)?)"?/i);
        if (priceMatch) {
          const livePrice = parseFloat(priceMatch[1]);
          if (livePrice > 10 && Math.abs(livePrice - Number(p.price)) >= 2) {
            await supabaseAdmin
              .from('products')
              .update({
                price: livePrice,
                original_price: Number(p.original_price) > livePrice ? Number(p.original_price) : 0,
              })
              .eq('id', p.id);
            priceUpdated++;
          }
        }
      } catch {}
    }

    await supabaseAdmin.from('agent_logs').insert([{
      agent_name: 'Fiyat, Stok & Güvenlik Bekçisi Ajanı',
      action_summary: `${products.length} vitrin ürünü denetlendi: ${deactivated} tükenen/bozuk ürün kaldırıldı, ${priceUpdated} ürün fiyatı güncellendi.`,
      items_processed: products.length,
    }]);

    return NextResponse.json({ success: true, checked: products.length, deactivated, priceUpdated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
