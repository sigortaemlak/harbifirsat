import { MetadataRoute } from 'next';
import { supabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://harbifirsat.com';
  const { data: products } = await supabase
    .from('products')
    .select('id, created_at')
    .eq('is_active', true);

  const productUrls = (products || []).map((item) => ({
    url: `${baseUrl}/urun/${item.id}`,
    lastModified: new Date(item.created_at),
    changeFrequency: 'daily' as const,
    priority: 0.8,
  }));

  return [
    { url: baseUrl, lastModified: new Date(), changeFrequency: 'hourly', priority: 1 },
    { url: `${baseUrl}/sozlesmeler`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.3 },
    ...productUrls,
  ];
}
