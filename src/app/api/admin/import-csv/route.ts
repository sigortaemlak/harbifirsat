import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (body.password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'Yetkisiz erişim!' }, { status: 401 });
    }

    const items = body.items;
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'Dosyada geçerli ürün bulunamadı.' }, { status: 400 });
    }

    const supabaseAdmin = getAdminSupabase();
    const formatted = items.map((row: any, idx: number) => {
      const title = String(row.title || row['Ürün Adı'] || row['Urun Adi'] || row['Başlık'] || row.name || `Mağaza Ürünü ${idx + 1}`).trim();
      const rawPrice = String(row.price || row['Satış Fiyatı'] || row['Trendyol Satış Fiyatı'] || row['Fiyat'] || '0').replace(',', '.');
      const price = parseFloat(rawPrice.replace(/[^0-9.]/g, '')) || 0;
      const rawOldPrice = String(row.original_price || row['Piyasa Satış Fiyatı'] || row['Liste Fiyatı'] || '').replace(',', '.');
      const originalPrice = parseFloat(rawOldPrice.replace(/[^0-9.]/g, '')) || (price > 0 ? Number((price * 1.15).toFixed(2)) : null);
      const imageUrl = String(row.image_url || row['Görsel 1'] || row['Görsel Linki'] || row['Resim'] || row.image || 'https://harbifirsat.com').trim();
      const category = String(row.category || row['Kategori'] || row['Kategori İsmi'] || 'Mağaza Ürünleri').trim();
      const stock = Number(row.stock || row['Stok'] || row['Stok Adedi'] || 10);
      const description = String(row.description || row['Ürün Açıklaması'] || row['Açıklama'] || '').trim();

      return {
        title: title.slice(0, 150),
        description,
        price,
        original_price: originalPrice,
        image_url: imageUrl,
        category,
        product_type: 'DROPSHIPPING',
        stock: stock > 0 ? stock : 10,
        approval_status: 'APPROVED',
        found_by_agent: 'Mağaza Excel/CSV Aktarımı',
        is_active: price > 0,
      };
    }).filter((p: any) => p.price > 0);

    if (formatted.length === 0) {
      return NextResponse.json({ error: 'Fiyat bilgisi içeren ürün satırı bulunamadı.' }, { status: 400 });
    }

    const { error } = await supabaseAdmin.from('products').insert(formatted);
    if (error) throw error;

    await supabaseAdmin.from('agent_logs').insert([{
      agent_name: 'Mağaza Katalog Aktarımcısı',
      action_summary: `Excel/CSV dosyasından ${formatted.length} adet mağaza ürünü canlı vitrine eklendi.`,
      items_processed: formatted.length,
    }]);

    return NextResponse.json({ success: true, count: formatted.length });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'CSV aktarım hatası' }, { status: 500 });
  }
}
