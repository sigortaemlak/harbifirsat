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
      return NextResponse.json({ error: 'Satır bulunamadı.' }, { status: 400 });
    }

    const origin = new URL(req.url).origin;
    const supabaseAdmin = getAdminSupabase();
    const mergedMap = new Map<string, any>();

    items.forEach((row: any, idx: number) => {
      const key = String(
        row['Hepsiburada SKU'] || row['Satıcı SKU'] || row['Barkod'] || row['Satıcı Stok Kodu'] || row['Model Kodu'] || `row-${idx}`
      ).trim();
      const existing = mergedMap.get(key) || {};
      mergedMap.set(key, { ...existing, ...row });
    });

    const formatted = Array.from(mergedMap.values()).map((row: any) => {
      let title = '', price = 0, oldPrice = 0, image = '', category = '', stock = 10, desc = '';

      for (const [kRaw, vRaw] of Object.entries(row)) {
        const k = kRaw.toLowerCase();
        const v = String(vRaw ?? '').trim();
        if (!v) continue;

        if (!title && (k.includes('ürün adı') || k.includes('urun adi') || k.includes('başlık') || k === 'title' || k === 'name')) title = v;
        if ((k.includes('fiyat') || k.includes('price')) && !k.includes('piyasa') && !k.includes('liste')) {
          const n = parseFloat(v.replace(',', '.').replace(/[^0-9.]/g, ''));
          if (n > 0) price = n;
        }
        if (k.includes('piyasa') || k.includes('liste')) {
          const n = parseFloat(v.replace(',', '.').replace(/[^0-9.]/g, ''));
          if (n > 0) oldPrice = n;
        }
        if (!image && (k.includes('görsel') || k.includes('gorsel') || k.includes('resim') || k.includes('image')) && v.startsWith('http')) image = v;
        if (!category && k.includes('kategori')) category = v;
        if (k.includes('stok')) {
          const st = parseInt(v.replace(/[^0-9]/g, ''), 10);
          if (!isNaN(st)) stock = st;
        }
        if (!desc && (k.includes('açıklama') || k.includes('aciklama') || k === 'description')) desc = v;
      }

      if (!title) return null;

      return {
        title: title.slice(0, 150),
        description: desc,
        price: price > 0 ? price : 199,
        original_price: oldPrice > price ? oldPrice : Number(((price > 0 ? price : 199) * 1.15).toFixed(2)),
        image_url: image || `${origin}/logo.png`,
        category: category || 'Mağaza Ürünleri',
        product_type: 'DROPSHIPPING',
        stock: stock > 0 ? stock : 10,
        approval_status: 'APPROVED',
        found_by_agent: 'Mağaza Excel Aktarımı',
        is_active: true,
      };
    }).filter((item): item is NonNullable<typeof item> => item !== null);

    if (formatted.length === 0) {
      return NextResponse.json({ error: `Ürün adı bulunamadı. Sütunlar: ${Object.keys(items[0] || {}).slice(0, 8).join(', ')}` }, { status: 400 });
    }

    const { error } = await supabaseAdmin.from('products').insert(formatted);
    if (error) throw error;

    return NextResponse.json({ success: true, count: formatted.length });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
