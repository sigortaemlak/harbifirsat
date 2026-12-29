import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';

export async function POST(req: Request) {
  try {
    const { productId } = await req.json();
    if (!productId) return NextResponse.json({ error: 'Eksik ürün ID' }, { status: 400 });

    const supabase = getAdminSupabase();
    const { data: prod } = await supabase
      .from('products')
      .select('id, review_count')
      .eq('id', productId)
      .single();

    if (!prod) return NextResponse.json({ error: 'Ürün bulunamadı' }, { status: 404 });

    const nextCount = Number(prod.review_count || 0) + 1;
    await supabase.from('products').update({ review_count: nextCount }).eq('id', productId);

    return NextResponse.json({ success: true, count: nextCount });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Oy hatası' }, { status: 500 });
  }
}
