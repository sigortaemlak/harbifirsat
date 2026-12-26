import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (body.password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
    }

    const supabaseAdmin = getAdminSupabase();
    const { data: product } = await supabaseAdmin
      .from('products')
      .select('*')
      .eq('id', body.id)
      .single();

    if (!product || !product.affiliate_url) {
      return NextResponse.json({ success: false });
    }

    const scraperKey = process.env.SCRAPER_API_KEY;
    const targetUrl = String(product.affiliate_url);
    const fetchUrl = scraperKey
      ? `https://scraperapi.com{scraperKey.trim()}&url=${encodeURIComponent(targetUrl)}&country_code=tr`
      : targetUrl;

    const res = await fetch(fetchUrl, { cache: 'no-store' });
    if (!res.ok) return NextResponse.json({ success: false });
    const html = await res.text();

    let rating = Number(product.rating || 0);
    let reviewCount = Number(product.review_count || 0);
    const reviews: { author: string; rating: string; text: string }[] = [];

    // 1. JSON-LD AggregateRating ve Review okuma (Trendyol, Hepsiburada, D&R, Columbia, Flo, Boyner vb.)
    const ldBlocks = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
    for (const m of ldBlocks) {
      try {
        const parsed = JSON.parse(m[1].trim());
        const items = Array.isArray(parsed) ? parsed : [parsed];
        for (const obj of items) {
          if (obj.aggregateRating) {
            const rv = parseFloat(String(obj.aggregateRating.ratingValue || '0').replace(',', '.'));
            const rc = parseInt(String(obj.aggregateRating.reviewCount || obj.aggregateRating.ratingCount || '0'), 10);
            if (rv > 0 && rv <= 5) rating = rv;
            if (rc > 0) reviewCount = rc;
          }
          if (Array.isArray(obj.review)) {
            for (const r of obj.review.slice(0, 3)) {
              const txt = String(r.reviewBody || r.description || '').trim();
              if (txt.length > 10) {
                reviews.push({
                  author: String(r.author?.name || r.author || 'Doğrulanmış Alıcı'),
                  rating: String(r.reviewRating?.ratingValue || '5'),
                  text: txt.slice(0, 260),
                });
              }
            }
          }
        }
      } catch {}
    }

    // 2. Amazon HTML yildiz ve yorum ayiklama
    if (reviewCount === 0) {
      const amzRating = html.match(/([0-9],[0-9])\s*\/\s*5\s*yıldız/i) || html.match(/class="a-icon-alt">([0-9],[0-9])/i);
      const amzCount = html.match(/id="acrCustomerReviewText"[^>]*>([0-9.]+)/i);
      if (amzRating) rating = parseFloat(amzRating[1].replace(',', '.'));
      if (amzCount) reviewCount = parseInt(amzCount[1].replace(/\./g, ''), 10);
    }

    if (reviewCount > 0 || reviews.length > 0) {
      await supabaseAdmin
        .from('products')
        .update({
          rating: rating > 0 ? rating : 4.8,
          review_count: reviewCount,
          ...(reviews.length > 0 ? { reviews } : {}),
        })
        .eq('id', product.id);
    }

    return NextResponse.json({ success: true, rating, reviewCount, reviewsCount: reviews.length });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
