import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

export default async function NotFound() {
  let deals: any[] = [];
  try {
    const client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL || '',
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
    );
    const { data } = await client
      .from('products')
      .select('id, title, price, original_price, image_url, category, affiliate_url')
      .eq('is_active', true)
      .eq('approval_status', 'APPROVED')
      .order('created_at', { ascending: false })
      .limit(8);
    deals = data || [];
  } catch {}

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200">
          <a href="/" className="font-black text-xl">harbi<span className="text-red-600">fırsat</span></a>
          <a href="/" className="bg-red-600 text-white text-xs font-black px-4 py-2 rounded-xl">Tüm Fırsatlara Dön →</a>
        </div>

        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 text-center space-y-2">
          <span className="inline-block bg-amber-100 text-amber-800 text-xs font-black px-3 py-1 rounded-full">⏳ KAMPANYA SÜRESİ DOLMUŞ OLABİLİR</span>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">Aradığınız Fırsatın Stoğu Tükenmiş Olabilir!</h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto">
            Üzülmeyin — editör ekibimizin az önce doğruladığı <strong>günün en sıcak 8 aktif fırsatını</strong> aşağıda sizin için listeledik.
          </p>
        </div>

        {deals.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {deals.map((item: any) => {
              const oldP = Number(item.original_price || 0);
              const curP = Number(item.price || 0);
              const disc = oldP > curP ? Math.round(((oldP - curP) / oldP) * 100) : 0;
              return (
                <div key={item.id} className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col justify-between space-y-3">
                  <div className="relative">
                    {disc > 0 && <span className="absolute top-0 left-0 bg-red-600 text-white text-[10px] font-black px-2 py-0.5 rounded-md">%{disc} İNDİRİM</span>}
                    <img src={item.image_url || '/logo.png'} alt={item.title} className="h-36 w-full object-contain" />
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
        )}
      </div>
    </div>
  );
}
