import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';

export const maxDuration = 60;

export async function GET() {
  try {
    const supabaseAdmin = getAdminSupabase();
    const { data: products } = await supabaseAdmin
      .from('products')
      .select('id, title, price, original_price, affiliate_url, image_url')
      .eq('is_active', true)
      .eq('approval_status', 'APPROVED')
      .order('updated_at', { ascending: true, nullsFirst: true })
      .limit(50);

    if (!products || products.length === 0) {
      return NextResponse.json({ success: true, checked: 0, message: 'Denetlenecek aktif vitrin ürünü bulunamadı.' });
    }

    const scraperKey = process.env.SCRAPER_API_KEY;
    let deactivated = 0;
    let priceUpdated = 0;

    for (const p of products) {
      try {
        // 1. Görsel linki sağlammı?
        if (p.image_url) {
          const imgCheck = await fetch(p.image_url, { method: 'HEAD' }).catch(() => null);
          if (imgCheck && (imgCheck.status === 404 || imgCheck.status === 410)) {
            await supabaseAdmin.from('products').update({ is_active: false, updated_at: new Date().toISOString() }).eq('id', p.id);
            deactivated++;
            continue;
          }
        }

        if (!p.affiliate_url) continue;
        const targetUrl = String(p.affiliate_url);
        const fetchUrl = scraperKey
          ? `https://scraperapi.com{scraperKey.trim()}&url=${encodeURIComponent(targetUrl)}&country_code=tr`
          : targetUrl;

        const res = await fetch(fetchUrl, { cache: 'no-store' });
        if (res.status === 404 || res.status === 410) {
          await supabaseAdmin.from('products').update({ is_active: false, updated_at: new Date().toISOString() }).eq('id', p.id);
          deactivated++;
          continue;
        }
        if (!res.ok) {
          await supabaseAdmin.from('products').update({ updated_at: new Date().toISOString() }).eq('id', p.id);
          continue;
        }

        const html = await res.text();
        const lowerHtml = html.toLowerCase();

        // 2. Stok tükenmişse ürünü vitrinden kaldır
        if (
          lowerHtml.includes('bu ürün tükendi') ||
          lowerHtml.includes('stokta yok') ||
          lowerHtml.includes('currently unavailable') ||
          lowerHtml.includes('satışa kapalı')
        ) {
          await supabaseAdmin.from('products').update({ is_active: false, updated_at: new Date().toISOString() }).eq('id', p.id);
          deactivated++;
          continue;
        }

        // 3. Güncel gerçek satıcı fiyatını yakala ve değiştiyse güncelle
        const priceMatch = html.match(/"price"\s*:\s*"?([0-9]+(?:\.[0-9]+)?)"?/i);
        if (priceMatch) {
          const livePrice = parseFloat(priceMatch[1]);
          if (livePrice > 10 && Math.abs(livePrice - Number(p.price)) >= 2) {
            await supabaseAdmin
              .from('products')
              .update({
                price: livePrice,
                original_price: Number(p.original_price) > livePrice ? Number(p.original_price) : 0,
                updated_at: new Date().toISOString(),
              })
              .eq('id', p.id);
            priceUpdated++;
            continue;
          }
        }

        await supabaseAdmin.from('products').update({ updated_at: new Date().toISOString() }).eq('id', p.id);
      } catch {}
    }

    await supabaseAdmin.from('agent_logs').insert([{
      agent_name: 'Fiyat, Stok & Güvenlik Bekçisi Ajanı',
      action_summary: `${products.length} vitrin ürünü denetlendi: ${deactivated} tükenen/bozuk ürün kaldırıldı, ${priceUpdated} ürün fiyatı güncellendi.`,
      items_processed: products.length,
    }]);

    return NextResponse.json({
      success: true,
      checked: products.length,
      deactivated,
      priceUpdated,
      message: `${products.length} ürün denetlendi: ${deactivated} tükenen ürün kaldırıldı, ${priceUpdated} ürün fiyatı güncellendi.`,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
