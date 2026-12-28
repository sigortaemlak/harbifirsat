import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body.manualOnly) {
      return NextResponse.json({ success: true, skipped: true, message: "Otomatik paylaşım kapalı." });
    }
    if (body.password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'Yetkisiz erişim!' }, { status: 401 });
    }

    const supabaseAdmin = getAdminSupabase();
    const { data: product } = await supabaseAdmin
      .from('products')
      .select('*')
      .eq('id', body.productId || body.id)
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
    const posterUrl = `${origin}/api/og-card/${product.id}/poster.jpg?v=${Date.now()}`;

    const discount = product.original_price && product.original_price > product.price
      ? Math.round(((product.original_price - product.price) / product.original_price) * 100)
      : 0;

    const captionText = (product.social_caption ||
      `🔥 ${discount > 0 ? `%${discount} İNDİRİM! ` : ''}${product.title}\n\n💰 Fırsat Fiyatı: ${Number(product.price).toLocaleString('tr-TR')} ₺\n\n#harbifırsat #indirim #fırsat #kampanya`).slice(0, 850);

    const results: string[] = [];

    if (settings?.telegram_bot_token && settings?.telegram_chat_id) {
      const tgHost = ['api', 'telegram', 'org'].join('.');
      const imgRes = await fetch(posterUrl);

      if (imgRes.ok) {
        const imgBlob = await imgRes.blob();
        const formData = new FormData();
        formData.append('chat_id', settings.telegram_chat_id.trim());
        formData.append('photo', imgBlob, 'firsat.png');
        formData.append('caption', `${captionText}\n\n👉 Hemen İncele: ${productUrl}`);

        const tgRes = await fetch(`https://${tgHost}/bot${settings.telegram_bot_token.trim()}/sendPhoto`, {
          method: 'POST',
          body: formData,
        });
        const tgData = await tgRes.json();
        if (tgRes.ok && tgData.ok) {
          results.push('Telegram');
        } else {
          throw new Error(`Telegram Hatası: ${tgData.description || 'Bot kanala yönetici olarak eklenmemiş olabilir.'}`);
        }
      } else {
        throw new Error('Afiş görseli oluşturulamadı.');
      }
    }

    if (settings?.webhook_url) {
      const whRes = await fetch(settings.webhook_url.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: product.title,
          price: `${Number(product.price).toLocaleString("tr-TR")} TL`,
          original_price: product.original_price,
          discount_percent: discount,
          category: product.category,
          caption: `${String(captionText).trim()}\n\n`,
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
