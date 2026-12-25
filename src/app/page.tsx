import Storefront from '@/components/Storefront';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
    const client = createClient(url, key);

    const { data: products } = await client
      .from('products')
      .select('*')
      .eq('is_active', true)
      .eq('approval_status', 'APPROVED')
      .order('created_at', { ascending: false });

    return <Storefront initialProducts={products || []} />;
  } catch {
    return <Storefront initialProducts={[]} />;
  }
}
