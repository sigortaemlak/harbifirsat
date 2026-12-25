import { ImageResponse } from 'next/og';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
    const client = createClient(url, key);

    const { data: product } = await client
      .from('products')
      .select('*')
      .eq('id', id)
      .single();

    if (!product) {
      return new Response('Ürün bulunamadı', { status: 404 });
    }

    let safeImageSrc = '';
    if (product.image_url && String(product.image_url).startsWith('http')) {
      try {
        const imgRes = await fetch(product.image_url, {
          headers: { 'User-Agent': 'Mozilla/5.0' },
        });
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
    const savedAmount = hasDiscount ? Math.round(oldPrice - price) : 0;
    const rawTitle = String(product.title || 'HarbiFırsat Özel İndirim');
    const shortTitle = rawTitle.length > 74 ? rawTitle.slice(0, 74) + '...' : rawTitle;

    return new ImageResponse(
      (
        <div
          style={{
            width: '1080px',
            height: '1350px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            backgroundColor: '#0B1120',
            padding: '54px 60px',
            fontFamily: 'sans-serif',
          }}
        >
          {/* Üst Kurumsal Şerit */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div
                style={{
                  display: 'flex',
                  backgroundColor: '#E11D48',
                  color: '#FFFFFF',
                  fontSize: '30px',
                  fontWeight: 900,
                  padding: '12px 26px',
                  borderRadius: '18px',
                }}
              >
                HARBİFIRSAT
              </div>
              <div
                style={{
                  display: 'flex',
                  backgroundColor: '#1E293B',
                  color: '#CBD5E1',
                  fontSize: '23px',
                  fontWeight: 700,
                  padding: '12px 22px',
                  borderRadius: '18px',
                }}
              >
                {String(product.category || 'GÜNÜN FIRSATI').toUpperCase()}
              </div>
            </div>

            {discountPct > 0 ? (
              <div
                style={{
                  display: 'flex',
                  backgroundColor: '#FACC15',
                  color: '#0F172A',
                  fontSize: '32px',
                  fontWeight: 900,
                  padding: '12px 26px',
                  borderRadius: '18px',
                }}
              >
                %{discountPct} İNDİRİM
              </div>
            ) : (
              <div style={{ display: 'flex' }} />
            )}
          </div>

          {/* Orta Stüdyo Ürün Sahnesi */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#FFFFFF',
              borderRadius: '36px',
              padding: '40px',
              height: '720px',
              width: '100%',
            }}
          >
            {safeImageSrc ? (
              <img
                src={safeImageSrc}
                alt={shortTitle}
                style={{
                  maxHeight: '460px',
                  maxWidth: '820px',
                  objectFit: 'contain',
                }}
              />
            ) : (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '420px',
                  fontSize: '42px',
                  fontWeight: 900,
                  color: '#E11D48',
                }}
              >
                HARBİFIRSAT ÖZEL KAMPANYA
              </div>
            )}

            <div
              style={{
                display: 'flex',
                marginTop: '30px',
                fontSize: '33px',
                fontWeight: 800,
                color: '#0F172A',
                textAlign: 'center',
                lineHeight: 1.25,
                maxWidth: '860px',
              }}
            >
              {shortTitle}
            </div>
          </div>

          {/* Alt Fiyat ve Yönlendirme Kartı */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
              backgroundColor: '#111827',
              border: '2px solid #1F2937',
              borderRadius: '30px',
              padding: '30px 42px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {hasDiscount ? (
                  <span style={{ display: 'flex', fontSize: '28px', color: '#94A3B8', textDecoration: 'line-through', fontWeight: 700 }}>
                    {oldPrice.toLocaleString('tr-TR')} TL
                  </span>
                ) : (
                  <span style={{ display: 'flex' }} />
                )}
                <span style={{ display: 'flex', fontSize: '66px', color: '#FFFFFF', fontWeight: 900, lineHeight: 1.05 }}>
                  {price.toLocaleString('tr-TR')} TL
                </span>
              </div>

              {savedAmount > 0 ? (
                <div
                  style={{
                    display: 'flex',
                    backgroundColor: '#059669',
                    color: '#FFFFFF',
                    fontSize: '28px',
                    fontWeight: 900,
                    padding: '16px 28px',
                    borderRadius: '20px',
                  }}
                >
                  {savedAmount.toLocaleString('tr-TR')} TL TASARRUF!
                </div>
              ) : (
                <div style={{ display: 'flex' }} />
              )}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                backgroundColor: '#E11D48',
                color: '#FFFFFF',
                fontSize: '25px',
                fontWeight: 800,
                padding: '16px',
                borderRadius: '16px',
              }}
            >
              ÜRÜNE GİTMEK İÇİN AÇIKLAMADAKİ LİNKE TIKLA • https://harbifirsat.com
            </div>
          </div>
        </div>
      ),
      { width: 1080, height: 1350 }
    );
  } catch (err: any) {
    return new Response(`Afiş hatası: ${err.message}`, { status: 500 });
  }
}
