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
    const rawTitle = String(product.title || 'HarbiFırsat Özel İndirim');
    const shortTitle = rawTitle.length > 52 ? rawTitle.slice(0, 52) + '...' : rawTitle;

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
            backgroundColor: '#0B1120',
            padding: '44px 165px',
            fontFamily: 'sans-serif',
          }}
        >
          {/* Üst Güvenli Merkez Şeridi (Grid'de %100 Görünür) */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '750px' }}>
            <div
              style={{
                display: 'flex',
                backgroundColor: '#E11D48',
                color: '#FFFFFF',
                fontSize: '24px',
                fontWeight: 900,
                padding: '10px 20px',
                borderRadius: '14px',
                letterSpacing: '0.5px',
              }}
            >
              HARBİFIRSAT
            </div>

            {discountPct > 0 ? (
              <div
                style={{
                  display: 'flex',
                  backgroundColor: '#FACC15',
                  color: '#0F172A',
                  fontSize: '26px',
                  fontWeight: 900,
                  padding: '10px 20px',
                  borderRadius: '14px',
                }}
              >
                %{discountPct} İNDİRİM
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  backgroundColor: '#1E293B',
                  color: '#F8FAFC',
                  fontSize: '22px',
                  fontWeight: 800,
                  padding: '10px 18px',
                  borderRadius: '14px',
                }}
              >
                GÜNÜN FIRSATI
              </div>
            )}
          </div>

          {/* Orta Ürün Sahnesi (750px Güvenli Merkez Kartı) */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#FFFFFF',
              borderRadius: '28px',
              padding: '28px',
              height: '580px',
              width: '750px',
            }}
          >
            {safeImageSrc ? (
              <img
                src={safeImageSrc}
                alt={shortTitle}
                style={{
                  maxHeight: '380px',
                  maxWidth: '640px',
                  objectFit: 'contain',
                }}
              />
            ) : (
              <div style={{ display: 'flex', fontSize: '34px', fontWeight: 900, color: '#E11D48' }}>
                HARBİFIRSAT KAMPANYA
              </div>
            )}

            <div
              style={{
                display: 'flex',
                marginTop: '22px',
                fontSize: '27px',
                fontWeight: 800,
                color: '#0F172A',
                textAlign: 'center',
                lineHeight: 1.25,
                maxWidth: '680px',
              }}
            >
              {shortTitle}
            </div>
          </div>

          {/* Alt Fiyat ve Yönlendirme Bandı (Grid'de %100 Tam Okunur) */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              backgroundColor: '#111827',
              border: '2px solid #1F2937',
              borderRadius: '24px',
              padding: '20px 28px',
              width: '750px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {hasDiscount ? (
                  <span style={{ display: 'flex', fontSize: '22px', color: '#94A3B8', textDecoration: 'line-through', fontWeight: 700 }}>
                    {oldPrice.toLocaleString('tr-TR')} TL
                  </span>
                ) : (
                  <span style={{ display: 'flex' }} />
                )}
                <span style={{ display: 'flex', fontSize: '50px', color: '#FFFFFF', fontWeight: 900, lineHeight: 1.05 }}>
                  {price.toLocaleString('tr-TR')} TL
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  backgroundColor: '#E11D48',
                  color: '#FFFFFF',
                  fontSize: '21px',
                  fontWeight: 900,
                  padding: '14px 20px',
                  borderRadius: '14px',
                }}
              >
                LİNKE TIKLA →
              </div>
            </div>
          </div>
        </div>
      ),
      {
        width: 1080,
        height: 1080,
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    );
  } catch (err: any) {
    return new Response(`Afiş hatası: ${err.message}`, { status: 500 });
  }
}
