import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';
import { XMLParser } from 'fast-xml-parser';

export async function GET(req: Request) {
  return handleSync(req);
}

export async function POST(req: Request) {
  return handleSync(req);
}

async function handleSync(req: Request) {
  try {
    const supabaseAdmin = getAdminSupabase();
    const { data: feeds, error: feedError } = await supabaseAdmin
      .from('xml_feeds')
      .select('*')
      .eq('is_active', true);

    if (feedError) throw feedError;
    if (!feeds || feeds.length === 0) {
      return NextResponse.json({ success: true, message: 'Aktif XML tedarikçisi bulunamadı.', synced: 0 });
    }

    const parser = new XMLParser({ ignoreAttributes: false });
    let totalSynced = 0;

    for (const feed of feeds) {
      const res = await fetch(feed.xml_url, { cache: 'no-store' });
      const xmlText = await res.text();
      const parsed = parser.parse(xmlText);

      const root = parsed.urunler || parsed.products || parsed.rss?.channel || Object.values(parsed)[0];
      const rawItems = root?.urun || root?.product || root?.item || [];
      const itemsArray = Array.isArray(rawItems) ? rawItems : [rawItems];
      const margin = Number(feed.profit_margin || 0);

      const formatted = itemsArray.slice(0, 1000).map((item: any, idx: number) => {
        const basePrice = parseFloat(String(item.fiyat || item.price || item.satis_fiyati || 0).replace(',', '.'));
        const finalPrice = Number((basePrice * (1 + margin / 100)).toFixed(2));
        const stockCount = Number(item.stok ?? item.stock ?? item.adet ?? 10);

        return {
          title: String(item.ad || item.baslik || item.title || item.name || `Ürün ${idx + 1}`),
          description: String(item.aciklama || item.description || ''),
          price: finalPrice,
          original_price: Number((finalPrice * 1.2).toFixed(2)),
          image_url: String(item.resim || item.resim1 || item.image || item.image_link || ''),
          category: String(item.kategori || item.category || feed.supplier_name || 'Genel'),
          product_type: 'DROPSHIPPING',
          xml_source_id: `${feed.id}-${String(item.kod || item.stok_kodu || item.id || idx)}`,
          stock: stockCount,
          is_active: stockCount > 0 && finalPrice > 0,
        };
      }).filter((p: any) => p.price > 0);

      if (formatted.length > 0) {
        const { error: upsertErr } = await supabaseAdmin
          .from('products')
          .upsert(formatted, { onConflict: 'xml_source_id' });
        if (upsertErr) throw upsertErr;
        totalSynced += formatted.length;
      }

      await supabaseAdmin
        .from('xml_feeds')
        .update({ last_synced_at: new Date().toISOString() })
        .eq('id', feed.id);
    }

    return NextResponse.json({ success: true, synced: totalSynced });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Senkronizasyon hatası' }, { status: 500 });
  }
}
