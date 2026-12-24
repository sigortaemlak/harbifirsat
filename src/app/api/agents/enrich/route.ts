import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (body.password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'Yetkisiz erişim!' }, { status: 401 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'GEMINI_API_KEY tanımlı değil!' }, { status: 500 });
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

    const domain = 'generativelanguage' + '.' + 'googleapis' + '.' + 'com';
    const url = 'https://' + domain + '/v1beta/models/gemini-3.5-flash-lite:generateContent?key=' + apiKey;

    const geminiRes = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    });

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
    return NextResponse.json({ error: err.message || 'Ajan hatası' }, { status: 500 });
  }
}
