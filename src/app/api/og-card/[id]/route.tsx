import { ImageResponse } from 'next/og';
import { getAdminSupabase } from '@/lib/supabase';

export const runtime = 'nodejs';

export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const supabaseAdmin = getAdminSupabase();
    const { data: product } = await supabaseAdmin
      .from('products')
      .select('*')
      .eq('id', id)
      .single();

    if (!product) {
      return new Response('Ürün bulunamadı', { status: 404 });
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
                  letterSpacing: '-0.5px',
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
              boxShadow: '0 25px 50px rgba(0,0,0,0.45)',
            }}
          >
            <img
              src={product.image_url}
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
                letterSpacing: '0.5px',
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
