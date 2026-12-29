import { createClient } from '@supabase/supabase-js';
import { GUIDES } from '@/lib/guides';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function GuideDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = GUIDES.find((g) => g.slug === slug);
  if (!guide) notFound();

  const client = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
  );
  const { data } = await client
    .from('products')
    .select('*')
    .eq('is_active', true)
    .eq('approval_status', 'APPROVED')
    .order('created_at', { ascending: false })
    .limit(200);

  const matched = (data || [])
    .filter((p: any) => guide.keys.some((k) => String(p.title || '').toLowerCase().includes(k)))
    .slice(0, 12);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200">
          <a href="/rehber" className="text-xs font-bold text-red-600">← Tüm Rehberler</a>
          <a href="/" className="font-black text-lg">harbi<span className="text-red-600">fırsat</span></a>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-2">
          <h1 className="text-2xl font-black">{guide.title}</h1>
          <p className="text-sm text-slate-600">💡 Uzman İpucu: {guide.tip}</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {matched.map((item: any) => (
            <div key={item.id} className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col justify-between space-y-3">
              <img src={item.image_url || '/logo.png'} alt={item.title} className="h-40 w-full object-contain" />
              <h3 className="text-xs font-bold line-clamp-2">{item.title}</h3>
              <div className="flex items-center justify-between pt-2">
                <span className="font-black text-red-600">{Number(item.price).toLocaleString('tr-TR')} TL</span>
                <a href={item.affiliate_url || `/urun/${item.id}`} target="_blank" rel="noopener noreferrer" className="bg-red-600 text-white text-xs font-black px-3 py-1.5 rounded-lg">Fırsata Git →</a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
