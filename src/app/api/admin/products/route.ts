import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  if (searchParams.get('password') !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 });
  }
  const supabaseAdmin = getAdminSupabase();
  const [productsRes, feedsRes, ordersRes] = await Promise.all([
    supabaseAdmin.from('products').select('*').order('created_at', { ascending: false }).limit(200),
    supabaseAdmin.from('xml_feeds').select('*').order('created_at', { ascending: false }),
    supabaseAdmin.from('orders').select('*').order('created_at', { ascending: false }).limit(100),
  ]);
  return NextResponse.json({
    products: productsRes.data || [],
    feeds: feedsRes.data || [],
    orders: ordersRes.data || [],
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (body.password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'Hatalı admin şifresi!' }, { status: 401 });
    }
    const supabaseAdmin = getAdminSupabase();

    // Yeni XML Tedarikçisi Kaydet ve Senkronize Et
    if (body.action === 'ADD_FEED') {
      const { error } = await supabaseAdmin.from('xml_feeds').upsert([{
        supplier_name: body.supplierName,
        xml_url: body.xmlUrl,
        profit_margin: Number(body.profitMargin || 25),
        is_active: true,
      }], { onConflict: 'xml_url' });
      if (error) throw error;

      const origin = new URL(req.url).origin;
      const syncRes = await fetch(`${origin}/api/cron/sync-xml`, { method: 'POST' });
      const syncData = await syncRes.json();
      return NextResponse.json({ success: true, synced: syncData.synced || 0 });
    }

    // Tüm Kayıtlı XML Tedarikçilerini Güncelle
    if (body.action === 'SYNC_ALL') {
      const origin = new URL(req.url).origin;
      const syncRes = await fetch(`${origin}/api/cron/sync-xml`, { method: 'POST' });
      const syncData = await syncRes.json();
      return NextResponse.json({ success: true, synced: syncData.synced || 0 });
    }

    // Tekli Fırsat veya Ürün Ekle
    const { error } = await supabaseAdmin.from('products').insert([{
      title: body.title,
      description: body.description,
      price: Number(body.price),
      original_price: body.original_price ? Number(body.original_price) : null,
      image_url: body.image_url,
      category: body.category || 'Fırsat',
      product_type: body.product_type,
      affiliate_url: body.product_type === 'AFFILIATE' ? body.affiliate_url : null,
      stock: body.product_type === 'DROPSHIPPING' ? Number(body.stock || 10) : 999,
      is_active: true,
    }]);

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Bir hata oluştu' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { id, table = 'products', password } = await req.json();
    if (password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'Hatalı admin şifresi!' }, { status: 401 });
    }
    const supabaseAdmin = getAdminSupabase();
    const { error } = await supabaseAdmin.from(table).delete().eq('id', id);
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
