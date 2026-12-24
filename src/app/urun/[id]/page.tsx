import { supabase } from '@/lib/supabase';
import Storefront from '@/components/Storefront';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { data: products } = await supabase
    .from('products')
    .select('*')
    .eq('is_active', true)
    .eq('approval_status', 'APPROVED')
    .order('created_at', { ascending: false });

  return <Storefront initialProducts={products || []} />;
}
