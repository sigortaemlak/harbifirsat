import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (body.password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'Yetkisiz erişim!' }, { status: 401 });
    }

    const targetId = body.productId || body.id;
    const supabaseAdmin = getAdminSupabase();
    const { data: product } = await supabaseAdmin
      .from('products')
      .select('*')
      .eq('id', targetId)
      .single();

    if (!product) {
      return NextResponse.json({ error: 'Ürün bulunamadı!' }, { status: 404 });
    }

    const { data: settings } = await supabaseAdmin
      .from('social_settings')
      .select('*')
      .eq('id', 1)
      .single();

    const publicSite = 'https://harbifirsat.com';
    const productUrl = `${publicSite}/urun/${product.id}`;
    const posterUrl = `${publicSite}/api/og-card/${product.id}/poster.jpg?v=${Date.now()}`;

    const discount =
      product.original_price && Number(product.original_price) > Number(product.price)
        ? Math.round(((Number(product.original_price) - Number(product.price)) / Number(product.original_price)) * 100)
        : 0;

    const captionText = (
      product.social_caption ||
      `🔥 ${discount > 0 ? `%${discount} İNDİRİM! ` : ''}${product.title}\n\n💰 Fırsat Fiyatı: ${Number(product.price).toLocaleString('tr-TR')} TL\n#harbifırsat #indirim #fırsat #kampanya`
    ).slice(0, 850);

    const results: string[] = [];
    const errors: string[] = [];

    // 1. Telegram Kanal Gönderimi (Bağımsız blok - Make.com'u asla engellemez)
    if (settings?.telegram_bot_token && settings?.telegram_chat_id) {
      try {
        const tgHost = ['api', 'telegram', 'org'].join('.');
        let imgRes = await fetch(posterUrl).catch(() => null);
        if (!imgRes || !imgRes.ok) {
          imgRes = await fetch(product.image_url).catch(() => null);
        }

        if (imgRes && imgRes.ok) {
          const imgBlob = await imgRes.blob();
          const formData = new FormData();
          formData.append('chat_id', settings.telegram_chat_id.trim());
          formData.append('photo', imgBlob, 'firsat.png');
          formData.append('caption', `${captionText}\n\n🛒 Hemen İncele: ${productUrl}`);

          const tgRes = await fetch(`https://${tgHost}/bot${settings.telegram_bot_token.trim()}/sendPhoto`, {
            method: 'POST',
            body: formData,
          });
          const tgData = await tgRes.json();
          if (tgRes.ok && tgData.ok) {
            results.push('Telegram');
          } else {
            errors.push(`Telegram: ${tgData.description || 'Hata'}`);
          }
        }
      } catch (e: any) {
        errors.push(`Telegram: ${e.message}`);
      }
    }

    // 2. Make.com Webhook (Instagram, Facebook, X/Buffer)
    if (settings?.webhook_url) {
      try {
        const whRes = await fetch(settings.webhook_url.trim(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: product.title,
            price: `${Number(product.price).toLocaleString('tr-TR')} TL`,
            original_price: product.original_price,
            discount_percent: discount,
            category: product.category,
            caption: `${captionText.trim()}\n\n🛒 Hemen İncele: ${productUrl}`,
            product_url: productUrl,
            poster_image_url: posterUrl,
            raw_image_url: product.image_url,
          }),
        });
        if (whRes.ok) {
          results.push('Instagram, Facebook & X (Make.com)');
        } else {
          errors.push(`Make.com HTTP ${whRes.status}`);
        }
      } catch (e: any) {
        errors.push(`Make.com: ${e.message}`);
      }
    }

    if (results.length === 0) {
      return NextResponse.json(
        { error: errors.join(' | ') || 'Hiçbir sosyal medya kanalı aktif değil.' },
        { status: 400 }
      );
    }

    await supabaseAdmin.from('agent_logs').insert([
      {
        agent_name: 'Sosyal Medya Dağıtım Ajanı',
        action_summary: `"${String(product.title).slice(0, 35)}..." afişi ile şurada paylaşıldı: ${results.join(', ')}`,
        items_processed: 1,
      },
    ]);

    return NextResponse.json({
      success: true,
      channels: results,
      message: `Paylaşıldı: ${results.join(', ')}`,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Paylaşım hatası' }, { status: 500 });
  }
}
