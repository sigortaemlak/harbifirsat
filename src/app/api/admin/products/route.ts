import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';
import { XMLParser } from 'fast-xml-parser';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (body.password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'Hatalı admin şifresi!' }, { status: 401 });
    }

    const supabaseAdmin = getAdminSupabase();

    if (body.action === 'IMPORT_XML') {
      const res = await fetch(body.xmlUrl);
      const xmlText = await res.text();
      const parser = new XMLParser();
      const parsed = parser.parse(xmlText);

      const root = parsed.urunler || parsed.products || parsed.rss?.channel || Object.values(parsed)[0];
      const rawItems = root?.urun || root?.product || root?.item || [];
      const itemsArray = Array.isArray(rawItems) ? rawItems : [rawItems];
      const margin = Number(body.profitMargin || 0);

      const formattedProducts = itemsArray.slice(0, 500).map((item: any, idx: number) => {
        const basePrice = parseFloat(String(item.fiyat || item.price || 0).replace(',', '.'));
        const finalPrice = Number((basePrice * (1 + margin / 100)).toFixed(2));
        return {
          title: String(item.ad || item.baslik || item.title || item.name || `Ürün ${idx + 1}`),
          description: String(item.aciklama || item.description || ''),
          price: finalPrice,
          original_price: Number((finalPrice * 1.2).toFixed(2)),
          image_url: String(item.resim || item.resim1 || item.image || item.image_link || ''),
          category: String(item.kategori || item.category || 'Genel'),
          product_type: 'DROPSHIPPING',
          xml_source_id: String(item.kod || item.stok_kodu || item.id || `xml-${Date.now()}-${idx}`),
          stock: Number(item.stok || item.stock || 10),
          is_active: true,
        };
      }).filter((p: any) => p.price > 0);

      const { error } = await supabaseAdmin
        .from('products')
        .upsert(formattedProducts, { onConflict: 'xml_source_id' });

      if (error) throw error;
      return NextResponse.json({ success: true, count: formattedProducts.length });
    }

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
    const { id, password } = await req.json();
    if (password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'Hatalı admin şifresi!' }, { status: 401 });
    }
    const supabaseAdmin = getAdminSupabase();
    const { error } = await supabaseAdmin.from('products').delete().eq('id', id);
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
