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

    const prompt = `Sen HarbiFırsat.com adlı Türkiye'nin en sıcak indirim ve e-ticaret sitesinin Kıdemli İçerik ve Sosyal Medya Yöneticisisin.
Aşağıdaki ürün için iki şey üret ve SADECE geçerli bir JSON formatında yanıt ver:
Ürün: ${body.title}
Fırsat Fiyatı: ${body.price} TL
Eski Fiyat: ${body.original_price || 'Belirtilmemiş'} TL
Kategori: ${body.category || 'Fırsat'}

İstenen JSON alanları:
1. "seo_description": Ürün detay sayfası için ikna edici, akıcı, 2-3 paragraflık Türkçe SEO ürün açıklaması.
2. "social_caption": Instagram ve Telegram kanalında paylaşılacak, emojili, dikkat çekici, fiyat avantajını vurgulayan ve sonunda "Detaylar ve link biyografide / harbifirsat.com'da!" yazan hashtag'li paylaşım metni.`;

        const geminiHost = ["generativelanguage", "googleapis", "com"].join(".");
    const geminiPath = `/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    const geminiRes = await fetch(
      `https://${geminiHost}${geminiPath}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      }
    );


    const geminiData = await geminiRes.json();
    const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error('Yapay zeka yanıt üretemedi.');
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
      action_summary: `"${String(body.title).slice(0, 40)}..." için SEO açıklaması ve sosyal medya afiş metni üretildi.`,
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
