import { GUIDES } from '@/lib/guides';
import { MetadataRoute } from 'next';
import { getAdminSupabase } from '@/lib/supabase';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://www.harbifirsat.com';
  const staticPages: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: new Date(), changeFrequency: 'hourly', priority: 1 },
    { url: `${baseUrl}/rehber`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/hakkimizda`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/iletisim`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/kvkk`, lastModified: new Date(), changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/kullanim-kosullari`, lastModified: new Date(), changeFrequency: 'yearly', priority: 0.3 },
  ];

  try {
    const supabase = getAdminSupabase();
    const { data: products } = await supabase
      .from('products')
      .select('id, created_at')
      .eq('is_active', true)
      .eq('approval_status', 'APPROVED')
      .order('created_at', { ascending: false })
      .limit(1000);

    const productUrls: MetadataRoute.Sitemap = (products || []).map((p: any) => ({
      url: `${baseUrl}/urun/${p.id}`,
      lastModified: p.created_at ? new Date(p.created_at) : new Date(),
      changeFrequency: 'daily',
      priority: 0.8,
    }));

    const guideUrls: MetadataRoute.Sitemap = GUIDES.map((g) => ({
      url: `${baseUrl}/rehber/${g.slug}`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.85,
    }));
    return [...staticPages, ...guideUrls, ...productUrls];
  } catch {
    return staticPages;
  }
}
