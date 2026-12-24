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
      return NextResponse.json({ error: 'Excel dosyasında satır bulunamadı.' }, { status: 400 });
    }

    const supabaseAdmin = getAdminSupabase();

    // Barkod / Model Kodu bazlı birleştirme haritası (Trendyol ve Hepsiburada ayrı dosyaları için)
    const mergedMap = new Map<string, any>();

    items.forEach((row: any, idx: number) => {
      const barcode = String(
        row['Barkod'] || row['Satıcı Stok Kodu'] || row['Hepsiburada SKU'] || row['Model Kodu'] || row['Stok Kodu'] || `row-${idx}`
      ).trim();

      const existing = mergedMap.get(barcode) || {};
      mergedMap.set(barcode, { ...existing, ...row });
    });

    const mergedRows = Array.from(mergedMap.values());

    const formatted = mergedRows.map((row: any, idx: number) => {
      // Dinamik sütun yakalayıcı (fiyat ve başlık içeren tüm sütunları tarar)
      let foundTitle = '';
      let foundPrice = 0;
      let foundOldPrice = 0;
      let foundImage = '';
      let foundCategory = '';
      let foundStock = 10;
      let foundDesc = '';

      for (const [key, val] of Object.entries(row)) {
        const k = key.toLowerCase();
        const v = String(val ?? '').trim();
        if (!v) continue;

        if (!foundTitle && (k.includes('ürün adı') || k.includes('urun adi') || k.includes('başlık') || k === 'title' || k === 'name')) {
          foundTitle = v;
        }
        if ((k.includes('satış fiyatı') || k.includes('satılacak fiyat') || k === 'fiyat' || k === 'price') && !k.includes('piyasa')) {
          const num = parseFloat(v.replace(',', '.').replace(/[^0-9.]/g, ''));
          if (num > 0) foundPrice = num;
        }
        if (k.includes('piyasa') || k.includes('liste fiyatı') || k.includes('original_price')) {
          const num = parseFloat(v.replace(',', '.').replace(/[^0-9.]/g, ''));
          if (num > 0) foundOldPrice = num;
        }
        if (!foundImage && (k.includes('görsel') || k.includes('gorsel') || k.includes('resim') || k.includes('image')) && v.startsWith('http')) {
          foundImage = v;
        }
        if (!foundCategory && (k.includes('kategori') || k === 'category')) {
          foundCategory = v;
        }
        if (k.includes('stok') || k === 'stock') {
          const st = parseInt(v.replace(/[^0-9]/g, ''), 10);
          if (!isNaN(st)) foundStock = st;
        }
        if (!foundDesc && (k.includes('açıklama') || k.includes('aciklama') || k === 'description')) {
          foundDesc = v;
        }
      }

      return {
        title: (foundTitle || `Mağaza Ürünü ${idx + 1}`).slice(0, 150),
        description: foundDesc,
        price: foundPrice,
        original_price: foundOldPrice > foundPrice ? foundOldPrice : (foundPrice > 0 ? Number((foundPrice * 1.15).toFixed(2)) : null),
        image_url: foundImage || 'https://harbifirsat.com',
        category: foundCategory || 'Mağaza Ürünleri',
        product_type: 'DROPSHIPPING',
        stock: foundStock > 0 ? foundStock : 10,
        approval_status: 'APPROVED',
        found_by_agent: 'Mağaza Excel Aktarımı',
        is_active: foundPrice > 0,
      };
    }).filter((p: any) => p.price > 0 && p.title !== '');

    if (formatted.length === 0) {
      const sampleKeys = Object.keys(items[0] || {}).slice(0, 6).join(', ');
      return NextResponse.json({
        error: `Fiyat veya ürün adı eşleşmedi. Dosyadaki sütunlar: [${sampleKeys}]. Lütfen hem Ürünleriniz hem Stok & Fiyat dosyalarını birlikte sürükleyin.`,
      }, { status: 400 });
    }

    const { error } = await supabaseAdmin.from('products').insert(formatted);
    if (error) throw error;

    await supabaseAdmin.from('agent_logs').insert([{
      agent_name: 'Mağaza Katalog Aktarımcısı',
      action_summary: `Excel dosyalarından ${formatted.length} adet mağaza ürünü barkod eşleştirmesiyle canlı vitrine eklendi.`,
      items_processed: formatted.length,
    }]);

    return NextResponse.json({ success: true, count: formatted.length });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Excel aktarım hatası' }, { status: 500 });
  }
}
