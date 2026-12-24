import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';
import { XMLParser } from 'fast-xml-parser';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (body.password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'Yetkisiz erişim!' }, { status: 401 });
    }

    const supabaseAdmin = getAdminSupabase();
    const apiKey = process.env.GEMINI_API_KEY;
    const feedUrl = body.feedUrl;

    if (!feedUrl) {
      return NextResponse.json({ error: 'Lütfen taranacak bir RSS veya XML fırsat adresi girin.' }, { status: 400 });
    }

    const res = await fetch(feedUrl, { cache: 'no-store' });
    const xmlText = await res.text();
    const parser = new XMLParser({ ignoreAttributes: false });
    const parsed = parser.parse(xmlText);

    const root = parsed.rss?.channel || parsed.feed || parsed.urunler || parsed.products || Object.values(parsed)[0];
    const rawItems = root?.item || root?.entry || root?.urun || root?.product || [];
    const itemsArray = (Array.isArray(rawItems) ? rawItems : [rawItems]).slice(0, 5);

    let addedCount = 0;

    for (const item of itemsArray) {
      const title = String(item.title || item.ad || item.baslik || '').trim();
      const link = String(item.link?.['@_href'] || item.link || item.url || '').trim();
      const rawDesc = String(item.description || item.summary || item.aciklama || '').replace(/<[^>]*>?/gm, '').slice(0, 400);
      const imageUrl = String(
        item['media:content']?.['@_url'] ||
        item.enclosure?.['@_url'] ||
        item.resim ||
        item.image ||
        'https://harbifirsat.com'
      );

      if (!title || !link) continue;

      let price = parseFloat(String(item.fiyat || item.price || 0).replace(',', '.'));
      let originalPrice = price > 0 ? Number((price * 1.25).toFixed(2)) : null;
      let category = String(item.category || body.category || 'Günün Fırsatı');
      let seoDesc = rawDesc;
      let socialCaption = `🔥 ${title}\n\n🔗 Detaylar: ${link}\n#harbifırsat #indirim #fırsat`;

      if (apiKey) {
        try {
          const geminiHost = ['generativelanguage', 'googleapis', 'com'].join('.');
          const geminiPath = `/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
          const prompt = `Sen HarbiFırsat.com Fırsat Avcısı ve İçerik Editörüsün. Aşağıdaki ham ilanı incele ve SADECE geçerli JSON döndür:
Başlık: ${title}
Açıklama: ${rawDesc}

JSON alanları:
- "clean_title": Dikkat çekici, temiz Türkçe fırsat başlığı
- "estimated_price": Metinde fiyat geçiyorsa sayı olarak yaz, geçmiyorsa 100 yaz
- "category": Uygun tek kelimelik kategori (Elektronik, Moda, Ev, Market, Genel)
- "seo_description": 2 paragraf SEO uyumlu Türkçe ürün/fırsat açıklaması
- "social_caption": Instagram ve Telegram için emojili, hashtag'li paylaşım metni`;

          const gRes = await fetch(`https://${geminiHost}${geminiPath}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: 'application/json' },
            }),
          });
          const gData = await gRes.json();
          const parsedAi = JSON.parse(gData?.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
          if (parsedAi.seo_description) seoDesc = parsedAi.seo_description;
          if (parsedAi.social_caption) socialCaption = parsedAi.social_caption;
          if (parsedAi.category) category = parsedAi.category;
          if (!price && parsedAi.estimated_price) {
            price = Number(parsedAi.estimated_price);
            originalPrice = Number((price * 1.2).toFixed(2));
          }
        } catch {}
      }

      const { error } = await supabaseAdmin.from('products').insert([{
        title: title.slice(0, 140),
        description: seoDesc,
        social_caption: socialCaption,
        price: price || 99,
        original_price: originalPrice,
        image_url: imageUrl,
        category,
        product_type: 'AFFILIATE',
        affiliate_url: link,
        approval_status: 'PENDING_APPROVAL',
        found_by_agent: 'Fırsat Avcısı Ajanı',
        is_active: true,
      }]);

      if (!error) addedCount++;
    }

    await supabaseAdmin.from('agent_logs').insert([{
      agent_name: 'Fırsat Avcısı Ajanı',
      action_summary: `Kaynak tarandı ve ${addedCount} yeni fırsat "Onay Bekliyor" havuzuna eklendi.`,
      items_processed: addedCount,
    }]);

    return NextResponse.json({ success: true, added: addedCount });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Fırsat avcısı hatası' }, { status: 500 });
  }
}
