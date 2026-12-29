import { createClient } from '@supabase/supabase-js';
import { GUIDES } from '@/lib/guides';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

function normTr(s: string): string {
  return (s || '')
    .replace(/İ/g, 'i').replace(/I/g, 'i').replace(/ı/g, 'i')
    .replace(/Ş/g, 's').replace(/ş/g, 's').replace(/Ğ/g, 'g').replace(/ğ/g, 'g')
    .replace(/Ü/g, 'u').replace(/ü/g, 'u').replace(/Ö/g, 'o').replace(/ö/g, 'o')
    .replace(/Ç/g, 'c').replace(/ç/g, 'c').toLowerCase();
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const guide = GUIDES.find((g) => g.slug === slug);
  if (!guide) return { title: 'Alışveriş Rehberi | HarbiFırsat' };
  return {
    title: `${guide.title} | HarbiFırsat`,
    description: `${guide.title} — ${guide.tip} Güncel indirimli ürünleri karşılaştırın.`,
  };
}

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
    .limit(500);

  const matched = (data || [])
    .filter((p: any) => guide.keys.some((k) => normTr(String(p.title || '')).includes(k)))
    .slice(0, 12);

  const siteBase = 'https://' + 'https://harbifirsat.com';
  const jsonLd = {
    '@context': 'https://' + 'schema.org',
    '@type': 'ItemList',
    name: guide.title,
    description: guide.tip,
    numberOfItems: matched.length,
    itemListElement: matched.map((item: any, idx: number) => ({
      '@type': 'ListItem',
      position: idx + 1,
      url: `${siteBase}/urun/${item.id}`,
      name: item.title,
    })),
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200">
          <a href="/rehber" className="text-xs font-bold text-red-600">← Tüm Rehberler</a>
          <a href="/" className="font-black text-lg">harbi<span className="text-red-600">fırsat</span></a>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-2">
          <span className="text-[11px] font-extrabold text-red-600 bg-red-50 px-2.5 py-0.5 rounded-full">{guide.cat}</span>
          <h1 className="text-2xl font-black">{guide.title}</h1>
          <p className="text-sm text-slate-600">💡 Uzman Seçim İpucu: {guide.tip}</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {matched.map((item: any) => {
            const oldP = Number(item.original_price || 0);
            const curP = Number(item.price || 0);
            const disc = oldP > curP ? Math.round(((oldP - curP) / oldP) * 100) : 0;
            return (
              <div key={item.id} className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col justify-between space-y-3">
                <div className="relative">
                  {disc > 0 && <span className="absolute top-0 left-0 bg-red-600 text-white text-[10px] font-black px-2 py-0.5 rounded-md">%{disc} İNDİRİM</span>}
                  <img src={item.image_url || '/logo.png'} alt={item.title} className="h-40 w-full object-contain" />
                </div>
                <a href={`/urun/${item.id}`} className="text-xs font-bold line-clamp-2 hover:text-red-600">{item.title}</a>
                <div className="flex items-center justify-between pt-2">
                  <div>
                    <span className="font-black text-red-600">{curP.toLocaleString('tr-TR')} TL</span>
                    {oldP > curP && <span className="block text-[10px] text-slate-400 line-through">{oldP.toLocaleString('tr-TR')} TL</span>}
                  </div>
                  <a href={item.affiliate_url || `/urun/${item.id}`} target="_blank" rel="noopener noreferrer" className="bg-red-600 text-white text-xs font-black px-3 py-1.5 rounded-lg">Fırsata Git →</a>
                </div>
              </div>
            );
          })}
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
          <h2 className="text-sm font-black">📚 Diğer Popüler Alışveriş Rehberleri</h2>
          <div className="flex flex-wrap gap-2">
            {GUIDES.filter((g) => g.slug !== guide.slug).map((g) => (
              <a key={g.slug} href={`/rehber/${g.slug}`} className="text-xs font-bold bg-slate-100 hover:bg-red-50 hover:text-red-600 px-3 py-1.5 rounded-lg">
                {g.title}
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
