import Storefront from '@/components/Storefront';
import { getAdminSupabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  try {
    const supabaseAdmin = getAdminSupabase();
    const { data: products, error } = await supabaseAdmin
      .from('products')
      .select('*')
      .eq('is_active', true)
      .eq('approval_status', 'APPROVED')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase ürün çekme hatası:', error.message);
      return <Storefront initialProducts={[]} />;
    }

    return <Storefront initialProducts={products || []} />;
  } catch (err) {
    console.error('Ana sayfa sunucu hatası:', err);
    return <Storefront initialProducts={[]} />;
  }
}
