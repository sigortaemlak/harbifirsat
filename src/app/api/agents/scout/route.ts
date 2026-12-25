import { detectSmartCategory } from "@/lib/categorize";
import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';
import { XMLParser } from 'fast-xml-parser';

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

    // Linki kalıcı olarak kaydet (bir daha girmenize gerek kalmaz)
    const slugName = feedUrl.split('/').pop()?.replace('.xml', '').replace(/-/g, ' ').toUpperCase() || 'Mağaza Feed';
    const { data: existingSrc } = await supabaseAdmin.from('scout_sources').select('id').eq('feed_url', feedUrl).maybeSingle();
    if (!existingSrc) {
      await supabaseAdmin.from('scout_sources').insert([{
        source_name: slugName,
        feed_url: feedUrl,
        category: detectSmartCategory(String(item.title || item['g:title'] || item.ad || ''), slugName),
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
        item['g:image_link'] ||
        item['media:content']?.['@_url'] ||
        item.enclosure?.['@_url'] ||
        item.resim ||
        item.image ||
        item.image_link ||
        ''
      ).trim();

      const rawPrice = String(item['g:sale_price'] || item['g:price'] || item.indirimli_fiyat || item.fiyat || item.price || '0');
      const price = parseFloat(rawPrice.replace(/[^0-9.,]/g, '').replace(',', '.')) || 0;
      const rawOldPrice = String(item['g:price'] || item.eski_fiyat || item.list_price || '0');
      const oldPrice = parseFloat(rawOldPrice.replace(/[^0-9.,]/g, '').replace(',', '.')) || 0;

      if (!title || !link || !image || !price) continue;

      const { data: exists } = await supabaseAdmin.from('products').select('id').eq('affiliate_url', link).maybeSingle();
      if (exists) continue;

      const { error } = await supabaseAdmin.from('products').insert([{
        title: title.slice(0, 140),
        description: `${title} — ${slugName} resmi mağaza kampanyası. Komisyonlu güvenli mağaza bağlantısı üzerinden sipariş verebilirsiniz.`,
        social_caption: `🔥 ${title.slice(0, 90)}\n\n💰 Fırsat Fiyatı: ${price.toLocaleString('tr-TR')} ₺\n#harbifırsat #indirim #kampanya`,
        price,
        original_price: oldPrice > price ? oldPrice : Number((price * 1.2).toFixed(2)),
        image_url: image,
        category: detectSmartCategory(String(item.title || item['g:title'] || item.ad || ''), slugName),
        product_type: 'AFFILIATE',
        affiliate_url: link,
        approval_status: 'PENDING_APPROVAL',
        found_by_agent: `${slugName} XML Ajanı`,
        is_active: true,
      }]);

      if (!error) added++;
    }

    return NextResponse.json({
      success: true,
      added,
      message: `${slugName} kaynağı kalıcı olarak kaydedildi ve ${added} adet gerçek fotoğraflı ürün onay havuzuna eklendi!`,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'XML tarama hatası' }, { status: 500 });
  }
}
