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

    const prompt = `Sen HarbiFırsat.com Kıdemli E-Ticaret İçerik ve Sosyal Medya Stratejistisin.
Aşağıdaki ürün için ikna edici, güven veren, Türkçe SEO uyumlu ürün açıklaması ve yüksek etkileşimli Instagram/Telegram paylaşım metni yaz. Sadece geçerli JSON döndür:

Ürün Adı: ${body.title}
Fırsat Fiyatı: ${body.price} TL
Eski Fiyat: ${body.original_price || 'Belirtilmemiş'} TL
Kategori: ${body.category || 'Günün Fırsatı'}

JSON formatı:
{
  "seo_description": "Ürünün öne çıkan faydalarını anlatan, akıcı 2 paragraf Türkçe SEO ürün açıklaması",
  "social_caption": "Instagram ve Telegram için dikkat çekici başlık, indirim vurgusu, madde işaretleri ve 5 adet alakalı Türkçe hashtag içeren paylaşım metni"
}`;

    const domain = ['generativelanguage', 'googleapis', 'com'].join('.');
    const models = ['gemini-3.5-flash-lite', 'gemini-2.5-flash'];
    let parsed: any = null;

    for (const model of models) {
      try {
        const url = `https://${domain}/v1beta/models/${model}:generateContent?key=${apiKey}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        });
        if (!res.ok) continue;
        const data = await res.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawText) {
          parsed = JSON.parse(rawText);
          break;
        }
      } catch {}
    }

    if (!parsed) {
      return NextResponse.json({ error: 'Yapay zekâ servisi şu an yoğun, birkaç saniye sonra tekrar deneyin.' }, { status: 503 });
    }

    if (body.productId) {
      const supabaseAdmin = getAdminSupabase();
      await supabaseAdmin
        .from('products')
        .update({
          description: parsed.seo_description,
          social_caption: parsed.social_caption,
          found_by_agent: 'Kıdemli İçerik & SEO Ajanı',
        })
        .eq('id', body.productId);
    }

    return NextResponse.json({
      success: true,
      seo_description: parsed.seo_description,
      social_caption: parsed.social_caption,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'İçerik oluşturma hatası' }, { status: 500 });
  }
}
