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
          {/* Üst Kurumsal Kırmızı Marka & İndirim Şeridi (740px Güvenli Merkez) */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              width: '740px',
              backgroundColor: '#DC2626',
              borderRadius: '20px',
              padding: '14px 24px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ display: 'flex', color: '#FFFFFF', fontSize: '26px', fontWeight: 900, letterSpacing: '-0.5px' }}>
                harbifırsat.com
              </span>
            </div>

            {discountPct > 0 ? (
              <div
                style={{
                  display: 'flex',
                  backgroundColor: '#FFFFFF',
                  color: '#DC2626',
                  fontSize: '23px',
                  fontWeight: 900,
                  padding: '6px 16px',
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
                GÜNÜN FIRSATI
              </div>
            )}
          </div>

          {/* Orta Stüdyo Ürün Sahnesi (740px Çerçeveli Beyaz Kart) */}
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
              height: '620px',
              width: '740px',
            }}
          >
            {safeImageSrc ? (
              <img
                src={safeImageSrc}
                alt={shortTitle}
                style={{
                  maxHeight: '410px',
                  maxWidth: '640px',
                  objectFit: 'contain',
                }}
              />
            ) : (
              <div style={{ display: 'flex', fontSize: '32px', fontWeight: 900, color: '#DC2626' }}>
                HARBİFIRSAT ÖZEL KAMPANYA
              </div>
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

          {/* Alt Kurumsal Kırmızı Fiyat & Yönlendirme Kutusu (Grid'de %100 Tam Okunur) */}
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

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-end',
                gap: '4px',
              }}
            >
              <span
                style={{
                  display: 'flex',
                  backgroundColor: '#FFFFFF',
                  color: '#DC2626',
                  fontSize: '20px',
                  fontWeight: 900,
                  padding: '10px 18px',
                  borderRadius: '12px',
                }}
              >
                LİNKE TIKLA →
              </span>
              <span style={{ display: 'flex', color: '#FEE2E2', fontSize: '15px', fontWeight: 700 }}>
                Açıklamadaki Bağlantıdan İncele
              </span>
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
