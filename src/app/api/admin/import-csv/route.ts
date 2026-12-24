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
      return NextResponse.json({ error: 'Excel dosyasında geçerli ürün satırı bulunamadı.' }, { status: 400 });
    }

    const supabaseAdmin = getAdminSupabase();
    const formatted = items.map((row: any, idx: number) => {
      const title = String(
        row['Ürün Adı'] || row['Urun Adi'] || row['Ürün Başlığı'] || row['Başlık'] || row.title || row.name || `Mağaza Ürünü ${idx + 1}`
      ).trim();

      const rawPrice = String(
        row['Trendyol\'da Satılacak Fiyat (KDV Dahil)'] || row['Satış Fiyatı'] || row['Trendyol Satış Fiyatı'] || row['Fiyat'] || row.price || '0'
      ).replace(',', '.');
      const price = parseFloat(rawPrice.replace(/[^0-9.]/g, '')) || 0;

      const rawOldPrice = String(
        row['Piyasa Satış Fiyatı (KDV Dahil)'] || row['Piyasa Satış Fiyatı'] || row['Liste Fiyatı'] || row.original_price || ''
      ).replace(',', '.');
      const originalPrice = parseFloat(rawOldPrice.replace(/[^0-9.]/g, '')) || (price > 0 ? Number((price * 1.15).toFixed(2)) : null);

      const imageUrl = String(
        row['Görsel 1'] || row['Görsel Linki'] || row['Görsel'] || row['Resim'] || row.image_url || 'https://harbifirsat.com'
      ).trim();

      const category = String(
        row['Kategori İsmi'] || row['Kategori'] || row['Ana Kategori'] || row.category || 'Mağaza Ürünleri'
      ).trim();

      const stock = Number(row['Ürün Stok Adedi'] || row['Stok Adedi'] || row['Stok'] || row.stock || 10);
      const description = String(row['Ürün Açıklaması'] || row['Açıklama'] || row.description || '').trim();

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
        found_by_agent: 'Excel (.xlsx) Mağaza Aktarımı',
        is_active: price > 0,
      };
    }).filter((p: any) => p.price > 0);

    if (formatted.length === 0) {
      return NextResponse.json({ error: 'Fiyat bilgisi içeren geçerli ürün satırı bulunamadı.' }, { status: 400 });
    }

    const { error } = await supabaseAdmin.from('products').insert(formatted);
    if (error) throw error;

    await supabaseAdmin.from('agent_logs').insert([{
      agent_name: 'Mağaza Katalog Aktarımcısı',
      action_summary: `Excel (.xlsx) dosyasından ${formatted.length} adet mağaza ürünü canlı vitrine eklendi.`,
      items_processed: formatted.length,
    }]);

    return NextResponse.json({ success: true, count: formatted.length });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Excel aktarım hatası' }, { status: 500 });
  }
}
