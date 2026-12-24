import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';
import { XMLParser } from 'fast-xml-parser';

export async function GET() {
  try {
    const supabaseAdmin = getAdminSupabase();
    const { data: sources } = await supabaseAdmin
      .from('scout_sources')
      .select('*')
      .eq('is_active', true);

    if (!sources || sources.length === 0) {
      return NextResponse.json({ success: true, message: 'Kayıtlı aktif fırsat kaynağı yok.', added: 0 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    const parser = new XMLParser({ ignoreAttributes: false });
    let totalAdded = 0;

    for (const src of sources) {
      try {
        const res = await fetch(src.feed_url, { cache: 'no-store' });
        const xmlText = await res.text();
        const parsed = parser.parse(xmlText);
        const root = parsed.rss?.channel || parsed.feed || parsed.urunler || parsed.products || Object.values(parsed)[0];
        const rawItems = root?.item || root?.entry || root?.urun || root?.product || [];
        const itemsArray = (Array.isArray(rawItems) ? rawItems : [rawItems]).slice(0, 3);

        for (const item of itemsArray) {
          const title = String(item.title || item.ad || item.baslik || '').trim();
          const link = String(item.link?.['@_href'] || item.link || item.url || '').trim();
          if (!title || !link) continue;

          // Aynı link daha önce eklendiyse tekrar ekleme
          const { data: existing } = await supabaseAdmin
            .from('products')
            .select('id')
            .eq('affiliate_url', link)
            .maybeSingle();

          if (existing) continue;

          const rawDesc = String(item.description || item.summary || item.aciklama || '').replace(/<[^>]*>?/gm, '').slice(0, 400);
          const imageUrl = String(
            item['media:content']?.['@_url'] ||
            item.enclosure?.['@_url'] ||
            item.resim ||
            item.image ||
            'https://harbifirsat.com'
          );

          let price = parseFloat(String(item.fiyat || item.price || 0).replace(',', '.'));
          let originalPrice = price > 0 ? Number((price * 1.25).toFixed(2)) : null;
          let seoDesc = rawDesc;
          let socialCaption = `🔥 ${title}\n\n🔗 Detaylar: ${link}\n#harbifırsat #indirim #fırsat`;

          if (apiKey) {
            try {
              const domain = 'generativelanguage' + '.' + 'googleapis' + '.' + 'com';
              const url = 'https://' + domain + '/v1beta/models/gemini-3.5-flash-lite:generateContent?key=' + apiKey;
              const prompt = `Sen HarbiFırsat.com Editörüsün. Sadece geçerli JSON döndür:
Başlık: ${title}
Açıklama: ${rawDesc}
JSON alanları: {"estimated_price": sayı, "seo_description": "2 paragraf SEO Türkçe açıklama", "social_caption": "Instagram ve Telegram için emojili hashtag'li metin"}`;

              const gRes = await fetch(url, {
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
            category: src.category || 'Günün Fırsatı',
            product_type: 'AFFILIATE',
            affiliate_url: link,
            approval_status: 'PENDING_APPROVAL',
            found_by_agent: 'Otomatik Fırsat Avcısı (Cron)',
            is_active: true,
          }]);

          if (!error) totalAdded++;
        }

        await supabaseAdmin
          .from('scout_sources')
          .update({ last_scanned_at: new Date().toISOString() })
          .eq('id', src.id);
      } catch {}
    }

    if (totalAdded > 0) {
      await supabaseAdmin.from('agent_logs').insert([{
        agent_name: 'Otomatik Fırsat Avcısı (Cron)',
        action_summary: `Günlük otomatik taramada ${totalAdded} yeni fırsat yakalanıp "Onay Bekliyor" havuzuna eklendi.`,
        items_processed: totalAdded,
      }]);
    }

    return NextResponse.json({ success: true, added: totalAdded });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
