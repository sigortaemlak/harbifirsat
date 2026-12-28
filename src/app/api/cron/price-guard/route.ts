import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';

export const maxDuration = 30;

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
    const { data: products } = await supabaseAdmin
      .from('products')
      .select('id, title, price, original_price, affiliate_url, image_url')
      .eq('is_active', true)
      .eq('approval_status', 'APPROVED')
      .order('created_at', { ascending: true })
      .limit(5);

    if (!products || products.length === 0) {
      return NextResponse.json({ success: true, checked: 0, message: 'Denetlenecek aktif ürün yok.' });
    }

    // Rastgele 3 ürün seç (her dakika farklı ürünleri 0 kredi harcayarak denetler)
    const sample = [...products].sort(() => Math.random() - 0.5).slice(0, 3);
    let deactivated = 0;
    let priceUpdated = 0;

    for (const p of sample) {
      try {
        // 1. Görsel linki sağlammı?
        if (p.image_url) {
          const imgCheck = await fetch(p.image_url, { method: 'HEAD' }).catch(() => null);
          if (imgCheck && (imgCheck.status === 404 || imgCheck.status === 410)) {
            await supabaseAdmin.from('products').update({ is_active: false }).eq('id', p.id);
            deactivated++;
            continue;
          }
        }

        if (!p.affiliate_url) continue;
        // Doğrudan ücretsiz fetch (ScraperAPI kredisi harcamaz!)
        const res = await fetch(String(p.affiliate_url), {
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; HarbiFirsatGuard/1.0)' },
          cache: 'no-store',
        }).catch(() => null);

        if (!res) continue;
        const finalUrl = (res.url || "").toLowerCase();
        if (
          res.status === 404 ||
          res.status === 410 ||
          finalUrl.includes("reklamaction.com") ||
          finalUrl.includes("reklamstore.com")
        ) {
          await supabaseAdmin.from('products').update({ is_active: false }).eq('id', p.id);
          deactivated++;
          continue;
        }
        if (!res.ok) continue;

        const html = await res.text();
        const lowerHtml = html.toLowerCase();

        if (
          lowerHtml.includes('bu ürün tükendi') ||
          lowerHtml.includes('stokta yok') ||
          lowerHtml.includes('currently unavailable') ||
          lowerHtml.includes('satışa kapalı') ||
          lowerHtml.includes('kampanya aktif değil') ||
          lowerHtml.includes('kampanya sona erdi') ||
          lowerHtml.includes('offer is not active') ||
          lowerHtml.includes('sayfa bulunamadı')
        ) {
          await supabaseAdmin.from('products').update({ is_active: false }).eq('id', p.id);
          deactivated++;
          continue;
        }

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

    return NextResponse.json({
      success: true,
      checked: sample.length,
      deactivated,
      priceUpdated,
      message: `${sample.length} ürün (0 kredi) denetlendi: ${deactivated} kaldırıldı, ${priceUpdated} fiyat güncellendi.`,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
