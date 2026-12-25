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

    // Görseli sunucu tarafında güvenle base64 olarak çek (WebP / yönlendirme hatalarını önler)
    let safeImageSrc = 'https://harbifirsat.com';
    if (product.image_url && String(product.image_url).startsWith('http')) {
      try {
        const imgRes = await fetch(product.image_url, {
          headers: { 'User-Agent': 'Mozilla/5.0' },
        });
        if (imgRes.ok) {
          const contentType = imgRes.headers.get('content-type') || 'image/jpeg';
          if (contentType.includes('jpeg') || contentType.includes('jpg') || contentType.includes('png')) {
            const buf = await imgRes.arrayBuffer();
            const b64 = Buffer.from(buf).toString('base64');
            safeImageSrc = `data:${contentType};base64,${b64}`;
          }
        }
      } catch {}
    }

    const price = Number(product.price || 0);
    const oldPrice = Number(product.original_price || 0);
    const hasDiscount = oldPrice > price;
    const discountPct = hasDiscount ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0;
    const savedAmount = hasDiscount ? Math.round(oldPrice - price) : 0;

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
            padding: '56px 64px',
            fontFamily: 'sans-serif',
          }}
        >
          {/* Üst Kurumsal Marka ve İndirim Şeridi */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div
                style={{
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
                  backgroundColor: '#1E293B',
                  color: '#CBD5E1',
                  fontSize: '24px',
                  fontWeight: 700,
                  padding: '12px 22px',
                  borderRadius: '18px',
                }}
              >
                {String(product.category || 'GÜNÜN FIRSATI').toUpperCase()}
              </div>
            </div>

            {discountPct > 0 && (
              <div
                style={{
                  backgroundColor: '#FACC15',
                  color: '#0F172A',
                  fontSize: '34px',
                  fontWeight: 900,
                  padding: '12px 28px',
                  borderRadius: '18px',
                }}
              >
                %{discountPct} İNDİRİM
              </div>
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
              padding: '44px',
              height: '720px',
              width: '100%',
            }}
          >
            <img
              src={safeImageSrc}
              alt={product.title}
              style={{
                maxHeight: '460px',
                maxWidth: '820px',
                objectFit: 'contain',
              }}
            />

            <div
              style={{
                marginTop: '32px',
                fontSize: '34px',
                fontWeight: 800,
                color: '#0F172A',
                textAlign: 'center',
                lineHeight: 1.25,
                maxWidth: '860px',
                display: 'flex',
              }}
            >
              {String(product.title || '').slice(0, 78)}
              {String(product.title || '').length > 78 ? '...' : ''}
            </div>
          </div>

          {/* Alt Fiyat, Net Tasarruf ve Yönlendirme Kartı */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '22px',
              backgroundColor: '#111827',
              border: '2px solid #1F2937',
              borderRadius: '30px',
              padding: '32px 44px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {hasDiscount && (
                  <span style={{ fontSize: '30px', color: '#94A3B8', textDecoration: 'line-through', fontWeight: 700 }}>
                    {oldPrice.toLocaleString('tr-TR')} TL
                  </span>
                )}
                <span style={{ fontSize: '68px', color: '#FFFFFF', fontWeight: 900, lineHeight: 1.05 }}>
                  {price.toLocaleString('tr-TR')} TL
                </span>
              </div>

              {savedAmount > 0 && (
                <div
                  style={{
                    backgroundColor: '#059669',
                    color: '#FFFFFF',
                    fontSize: '30px',
                    fontWeight: 900,
                    padding: '18px 30px',
                    borderRadius: '20px',
                  }}
                >
                  🔥 {savedAmount.toLocaleString('tr-TR')} TL KÂR!
                </div>
              )}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                backgroundColor: '#E11D48',
                color: '#FFFFFF',
                fontSize: '26px',
                fontWeight: 800,
                padding: '16px',
                borderRadius: '16px',
              }}
            >
              👆 ÜRÜNE GİTMEK İÇİN AÇIKLAMADAKİ LİNKE TIKLA • https://harbifirsat.com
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
