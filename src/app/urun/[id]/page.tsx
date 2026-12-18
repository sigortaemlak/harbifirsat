import { supabase } from '@/lib/supabase';
import { ExternalLink, ArrowLeft, ShieldCheck, Truck, Tag } from 'lucide-react';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data: product } = await supabase.from('products').select('title, description, price, image_url').eq('id', id).single();
  if (!product) return { title: 'Ürün Bulunamadı | HarbiFırsat' };
  return {
    title: `${product.title} - ${Number(product.price).toLocaleString('tr-TR')} ₺ | HarbiFırsat`,
    description: product.description || `${product.title} en uygun fırsat fiyatıyla HarbiFırsat'ta!`,
    openGraph: { images: product.image_url ? [product.image_url] : [] },
  };
}


export default async function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data: product } = await supabase
    .from('products')
    .select('*')
    .eq('id', id)
    .single();

  if (!product) notFound();

  const discount = product.original_price && product.original_price > product.price
    ? Math.round(((product.original_price - product.price) / product.original_price) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200 py-4 px-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <a href="/" className="flex items-center gap-2 text-sm font-bold text-slate-700 hover:text-red-600">
            <ArrowLeft className="w-4 h-4" /> Vitrine Dön
          </a>
          <a href="/" className="flex items-center gap-2">
            <img src="/logo.png" alt="HarbiFırsat" style={{ height: '38px', width: 'auto' }} />
            <span className="font-black text-lg">harbi<span className="text-red-600">fırsat</span></span>
          </a>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-10">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-2 gap-8 p-6 md:p-10">
          <div className="relative bg-white border border-slate-100 rounded-xl p-6 flex items-center justify-center min-h-[340px]">
            {discount > 0 && (
              <span className="absolute top-4 left-4 bg-red-600 text-white text-xs font-extrabold px-3 py-1.5 rounded-lg">
                %{discount} İNDİRİM
              </span>
            )}
            <img src={product.image_url || '/logo.png'} alt={product.title} className="max-h-80 object-contain" />
          </div>

          <div className="flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-red-600 uppercase bg-red-50 px-2.5 py-1 rounded-md">
                  {product.category}
                </span>
                <span className={`text-xs font-bold px-2.5 py-1 rounded-md ${
                  product.product_type === 'AFFILIATE' ? 'bg-blue-50 text-blue-700' : 'bg-emerald-50 text-emerald-700'
                }`}>
                  {product.product_type === 'AFFILIATE' ? 'Pazaryeri Fırsatı' : `Stokta (${product.stock} adet)`}
                </span>
              </div>

              <h1 className="text-2xl md:text-3xl font-black text-slate-900 leading-snug">{product.title}</h1>

              <div className="flex items-baseline gap-3 pt-2">
                <span className="text-3xl md:text-4xl font-black text-red-600">
                  {Number(product.price).toLocaleString('tr-TR')} ₺
                </span>
                {product.original_price && (
                  <span className="text-lg text-slate-400 line-through font-medium">
                    {Number(product.original_price).toLocaleString('tr-TR')} ₺
                  </span>
                )}
              </div>

              {product.description && (
                <div className="pt-4 border-t border-slate-100">
                  <h2 className="text-sm font-bold text-slate-700 mb-1.5">Ürün Açıklaması</h2>
                  <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{product.description}</p>
                </div>
              )}
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-100">
              {product.product_type === 'AFFILIATE' ? (
                <a href={product.affiliate_url} target="_blank" rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-xl font-bold text-base shadow-sm transition">
                  Satıcı Sitesinde Fırsatı Yakala <ExternalLink className="w-5 h-5" />
                </a>
              ) : (
                <a href="/"
                  className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white py-4 rounded-xl font-bold text-base shadow-sm transition">
                  Vitrinden Sepete Ekle ve Satın Al
                </a>
              )}

              <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-semibold text-slate-500 pt-2">
                <div className="flex flex-col items-center gap-1"><ShieldCheck className="w-4 h-4 text-emerald-600" /> Güvenli Alışveriş</div>
                <div className="flex flex-col items-center gap-1"><Tag className="w-4 h-4 text-red-600" /> Doğrulanmış Fiyat</div>
                <div className="flex flex-col items-center gap-1"><Truck className="w-4 h-4 text-blue-600" /> Hızlı Gönderim</div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
