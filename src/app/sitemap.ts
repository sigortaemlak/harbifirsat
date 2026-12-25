import { MetadataRoute } from 'next';
import { supabase } from '@/lib/supabase';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://harbifirsat.com';
  const { data: products } = await supabase
    .from('products')
    .select('id, created_at')
    .eq('is_active', true)
    .eq('approval_status', 'APPROVED')
    .order('created_at', { ascending: false })
    .limit(500);

  const productUrls: MetadataRoute.Sitemap = (products || []).map((p) => ({
    url: `${baseUrl}/urun/${p.id}`,
    lastModified: p.created_at ? new Date(p.created_at) : new Date(),
    changeFrequency: 'daily',
    priority: 0.8,
  }));

  return [
    { url: baseUrl, lastModified: new Date(), changeFrequency: 'hourly', priority: 1 },
    { url: `${baseUrl}/iletisim`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/sozlesmeler`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.4 },
    ...productUrls,
  ];
}
