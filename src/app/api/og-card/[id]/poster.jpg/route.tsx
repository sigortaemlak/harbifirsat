import { ImageResponse } from 'next/og';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';


function detectBrandInfo(product: any): { name: string; domain: string } {
  const text = (String(product?.title || "") + " " + String(product?.found_by_agent || "") + " " + String(product?.image_url || "")).toLowerCase();
  const brands: Array<[RegExp, string, string]> = [
    [/\barena\b/, "ARENA", "arenasport.com"],
    [/puma/, "PUMA", "puma.com"],
    [/nike|jordan/, "NIKE", "nike.com"],
    [/adidas/, "ADIDAS", "adidas.com"],
    [/timberland/, "TIMBERLAND", "timberland.com"],
    [/levi'?s/, "LEVI'S", "levi.com"],
    [/columbia/, "COLUMBIA", "columbia.com"],
    [/slazenger/, "SLAZENGER", "slazenger.com"],
    [/reebok/, "REEBOK", "reebok.com"],
    [/salomon/, "SALOMON", "salomon.com"],
    [/koton/, "KOTON", "koton.com"],
    [/colin'?s/, "COLIN'S", "colins.com.tr"],
    [/hatemo[gğ]lu/, "HATEMOĞLU", "hatemoglu.com"],
    [/uss*polo|uspa/, "U.S. POLO ASSN.", "uspoloassn.com.tr"],
    [/dagi/, "DAGİ", "dagi.com.tr"],
    [/casio/, "CASIO", "casio.com"],
    [/beverlys*hills/, "BEVERLY HILLS POLO", "saatvesaat.com.tr"],
    [/saats*&s*saat|saatvesaat/, "SAAT & SAAT", "saatvesaat.com.tr"],
    [/k[uü]tahyas*porselen/, "KÜTAHYA PORSELEN", "kutahyaporselen.com"],
    [/stanley/, "STANLEY", "stanley1913.com"],
    [/philips/, "PHILIPS", "philips.com.tr"],
    [/apple|iphone|airpods|earpods/, "APPLE", "apple.com"],
    [/samsung/, "SAMSUNG", "samsung.com"],
    [/xiaomi/, "XIAOMI", "mi.com"],
    [/duracell/, "DURACELL", "duracell.com"],
    [/ledvance/, "LEDVANCE", "ledvance.com"],
    [/ko[cç]ta[sş]/, "KOÇTAŞ", "koctas.com.tr"],
    [/ebebek|e-bebek/, "EBEBEK", "ebebek.com"],
    [/flo|kinetix|polaris/, "FLO", "flo.com.tr"],
    [/ayakkab[ıi]s*d[uü]nyas[ıi]|twigy/, "AYAKKABI DÜNYASI", "ayakkabidunyasi.com.tr"],
    [/d&r|dr.com.tr|lego/, "D&R", "dr.com.tr"],
    [/solgar|doppelherz|vitaminler|supplementler/, "SUPPLEMENTLER", "supplementler.com"],
    [/ta[cç]|linens/, "TAÇ & LINENS", "tac.com.tr"],
    [/touristica/, "TOURISTICA", "touristica.com.tr"],
    [/amazon/, "AMAZON TÜRKİYE", "amazon.com.tr"]
  ];
  for (const [rx, name, domain] of brands) {
    if (rx.test(text)) return { name, domain };
  }
  return { name: "HARBİ FIRSAT", domain: "harbifirsat.com" };
}

export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
    const client = createClient(url, key);

    const { data: product } = await client.from('products').select('*').eq('id', id).single();
    if (!product) return new Response('Ürün bulunamadı', { status: 404 });

    let safeImageSrc = '';
    if (product.image_url && String(product.image_url).startsWith('http')) {
      try {
        const imgRes = await fetch(product.image_url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
        if (imgRes.ok) {
          const ct = (imgRes.headers.get('content-type') || '').toLowerCase();
          if (ct.includes('jpeg') || ct.includes('jpg') || ct.includes('png')) {
            const buf = await imgRes.arrayBuffer();
            safeImageSrc = `data:${ct};base64,${Buffer.from(buf).toString('base64')}`;
          }
        }
      } catch {}
    }

    const price = Number(product.price || 0);
    const oldPrice = Number(product.original_price || 0);
    const hasDiscount = oldPrice > price;
    const discountPct = hasDiscount ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0;
    const rating = Number(product.rating || 0);
    const reviewCount = Number(product.review_count || 0);
    const rawTitle = String(product.title || 'HarbiFırsat Özel İndirim');
    const shortTitle = rawTitle.length > 54 ? rawTitle.slice(0, 54) + '...' : rawTitle;

    return new ImageResponse(
      (
        <div
          style={{
            width: '1080px',
            height: '1080px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#F8FAFC',
            padding: '38px 170px',
            fontFamily: 'sans-serif',
          }}
        >
          {/* Üst Kurumsal Kırmızı Marka & İndirim Şeridi */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              width: '740px',
              backgroundColor: '#DC2626',
              borderRadius: '20px',
              padding: '15px 24px',
            }}
          >
          {(() => {
            const brand = detectBrandInfo(product);
            const logoSrc = brand.domain === "harbifirsat.com"
              ? "https://harbifirsat.com"
              : "https://google.com" + brand.domain + "&sz=128";
            return (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', backgroundColor: '#FFFFFF', padding: '8px 18px', borderRadius: '14px' }}>
                <img src={logoSrc} width={34} height={34} style={{ borderRadius: '6px', objectFit: 'contain' }} />
                <span style={{ display: 'flex', color: '#111827', fontSize: '26px', fontWeight: 900, letterSpacing: '-0.3px' }}>
                  {brand.name}
                </span>
              </div>
            );
          })()}

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {rating > 0 && reviewCount > 0 ? (
                <div
                  style={{
                    display: 'flex',
                    backgroundColor: '#FEF3C7',
                    color: '#92400E',
                    fontSize: '20px',
                    fontWeight: 900,
                    padding: '6px 14px',
                    borderRadius: '12px',
                  }}
                >
                  ★ {rating.toFixed(1)} ({reviewCount})
                </div>
              ) : (
                <div style={{ display: 'flex' }} />
              )}

              {discountPct > 0 ? (
                <div
                  style={{
                    display: 'flex',
                    backgroundColor: '#FFFFFF',
                    color: '#DC2626',
                    fontSize: '22px',
                    fontWeight: 900,
                    padding: '6px 15px',
                    borderRadius: '12px',
                  }}
                >
                  %{discountPct} İNDİRİM
                </div>
              ) : (
                <div
                  style={{
                    display: 'flex',
                    backgroundColor: '#991B1B',
                    color: '#FFFFFF',
                    fontSize: '20px',
                    fontWeight: 800,
                    padding: '6px 14px',
                    borderRadius: '12px',
                  }}
                >
                  FIRSAT
                </div>
              )}
            </div>
          </div>

          {/* Orta Stüdyo Ürün Sahnesi */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#FFFFFF',
              border: '3px solid #E2E8F0',
              borderRadius: '28px',
              padding: '26px 32px',
              height: '615px',
              width: '740px',
            }}
          >
            {safeImageSrc ? (
              <img src={safeImageSrc} alt={shortTitle} style={{ maxHeight: '415px', maxWidth: '640px', objectFit: 'contain' }} />
            ) : (
              <div style={{ display: 'flex', fontSize: '30px', fontWeight: 900, color: '#DC2626' }}>ÖZEL KAMPANYA</div>
            )}

            <div
              style={{
                display: 'flex',
                marginTop: '22px',
                fontSize: '26px',
                fontWeight: 800,
                color: '#0F172A',
                textAlign: 'center',
                lineHeight: 1.28,
                maxWidth: '670px',
              }}
            >
              {shortTitle}
            </div>
          </div>

          {/* Alt Kurumsal Kırmızı Fiyat & Marka Slogan Kutusu */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              width: '740px',
              backgroundColor: '#DC2626',
              borderRadius: '22px',
              padding: '18px 28px',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {hasDiscount ? (
                <span style={{ display: 'flex', fontSize: '21px', color: '#FECACA', textDecoration: 'line-through', fontWeight: 700 }}>
                  {oldPrice.toLocaleString('tr-TR')} TL
                </span>
              ) : (
                <span style={{ display: 'flex' }} />
              )}
              <span style={{ display: 'flex', fontSize: '48px', color: '#FFFFFF', fontWeight: 900, lineHeight: 1.05 }}>
                {price.toLocaleString('tr-TR')} TL
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
              <span
                style={{
                  display: 'flex',
                  backgroundColor: '#FFFFFF',
                  color: '#DC2626',
                  fontSize: '19px',
                  fontWeight: 900,
                  padding: '9px 16px',
                  borderRadius: '12px',
                }}
              >
                Gerçek İndirimin Adresi
              </span>
              <span style={{ display: 'flex', color: '#FEE2E2', fontSize: '15px', fontWeight: 700 }}>
                @harbifirsat • Seçilmiş Kampanya
              </span>
            </div>
          </div>
        </div>
      ),
      { width: 1080, height: 1080, headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (err: any) {
    return new Response(`Afiş hatası: ${err.message}`, { status: 500 });
  }
}
