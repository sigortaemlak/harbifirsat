import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';
import { XMLParser } from 'fast-xml-parser';

function attachAffiliateTag(rawUrl: string, amazonTag?: string | null, affiliatePrefix?: string | null): string {
  try {
    const clean = rawUrl.trim();
    if (amazonTag && clean.includes('amazon.')) {
      const u = new URL(clean);
      u.searchParams.set('tag', amazonTag.trim());
      return u.toString();
    }
    if (affiliatePrefix && !clean.startsWith(affiliatePrefix.trim())) {
      return affiliatePrefix.trim() + encodeURIComponent(clean);
    }
    return clean;
  } catch {
    return rawUrl;
  }
}

export async function GET(req: Request) {
  try {
    const origin = new URL(req.url).origin;
    const supabaseAdmin = getAdminSupabase();
    const { data: settings } = await supabaseAdmin
      .from('social_settings')
      .select('amazon_tag, affiliate_prefix')
      .eq('id', 1)
      .single();

    const { data: dbSources } = await supabaseAdmin
      .from('scout_sources')
      .select('*')
      .eq('is_active', true);

    const gHost = ['news', 'google', 'com'].join('.');
    const dhHost = ['www', 'donanimhaber', 'com'].join('.');

    const defaultSources = [
      {
        source_name: 'DonanımHaber Sıcak Fırsatlar',
        feed_url: `https://${dhHost}/rss/tum/`,
        category: 'Elektronik & Teknoloji',
      },
      {
        source_name: 'Türkiye İndirim & Kampanya Akışı',
        feed_url: `https://${gHost}/rss/search?q=${encodeURIComponent('amazon.com.tr indirim OR fırsat')}&hl=tr&gl=TR&ceid=TR:tr`,
        category: 'Amazon Fırsatları',
      },
      {
        source_name: 'Süpermarket & Ev İndirimleri',
        feed_url: `https://${gHost}/rss/search?q=${encodeURIComponent('büyük indirim kampanya fiyat düştü')}&hl=tr&gl=TR&ceid=TR:tr`,
        category: 'Günün Fırsatı',
      },
    ];

    const sources = dbSources && dbSources.length > 0 ? dbSources : defaultSources;
    const apiKey = process.env.GEMINI_API_KEY;
    const parser = new XMLParser({ ignoreAttributes: false });
    let totalAdded = 0;

    for (const src of sources) {
      try {
        const res = await fetch(src.feed_url, {
          cache: 'no-store',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
            'Accept': 'application/rss+xml, application/xml, text/xml, */*',
          },
        });
        if (!res.ok) continue;

        const xmlText = await res.text();
        const parsed = parser.parse(xmlText);
        const root = parsed.rss?.channel || parsed.feed || parsed.urunler || parsed.products || Object.values(parsed)[0];
        const rawItems = root?.item || root?.entry || root?.urun || root?.product || [];
        const itemsArray = (Array.isArray(rawItems) ? rawItems : [rawItems]).slice(0, 4);

        for (const item of itemsArray) {
          const rawTitle = String(item.title || item.ad || item.baslik || '').trim();
          const rawLink = String(item.link?.['@_href'] || item.link || item.url || '').trim();
          if (!rawTitle || !rawLink) continue;

          // Eğer Amazon sayfasıysa doğrudan kendi komisyon tag'imizi ekle, değilse arama linki oluştur
          const amzHost = ['www', 'amazon', 'com', 'tr'].join('.');
          const searchFallback = `https://${amzHost}/s?k=${encodeURIComponent(rawTitle.slice(0, 50))}&tag=${settings?.amazon_tag || 'harbifirsat0d-21'}`;
          const targetUrl = rawLink.includes('amazon.')
            ? attachAffiliateTag(rawLink, settings?.amazon_tag, settings?.affiliate_prefix)
            : searchFallback;

          const { data: existing } = await supabaseAdmin
            .from('products')
            .select('id')
            .eq('title', rawTitle.slice(0, 140))
            .maybeSingle();

          if (existing) continue;

          const rawDesc = String(item.description || item.summary || item.aciklama || '').replace(/<[^>]*>?/gm, '').slice(0, 500);
          const imageUrl = String(
            item['media:content']?.['@_url'] ||
            item.enclosure?.['@_url'] ||
            item.resim ||
            item.image ||
            `${origin}/logo.png`
          );

          let cleanTitle = rawTitle;
          let price = parseFloat(String(item.fiyat || item.price || 0).replace(',', '.'));
          let originalPrice = price > 0 ? Number((price * 1.25).toFixed(2)) : null;
          let category = src.category || 'Günün Fırsatı';
          let seoDesc = rawDesc || `${rawTitle} ürününde güncel fırsat ve kampanya detaylarını inceleyin.`;
          let socialCaption = `🔥 ${rawTitle}\n\n#harbifırsat #indirim #fırsat`;

          if (apiKey) {
            try {
              const domain = ['generativelanguage', 'googleapis', 'com'].join('.');
              const url = `https://${domain}/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;
              const prompt = `Sen HarbiFırsat.com Kıdemli Fırsat Avcısı ve İçerik Editörüsün. Aşağıdaki haber/fırsat başlığını e-ticaret fırsat ürününe dönüştür. Sadece geçerli JSON döndür:
Başlık: ${rawTitle}
Açıklama: ${rawDesc}

JSON alanları:
{
  "clean_title": "Ürün veya kampanya odaklı temiz, ilgi çekici Türkçe başlık",
  "price": Metinde fiyat geçiyorsa sayı olarak yaz, geçmiyorsa 499 yaz,
  "original_price": İndirimsiz tahmini eski fiyat (sayı olarak, indirimli fiyattan yüksek olsun),
  "category": "Elektronik, Ev & Yaşam, Moda, Kozmetik veya Süpermarket",
  "seo_description": "Ürün veya kampanya avantajını anlatan 2 paragraf SEO Türkçe açıklama",
  "social_caption": "Instagram ve Telegram için emojili, indirim vurgulu, hashtag'li paylaşım metni"
}`;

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
              if (parsedAi.clean_title) cleanTitle = parsedAi.clean_title;
              if (parsedAi.seo_description) seoDesc = parsedAi.seo_description;
              if (parsedAi.social_caption) socialCaption = parsedAi.social_caption;
              if (parsedAi.category) category = parsedAi.category;
              if (parsedAi.price && Number(parsedAi.price) > 0) {
                price = Number(parsedAi.price);
                originalPrice = parsedAi.original_price && Number(parsedAi.original_price) > price
                  ? Number(parsedAi.original_price)
                  : Number((price * 1.25).toFixed(2));
              }
            } catch {}
          }

          const { error } = await supabaseAdmin.from('products').insert([{
            title: cleanTitle.slice(0, 140),
            description: seoDesc,
            social_caption: socialCaption,
            price: price || 499,
            original_price: originalPrice || 649,
            image_url: imageUrl,
            category,
            product_type: 'AFFILIATE',
            affiliate_url: targetUrl,
            approval_status: 'PENDING_APPROVAL',
            found_by_agent: 'Otomatik Fırsat Avcısı Ajanı',
            is_active: true,
          }]);

          if (!error) totalAdded++;
        }
      } catch {}
    }

    await supabaseAdmin.from('agent_logs').insert([{
      agent_name: 'Fırsat Avcısı Ajanı',
      action_summary: `Otomatik fırsat avı tamamlandı: ${totalAdded} yeni fırsat "Onay Bekliyor" havuzuna eklendi.`,
      items_processed: totalAdded,
    }]);

    return NextResponse.json({ success: true, added: totalAdded });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
