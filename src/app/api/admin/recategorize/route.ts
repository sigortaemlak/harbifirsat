import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';
import { detectSmartCategory } from '@/lib/categorize';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  if (searchParams.get('password') !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 });
  }
  const supabase = getAdminSupabase();
  const { data: products } = await supabase.from('products').select('id, title, category').limit(5000);
  let updated = 0;
  for (const p of products || []) {
    const newCat = detectSmartCategory(p.title, p.category || 'Ev & Mutfak');
    if (newCat !== p.category) {
      await supabase.from('products').update({ category: newCat }).eq('id', p.id);
      updated++;
    }
  }
  return NextResponse.json({ success: true, total: (products || []).length, updated });
}
