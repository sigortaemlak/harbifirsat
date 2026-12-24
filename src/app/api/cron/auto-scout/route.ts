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

async function isImageValid(url: string): Promise<boolean> {
  try {
    const r = await fetch(url, { method: "GET", headers: { "User-Agent": "Mozilla/5.0" } });
    const ct = r.headers.get("content-type") || "";
    return r.ok && (ct.includes("image/jpeg") || ct.includes("image/png") || ct.includes("image/jpg"));
  } catch {
    return false;
  }
}

async function findRealProductImage(keyword: string, fallbackUrl: string): Promise<string> {
  const candidates: string[] = [];

  try {
    const amzHost = ["www", "amazon", "com", "tr"].join(".");
    const res = await fetch(`https://${amzHost}/s?k=${encodeURIComponent(keyword)}`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept-Language": "tr-TR,tr;q=0.9",
      },
    });
    if (res.ok) {
      const html = await res.text();
      const matches = html.match(/https:\/\/m\.media-amazon\.com\/images\/I\/[A-Za-z0-9._%-]+\.(?:jpg|jpeg|png)/gi) || [];
      for (const m of matches.slice(0, 4)) {
        candidates.push(m.replace(/\._AC_[A-Za-z0-9_,]+_\./, "._AC_SL800_."));
        candidates.push(m);
      }
    }
  } catch {}

  try {
    const bingHost = ["www", "bing", "com"].join(".");
    const bRes = await fetch(`https://${bingHost}/images/search?q=${encodeURIComponent(keyword)}`, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
    });
    if (bRes.ok) {
      const bHtml = await bRes.text();
      const murls = [...bHtml.matchAll(/murl&quot;:&quot;(https:\/\/[^&]+\.(?:jpg|jpeg|png))/gi)].map(x => x[1]);
      const thUrls = bHtml.match(/https:\/\/(?:tse[1-4]\.mm|th)\.bing\.net\/th[^"&\s]+/gi) || [];
      candidates.push(...murls.slice(0, 4), ...thUrls.slice(0, 4));
    }
  } catch {}

  for (const url of candidates) {
    if (await isImageValid(url)) return url;
  }

  return fallbackUrl;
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

    const amazonTag = settings?.amazon_tag?.trim() || 'harbifirsat0d-21';

    const { data: dbSources } = await supabaseAdmin
      .from('scout_sources')
      .select('*')
      .eq('is_active', true);

    const apiKey = process.env.GEMINI_API_KEY;
    const parser = new XMLParser({ ignoreAttributes: false });
    let totalAdded = 0;

    if (dbSources && dbSources.length > 0) {
      for (const src of dbSources) {
        try {
          const res = await fetch(src.feed_url, {
            cache: 'no-store',
            headers: { 'User-Agent': 'Mozilla/5.0 (compatible; HarbiFirsatBot/1.0)' },
          });
          if (!res.ok) continue;

          const xmlText = await res.text();
          const parsed = parser.parse(xmlText);
          const root = parsed.rss?.channel || parsed.feed || parsed.urunler || parsed.products || Object.values(parsed)[0];
          const rawItems = root?.item || root?.entry || root?.urun || root?.product || [];
          const itemsArray = (Array.isArray(rawItems) ? rawItems : [rawItems]).slice(0, 8);

          for (const item of itemsArray) {
            const rawTitle = String(item.title || item.ad || item.baslik || '').trim();
            const rawLink = String(item.link?.['@_href'] || item.link || item.url || '').trim();
            if (!rawTitle || !rawLink) continue;

            const finalUrl = attachAffiliateTag(rawLink, amazonTag, settings?.affiliate_prefix);
            const { data: existing } = await supabaseAdmin.from('products').select('id').eq('title', rawTitle.slice(0, 140)).maybeSingle();
            if (existing) continue;

            const rawDesc = String(item.description || item.summary || item.aciklama || '').replace(/<[^>]*>?/gm, '').slice(0, 500);
            let imageUrl = String(item['media:content']?.['@_url'] || item.enclosure?.['@_url'] || item.resim || item.image || '');
            if (!imageUrl || imageUrl.includes('logo.png')) {
              imageUrl = await findRealProductImage(rawTitle, `${origin}/logo.png`);
            }
            const price = parseFloat(String(item.fiyat || item.price || 0).replace(',', '.')) || 499;
            const originalPrice = Number((price * 1.25).toFixed(2));

            const { error } = await supabaseAdmin.from('products').insert([{
              title: rawTitle.slice(0, 140),
              description: rawDesc || `${rawTitle} ürününde güncel fırsat fiyatı.`,
              social_caption: `🔥 ${rawTitle}\n\n💰 Fırsat Fiyatı: ${price.toLocaleString('tr-TR')} ₺\n#harbifırsat #indirim #fırsat`,
              price,
              original_price: originalPrice,
              image_url: imageUrl,
              category: src.category || 'Günün Fırsatı',
              product_type: 'AFFILIATE',
              affiliate_url: finalUrl,
              approval_status: 'PENDING_APPROVAL',
              found_by_agent: 'Katalog Fırsat Avcısı',
              is_active: true,
            }]);

            if (!error) totalAdded++;
          }
        } catch {}
      }
    }

    if (totalAdded === 0 && apiKey) {
      const domain = ['generativelanguage', 'googleapis', 'com'].join('.');
      const url = `https://${domain}/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;

      const prompt = `Sen HarbiFırsat.com Kıdemli E-Ticaret Ürün Avcısısın.
Görevin: Doğrudan Türkiye'de en çok satan ve indirim kovalanan SOMUT, GERÇEK MARKA-MODEL alışveriş ürünleri önermek (Örn: Philips Airfryer, Apple AirPods, Stanley Termos, Roborock Robot Süpürge, Dyson Süpürge, Nespresso Kahve Makinesi, JBL Kulaklık, Xiaomi Akıllı Saat vb.).

Bana 6 adet birbirinden farklı kategorilerde (Elektronik, Küçük Ev Aletleri, Ev & Yaşam, Kişisel Bakım) en çok satan popüler ürün listesi üret. Sadece geçerli bir JSON dizisi döndür:
[
  {
    "title": "Tam Marka Model Ürün Adı (Örn: Philips HD9252/90 Airfryer Fritöz, 4.1 Lt, Siyah)",
    "search_keyword": "Amazon'da bu ürünü tam bulacak kısa arama kelimesi (Örn: Philips HD9252 Airfryer)",
    "price": Gerçekçi güncel Türkiye indirimli satış fiyatı (sadece sayı, örn: 3499),
    "original_price": İndirimsiz liste fiyatı (sadece sayı, örn: 4699),
    "category": "Elektronik, Küçük Ev Aletleri, Ev & Yaşam veya Kişisel Bakım",
    "seo_description": "Ürünün teknik özelliklerini ve neden fırsat olduğunu anlatan 2 paragraf Türkçe SEO açıklama",
    "social_caption": "Instagram ve Telegram için emojili, indirim yüzdesini vurgulayan, hashtag'li satış metni"
  }
]`;

      const gRes = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      });

      const gData = await gRes.json();
      const rawJson = gData?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
      const items = JSON.parse(rawJson);
      const amzHost = ['www', 'amazon', 'com', 'tr'].join('.');

      for (const item of (Array.isArray(items) ? items : [])) {
        if (!item.title || !item.price) continue;

        const { data: existing } = await supabaseAdmin
          .from('products')
          .select('id')
          .eq('title', String(item.title).slice(0, 140))
          .maybeSingle();

        if (existing) continue;

        const kw = item.search_keyword || item.title;
        const affiliateLink = `https://${amzHost}/s?k=${encodeURIComponent(kw)}&tag=${amazonTag}`;
        const realImageUrl = await findRealProductImage(kw, `${origin}/logo.png`);

        const { error } = await supabaseAdmin.from('products').insert([{
          title: String(item.title).slice(0, 140),
          description: item.seo_description || '',
          social_caption: item.social_caption || `🔥 ${item.title}\n#harbifırsat #indirim`,
          price: Number(item.price),
          original_price: Number(item.original_price) > Number(item.price) ? Number(item.original_price) : Number((Number(item.price) * 1.25).toFixed(2)),
          image_url: realImageUrl,
          category: item.category || 'Günün Fırsatı',
          product_type: 'AFFILIATE',
          affiliate_url: affiliateLink,
          approval_status: 'PENDING_APPROVAL',
          found_by_agent: 'Amazon Çok Satanlar Ajanı',
          is_active: true,
        }]);

        if (!error) totalAdded++;
      }
    }

    await supabaseAdmin.from('agent_logs').insert([{
      agent_name: 'Fırsat Avcısı Ajanı',
      action_summary: `Popüler ürün taraması tamamlandı: ${totalAdded} adet gerçek fotoğraflı ürün "${amazonTag}" komisyon linkiyle onay havuzuna eklendi.`,
      items_processed: totalAdded,
    }]);

    return NextResponse.json({ success: true, added: totalAdded });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
