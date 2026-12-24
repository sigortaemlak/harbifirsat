import { ImageResponse } from 'next/og';
import { supabase } from '@/lib/supabase';

export const runtime = 'edge';

function arrayBufferToBase64(buffer: ArrayBuffer) {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { data: product } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .single();

    if (!product) {
      return new Response('Ürün bulunamadı', { status: 404 });
    }

    const origin = new URL(req.url).origin;
    let imgDataUrl = `${origin}/logo.png`;

    if (product.image_url) {
      try {
        const imgRes = await fetch(product.image_url);
        if (imgRes.ok) {
          const contentType = imgRes.headers.get('content-type') || 'image/png';
          const buf = await imgRes.arrayBuffer();
          imgDataUrl = `data:${contentType};base64,${arrayBufferToBase64(buf)}`;
        }
      } catch {}
    }

    const discount = product.original_price && product.original_price > product.price
      ? Math.round(((product.original_price - product.price) / product.original_price) * 100)
      : 0;

    return new ImageResponse(
      (
        <div
          style={{
            width: '1080px',
            height: '1080px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            backgroundColor: '#f8fafc',
            padding: '50px',
            fontFamily: 'sans-serif',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ backgroundColor: '#dc2626', color: 'white', padding: '14px 28px', borderRadius: '18px', fontSize: '36px', fontWeight: 900 }}>
              harbifırsat.com
            </div>
            {discount > 0 && (
              <div style={{ backgroundColor: '#0f172a', color: 'white', padding: '14px 28px', borderRadius: '999px', fontSize: '36px', fontWeight: 900 }}>
                %{discount} İNDİRİM
              </div>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'white',
              borderRadius: '32px',
              height: '520px',
              padding: '30px',
              border: '2px solid #e2e8f0',
            }}
          >
            <img src={imgDataUrl} style={{ maxHeight: '450px', maxWidth: '880px', objectFit: 'contain' }} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', backgroundColor: 'white', padding: '36px', borderRadius: '32px', border: '2px solid #e2e8f0' }}>
            <div style={{ fontSize: '34px', fontWeight: 800, color: '#0f172a', lineHeight: 1.25 }}>
              {String(product.title).slice(0, 75)}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '20px' }}>
                <span style={{ fontSize: '60px', fontWeight: 900, color: '#dc2626' }}>
                  {Number(product.price).toLocaleString('tr-TR')} ₺
                </span>
                {product.original_price && (
                  <span style={{ fontSize: '34px', color: '#94a3b8', textDecoration: 'line-through' }}>
                    {Number(product.original_price).toLocaleString('tr-TR')} ₺
                  </span>
                )}
              </div>
              <div style={{ backgroundColor: '#dc2626', color: 'white', padding: '16px 28px', borderRadius: '18px', fontSize: '26px', fontWeight: 800 }}>
                Fırsatı Yakala →
              </div>
            </div>
          </div>
        </div>
      ),
      { width: 1080, height: 1080 }
    );
  } catch (err: any) {
    return new Response(`Afiş hatası: ${err.message}`, { status: 500 });
  }
}
