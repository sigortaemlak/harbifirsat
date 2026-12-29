import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  if (searchParams.get('password') !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: 'Yetkisiz erişim!' }, { status: 401 });
  }

  const supabase = getAdminSupabase();
  const { data: settings } = await supabase
    .from('social_settings')
    .select('telegram_bot_token, telegram_chat_id')
    .eq('id', 1)
    .single();

  if (!settings?.telegram_bot_token || !settings?.telegram_chat_id) {
    return NextResponse.json({ error: 'Telegram bot ayarları eksik.' }, { status: 400 });
  }

  const token = settings.telegram_bot_token.trim();
  const chatId = settings.telegram_chat_id.trim();
  const tgHost = ['api', 'telegram', 'org'].join('.');
  const siteUrl = 'https://' + 'https://harbifirsat.com';

  const welcomeText = [
    '🔥 *HARBİFIRSAT RESMİ İNDİRİM KANALINA HOŞ GELDİNİZ!*',
    '',
    'Türkiye’nin en güvenilir indirim ve kampanya radarındasınız. Burada her gün yapay zeka ve editör ekibimizin doğruladığı *gerçek indirimli* fırsatlar paylaşılır:',
    '',
    '✅ *Hatalı Fiyat & Flaş İndirimler* (%50 – %85 arası fırsatlar)',
    '✅ *Resmi Mağaza Garantisi* (Nike, adidas, Puma, Koton, Philips, Stanley, Apple ve 30+ resmi satıcı)',
    '✅ *Son 30 Günün En Düşük Fiyatı* doğrulaması',
    '',
    '🛒 *Tüm Aktif Fırsatları ve Kategorileri İncele:*',
    siteUrl,
    '',
    '🔔 *İpucu:* Kanal bildirimlerini açık tutun, stoklar tükenmeden fırsatları ilk siz yakalayın!',
  ].join('\n');

  const sendRes = await fetch(`https://${tgHost}/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: welcomeText,
      parse_mode: 'Markdown',
      disable_web_page_preview: false,
    }),
  });
  const sendData = await sendRes.json();

  if (!sendRes.ok || !sendData.ok) {
    return NextResponse.json({ error: sendData.description || 'Mesaj gönderilemedi' }, { status: 500 });
  }

  const msgId = sendData.result?.message_id;
  if (msgId) {
    await fetch(`https://${tgHost}/bot${token}/pinChatMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        message_id: msgId,
        disable_notification: true,
      }),
    }).catch(() => null);
  }

  return NextResponse.json({
    success: true,
    pinned_message_id: msgId,
    message: 'Telegram kanalına Hoş Geldiniz rehberi gönderildi ve en üste sabitlendi!',
  });
}
