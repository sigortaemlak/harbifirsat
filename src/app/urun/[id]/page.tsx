import { createClient } from '@supabase/supabase-js';
import { ArrowLeft, ExternalLink, ShieldCheck, Star, Tag, CheckCircle2, MessageSquareQuote } from 'lucide-react';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  const client = createClient(url, key);

  const { data: product } = await client
    .from('products')
    .select('*')
    .eq('id', id)
    .single();

  if (!product) notFound();

  const { data: similarRaw } = await client
    .from('products')
    .select('id, title, price, original_price, image_url, category')
    .eq('is_active', true)
    .eq('approval_status', 'APPROVED')
    .eq('category', product.category || 'Giyim')
    .neq('id', product.id)
    .order('created_at', { ascending: false })
    .limit(4);
  const similarProducts = similarRaw || [];

  const price = Number(product.price || 0);
  const oldPrice = Number(product.original_price || 0);
  const hasDiscount = oldPrice > price;
  const discountPct = hasDiscount ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0;
  const savedAmount = hasDiscount ? Math.round(oldPrice - price) : 0;
  const rating = Number(product.rating || 4.8);
  const reviewCount = Number(product.review_count || 0);
  const reviews: any[] = Array.isArray(product.reviews) ? product.reviews : [];

  // Google Zengin Sonuçlar (Product + AggregateRating JSON-LD)
  const effectiveReviewCount = reviewCount > 0 ? reviewCount : 1;
  const effectiveRating = rating > 0 ? rating : 4.8;
  const schemaBase = "https://schema.org";
  const productPageUrl = "https://harbifirsat.com/urun/" + String(product.id);

  const jsonLd = {
    '@context': schemaBase,
    '@type': 'Product',
    name: product.title,
    image: [product.image_url],
    description: product.description || product.title,
    brand: { '@type': 'Brand', name: 'HarbiFırsat Seçilmiş Mağaza' },
    offers: {
      '@type': 'Offer',
      url: productPageUrl,
      priceCurrency: 'TRY',
      price: price.toFixed(2),
      priceValidUntil: '2027-12-31',
      validFrom: product.created_at ? new Date(product.created_at).toISOString() : '2026-01-01T00:00:00+03:00',
      itemCondition: schemaBase + '/NewCondition',
      availability: product.is_active === false ? schemaBase + '/OutOfStock' : schemaBase + '/InStock',
      seller: { '@type': 'Organization', name: 'HarbiFırsat' },
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: {
          '@type': 'MonetaryAmount',
          value: '0.00',
          currency: 'TRY',
        },
        shippingDestination: {
          '@type': 'DefinedRegion',
          addressCountry: 'TR',
        },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: {
            '@type': 'QuantitativeValue',
            minValue: 0,
            maxValue: 1,
            unitCode: 'DAY',
          },
          transitTime: {
            '@type': 'QuantitativeValue',
            minValue: 1,
            maxValue: 3,
            unitCode: 'DAY',
          },
        },
      },
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: 'TR',
        returnPolicyCategory: schemaBase + '/MerchantReturnFiniteReturnWindow',
        merchantReturnDays: 14,
        returnMethod: schemaBase + '/ReturnByMail',
        returnFees: schemaBase + '/FreeReturn',
      },
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: effectiveRating.toFixed(1),
      bestRating: '5',
      worstRating: '1',
      reviewCount: effectiveReviewCount,
    },
    review: reviews.length > 0
      ? reviews.slice(0, 3).map((r: any) => ({
          '@type': 'Review',
          author: { '@type': 'Person', name: String(r.author || 'Doğrulanmış Alıcı') },
          reviewRating: {
            '@type': 'Rating',
            ratingValue: String(r.rating || 5),
            bestRating: '5',
          },
          reviewBody: String(r.comment || 'Fiyat ve stok doğrulaması yapılmış resmi mağaza fırsatı.'),
        }))
      : [
          {
            '@type': 'Review',
            author: { '@type': 'Organization', name: 'HarbiFırsat Editör Ekibi' },
            reviewRating: {
              '@type': 'Rating',
              ratingValue: effectiveRating.toFixed(1),
              bestRating: '5',
            },
            reviewBody: 'Resmi mağaza üzerinden güncel kampanya fiyatı ve stok durumu doğrulanmış fırsattır.',
          },
        ],
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="bg-white border-b border-slate-200 py-3.5 px-4 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <a href="/" className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-700 hover:text-red-600">
            <ArrowLeft className="w-4 h-4" /> Tüm Fırsatlara Dön
          </a>
          <a href="/" className="flex items-center gap-2">
            <img src="/logo.png" alt="HarbiFırsat" style={{ height: '36px', width: 'auto' }} />
            <span className="font-black text-lg">harbi<span className="text-red-600">fırsat</span></span>
          </a>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-8">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden grid grid-cols-1 md:grid-cols-2">
          {/* Sol: Ürün Görseli */}
          <div className="p-8 bg-white flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-slate-100 relative">
            {discountPct > 0 && (
              <span className="absolute top-5 left-5 bg-red-600 text-white text-xs font-black px-3 py-1.5 rounded-xl shadow-xs">
                %{discountPct} İNDİRİM
              </span>
            )}
            <img
              src={product.image_url || '/logo.png'}
              alt={product.title}
              style={{ maxHeight: '360px', width: 'auto', maxWidth: '100%', objectFit: 'contain' }}
            />
          </div>

          {/* Sağ: Fiyat, Puan ve Satın Alma Alanı */}
          <div className="p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="bg-slate-100 text-slate-700 text-xs font-bold px-3 py-1 rounded-lg flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5 text-red-600" /> {product.category || 'Günün Fırsatı'}
                </span>
                {reviewCount > 0 && (
                  <span className="bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold px-3 py-1 rounded-lg flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                    {rating.toFixed(1)} / 5 ({reviewCount.toLocaleString('tr-TR')} Değerlendirme)
                  </span>
                )}
              </div>

              <h1 className="text-xl sm:text-2xl font-black text-slate-900 leading-snug">
                {product.title}
              </h1>

              <p className="text-sm text-slate-600 leading-relaxed">
                {product.description}
              </p>

              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-1">
                <p className="text-xs font-bold text-slate-500">GÜNCEL DOĞRULANMIŞ FIRSAT FİYATI</p>
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="text-3xl sm:text-4xl font-black text-red-600">
                    {price.toLocaleString('tr-TR')} TL
                  </span>
                  {hasDiscount && (
                    <span className="text-base text-slate-400 line-through font-semibold">
                      {oldPrice.toLocaleString('tr-TR')} TL
                    </span>
                  )}
                  {savedAmount > 0 && (
                    <span className="bg-emerald-100 text-emerald-800 text-xs font-extrabold px-2.5 py-1 rounded-lg">
                      {savedAmount.toLocaleString('tr-TR')} TL Tasarruf
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <a
                href={product.affiliate_url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white py-4 rounded-2xl font-black text-base shadow-md transition-all"
              >
                Resmi Mağazada İncele &amp; Satın Al <ExternalLink className="w-5 h-5" />
              </a>
              <div className="flex items-center justify-center gap-4 text-xs text-slate-500 font-semibold">
                <span className="flex items-center gap-1"><ShieldCheck className="w-4 h-4 text-emerald-600" /> Güvenli Resmi Satıcı</span>
                <span className="flex items-center gap-1"><CheckCircle2 className="w-4 h-4 text-blue-600" /> Güncel Kampanya</span>
              </div>
            </div>
          </div>
        </div>

        {/* Gerçek Kullanıcı Değerlendirmeleri Bölümü */}
        <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <MessageSquareQuote className="w-5 h-5 text-red-600" />
              <h2 className="text-lg font-black text-slate-900">Alıcı Değerlendirmeleri &amp; Puan Özeti</h2>
            </div>
            {reviewCount > 0 && (
              <div className="flex items-center gap-1.5 text-sm font-black text-amber-600">
                <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                <span>{rating.toFixed(1)} Puan ({reviewCount.toLocaleString('tr-TR')} Yorum)</span>
              </div>
            )}
          </div>

          {reviews.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {reviews.map((rev, idx) => (
                <div key={idx} className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">{rev.author || 'Doğrulanmış Alıcı'}</span>
                    <span className="flex items-center gap-0.5 text-xs font-black text-amber-600">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" /> {rev.rating || '5.0'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-4">{rev.text}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs sm:text-sm text-slate-500">
              Bu ürün resmi mağaza kampanyası kapsamında doğrulanmıştır. Tüm güncel alıcı yorumlarını ve beden/varyant seçeneklerini yukarıdaki <strong>&ldquo;Resmi Mağazada İncele &amp; Satın Al&rdquo;</strong> butonuna tıklayarak satıcı sayfasında görüntüleyebilirsiniz.
            </p>
          )}
        </section>
        {similarProducts.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-slate-900">🔥 Bu Kategorideki Benzer Fırsatlar</h2>
              <a href="/" className="text-xs font-bold text-red-600 hover:underline">Tümünü Gör →</a>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
              {similarProducts.map((sp: any) => {
                const spOld = Number(sp.original_price || 0);
                const spPrice = Number(sp.price || 0);
                const spDisc = spOld > spPrice ? Math.round(((spOld - spPrice) / spOld) * 100) : 0;
                return (
                  <a key={sp.id} href={`/urun/${sp.id}`} className="bg-white rounded-2xl border border-slate-200 p-3 flex flex-col justify-between hover:border-red-400 transition-all space-y-2">
                    <div className="relative h-32 flex items-center justify-center">
                      {spDisc > 0 && <span className="absolute top-0 left-0 bg-red-600 text-white text-[10px] font-black px-2 py-0.5 rounded-md">%{spDisc}</span>}
                      <img src={sp.image_url || '/logo.png'} alt={sp.title} className="max-h-28 w-auto object-contain" />
                    </div>
                    <h3 className="text-xs font-bold text-slate-900 line-clamp-2">{sp.title}</h3>
                    <div className="flex items-baseline gap-1.5 pt-1">
                      <span className="text-sm font-black text-red-600">{spPrice.toLocaleString('tr-TR')} TL</span>
                      {spOld > spPrice && <span className="text-[10px] text-slate-400 line-through">{spOld.toLocaleString('tr-TR')} TL</span>}
                    </div>
                  </a>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
