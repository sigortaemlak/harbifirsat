import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';
import { XMLParser } from 'fast-xml-parser';
import { detectSmartCategory } from '@/lib/categorize';

async function readXmlChunk(feedUrl: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(feedUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; HarbiFirsatBot/1.0)' },
    });
    if (!res.body) return await res.text();
    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let result = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      result += decoder.decode(value, { stream: true });
      if (result.length > 350000) {
        reader.cancel();
        break;
      }
    }
    const lastClose = Math.max(result.lastIndexOf('</item>'), result.lastIndexOf('</product>'), result.lastIndexOf('</urun>'));
    if (lastClose > 0) {
      const closingTag = result.slice(lastClose, result.indexOf('>', lastClose) + 1);
      const rootTag = result.includes('<rss') ? '</channel></rss>' : (result.includes('<products') ? '</products>' : '</urunler>');
      return result.slice(0, lastClose + closingTag.length) + '\n' + rootTag;
    }
    return result;
  } finally {
    clearTimeout(timer);
  }
}

function parsePrice(val: any): number {
  if (!val) return 0;
  const cleaned = String(val).replace(/[^0-9.,]/g, '').trim();
  if (!cleaned) return 0;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    return parseFloat(cleaned.replace(/\./g, '').replace(',', '.')) || 0;
  }
  if (cleaned.includes(',')) {
    return parseFloat(cleaned.replace(',', '.')) || 0;
  }
  return parseFloat(cleaned) || 0;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (body.password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'Yetkisiz erişim!' }, { status: 401 });
    }

    const feedUrl = String(body.feedUrl || '').trim();
    if (!feedUrl.startsWith('http')) {
      return NextResponse.json({ error: 'Geçerli bir XML / Feed linki girin.' }, { status: 400 });
    }

    const supabaseAdmin = getAdminSupabase();
    const slugName = feedUrl.split('/').pop()?.replace('.xml', '').replace(/-/g, ' ').toUpperCase() || 'Mağaza Feed';
    const { data: existingSrc } = await supabaseAdmin.from('scout_sources').select('id').eq('feed_url', feedUrl).maybeSingle();
    if (!existingSrc) {
      await supabaseAdmin.from('scout_sources').insert([{
        source_name: slugName,
        feed_url: feedUrl,
        category: detectSmartCategory(slugName, slugName),
        is_active: true,
      }]);
    }

    const xmlChunk = await readXmlChunk(feedUrl);
    const parser = new XMLParser({ ignoreAttributes: false });
    const parsed = parser.parse(xmlChunk);
    const root = parsed.rss?.channel || parsed.feed || parsed.urunler || parsed.products || Object.values(parsed)[0];
    const rawItems = root?.item || root?.entry || root?.urun || root?.product || [];
    const itemsArray = Array.isArray(rawItems) ? rawItems : [rawItems];

    let added = 0;
    for (const item of itemsArray) {
      if (added >= 6) break;
      const title = String(item.title || item['g:title'] || item.ad || item.baslik || item.name || '').trim();
      const link = String(item.link?.['@_href'] || item.link || item['g:link'] || item.url || '').trim();
      const image = String(
        item['g:image_link'] || item['media:content']?.['@_url'] || item.enclosure?.['@_url'] || item.resim || item.image || ''
      ).trim();

      const listPrice = parsePrice(item['g:price'] || item.eski_fiyat || item.list_price || item.fiyat || item.price);
      const candidates = [item["g:sale_price"], item.sale_price, item.cart_price, item.sepet_fiyati, item.discount_price, item.indirimli_fiyat, item.special_price, item["g:custom_label_0"]].map(parsePrice).filter(v => v > 0 && v < listPrice); const salePrice = candidates.length > 0 ? Math.min(...candidates) : 0;

      const finalPrice = salePrice > 0 && salePrice < listPrice ? salePrice : listPrice;
      // ASLA sahte eski fiyat uydurma: Yalnızca mağazada gerçek indirim varsa eski fiyatı kaydet
      const realOldPrice = salePrice > 0 && salePrice < listPrice ? listPrice : 0;

      if (!title || !link || !image || !finalPrice) continue;

      const { data: exists } = await supabaseAdmin.from('products').select('id').eq('affiliate_url', link).maybeSingle();
      if (exists) continue;

      const { error } = await supabaseAdmin.from('products').insert([{
        title: title.slice(0, 140),
        description: `${title} — ${slugName} resmi mağaza kampanyası. Güncel sepet indirimlerini satıcı sayfasında inceleyebilirsiniz.`,
        social_caption: `🔥 ${title.slice(0, 90)}\n\n💰 Güncel Fiyat: ${finalPrice.toLocaleString('tr-TR')} TL\n#harbifırsat #indirim #kampanya`,
        price: finalPrice,
        original_price: realOldPrice,
        image_url: image,
        category: detectSmartCategory(title, slugName),
        product_type: 'AFFILIATE',
        affiliate_url: link,
        approval_status: 'PENDING_APPROVAL',
        found_by_agent: `${slugName} Doğrulanmış Veri Ajanı`,
        is_active: true,
      }]);

      if (!error) added++;
    }

    return NextResponse.json({
      success: true,
      added,
      message: `${slugName} tarandı ve ${added} adet gerçek mağaza fiyatlı ürün onay havuzuna eklendi!`,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'XML tarama hatası' }, { status: 500 });
  }
}
