import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (body.password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'Yetkisiz erişim!' }, { status: 401 });
    }

    const supabaseAdmin = getAdminSupabase();
    const { data: product } = await supabaseAdmin
      .from('products')
      .select('*')
      .eq('id', body.productId)
      .single();

    if (!product) {
      return NextResponse.json({ error: 'Ürün bulunamadı!' }, { status: 404 });
    }

    const { data: settings } = await supabaseAdmin
      .from('social_settings')
      .select('*')
      .eq('id', 1)
      .single();

    const origin = new URL(req.url).origin;
    const productUrl = `${origin}/urun/${product.id}`;
    const posterUrl = `${origin}/api/og-card/${product.id}`;

    const discount = product.original_price && product.original_price > product.price
      ? Math.round(((product.original_price - product.price) / product.original_price) * 100)
      : 0;

    const captionText = product.social_caption ||
      `🔥 ${discount > 0 ? `%${discount} İNDİRİM! ` : ''}${product.title}\n\n💰 Fırsat Fiyatı: ${Number(product.price).toLocaleString('tr-TR')} ₺\n🔗 Hemen İncele: ${productUrl}\n\n#harbifırsat #indirim #fırsat #kampanya`;

    const results: string[] = [];

    // 1. Telegram Kanalına Otomatik Afiş + Metin Gönderimi
    if (settings?.telegram_bot_token && settings?.telegram_chat_id) {
      const tgHost = ['api', 'telegram', 'org'].join('.');
      const tgUrl = `https://${tgHost}/bot${settings.telegram_bot_token}/sendPhoto`;

      const tgRes = await fetch(tgUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: settings.telegram_chat_id,
          photo: posterUrl,
          caption: `${captionText}\n\n👉 ${productUrl}`,
        }),
      });

      if (tgRes.ok) {
        results.push('Telegram');
      } else {
        const errData = await tgRes.json();
        results.push(`Telegram Hata (${errData.description || 'Bilinmiyor'})`);
      }
    }

    // 2. Webhook Üzerinden Instagram, Facebook, X, Pinterest Dağıtımı
    if (settings?.webhook_url) {
      const whRes = await fetch(settings.webhook_url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: product.title,
          price: product.price,
          original_price: product.original_price,
          discount_percent: discount,
          category: product.category,
          caption: captionText,
          product_url: productUrl,
          poster_image_url: posterUrl,
          raw_image_url: product.image_url,
        }),
      });
      if (whRes.ok) {
        results.push('Çoklu Sosyal Medya Webhook');
      }
    }

    if (results.length === 0) {
      return NextResponse.json({
        error: 'Önce "Sosyal Medya Ayarları" sekmesinden Telegram veya Webhook bilgilerinizi kaydedin!',
      }, { status: 400 });
    }

    await supabaseAdmin.from('agent_logs').insert([{
      agent_name: 'Sosyal Medya Dağıtım Ajanı',
      action_summary: `"${String(product.title).slice(0, 35)}..." afişi ile birlikte şurada paylaşıldı: ${results.join(', ')}`,
      items_processed: 1,
    }]);

    return NextResponse.json({ success: true, channels: results });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Paylaşım hatası' }, { status: 500 });
  }
}
