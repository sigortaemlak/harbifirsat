import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (body.password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'Yetkisiz erişim!' }, { status: 401 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'Vercel üzerinde GEMINI_API_KEY tanımlı değil! Settings -> Environment Variables kısmını kontrol edip Redeploy yapın.' }, { status: 500 });
    }

    const prompt = `Sen HarbiFırsat.com Kıdemli İçerik ve Sosyal Medya Yöneticisisin.
Ürün: ${body.title}
Fırsat Fiyatı: ${body.price} TL
Eski Fiyat: ${body.original_price || 'Yok'} TL
Kategori: ${body.category || 'Fırsat'}

Sadece geçerli JSON döndür:
{
  "seo_description": "Ürün detay sayfası için ikna edici 2 paragraf Türkçe SEO açıklaması.",
  "social_caption": "Instagram ve Telegram için emojili, indirim oranını vurgulayan, hashtag'li paylaşım metni."
}`;

    const geminiHost = ['generativelanguage', 'googleapis', 'com'].join('.');
    const geminiPath = `/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);

    const geminiRes = await fetch(`https://${geminiHost}${geminiPath}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    });

    clearTimeout(timeoutId);

    const geminiData = await geminiRes.json();
    if (!geminiRes.ok) {
      throw new Error(geminiData?.error?.message || `Gemini API Hatası (${geminiRes.status})`);
    }

    const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error('Yapay zeka boş yanıt döndürdü.');
    }

    const parsed = JSON.parse(rawText);
    const supabaseAdmin = getAdminSupabase();

    if (body.productId) {
      await supabaseAdmin
        .from('products')
        .update({
          description: parsed.seo_description,
          social_caption: parsed.social_caption,
          found_by_agent: 'Gemini İçerik & Sosyal Medya Ajanı',
        })
        .eq('id', body.productId);
    }

    await supabaseAdmin.from('agent_logs').insert([{
      agent_name: 'İçerik & Sosyal Medya Ajanı',
      action_summary: `"${String(body.title).slice(0, 40)}..." için SEO açıklaması ve sosyal medya metni üretildi.`,
      items_processed: 1,
    }]);

    return NextResponse.json({
      success: true,
      seo_description: parsed.seo_description,
      social_caption: parsed.social_caption,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.name === 'AbortError' ? 'Yapay zeka yanıt süresi doldu, tekrar deneyin.' : (err.message || 'Ajan hatası') },
      { status: 500 }
    );
  }
}
