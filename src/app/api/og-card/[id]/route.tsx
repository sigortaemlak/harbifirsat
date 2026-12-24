import { ImageResponse } from 'next/og';
import { supabase } from '@/lib/supabase';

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

    let imgDataUrl: string | null = null;
    if (product.image_url) {
      try {
        const imgRes = await fetch(product.image_url, {
          headers: { 'User-Agent': 'Mozilla/5.0' },
        });
        if (imgRes.ok) {
          const contentType = imgRes.headers.get('content-type') || 'image/jpeg';
          if (contentType.includes('png') || contentType.includes('jpeg') || contentType.includes('jpg')) {
            const arrayBuf = await imgRes.arrayBuffer();
            imgDataUrl = `data:${contentType};base64,${Buffer.from(arrayBuf).toString('base64')}`;
          }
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
            padding: '46px',
            fontFamily: 'sans-serif',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', backgroundColor: '#dc2626', color: 'white', padding: '14px 30px', borderRadius: '18px', fontSize: '36px', fontWeight: 900 }}>
              harbifirsat.com
            </div>
            {discount > 0 && (
              <div style={{ display: 'flex', backgroundColor: '#0f172a', color: 'white', padding: '14px 30px', borderRadius: '999px', fontSize: '36px', fontWeight: 900 }}>
                %{discount} INDIRIM
              </div>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'white',
              borderRadius: '32px',
              height: '540px',
              padding: '32px',
              border: '3px solid #e2e8f0',
              textAlign: 'center',
            }}
          >
            {imgDataUrl ? (
              <img src={imgDataUrl} style={{ maxHeight: '350px', maxWidth: '750px', objectFit: 'contain', marginBottom: '20px' }} />
            ) : (
              <div style={{ display: 'flex', fontSize: '26px', fontWeight: 800, color: '#dc2626', marginBottom: '16px' }}>
                {String(product.category || 'GUNUN FIRSATI').toUpperCase()}
              </div>
            )}
            <div style={{ display: 'flex', fontSize: '34px', fontWeight: 800, color: '#0f172a', lineHeight: 1.25 }}>
              {String(product.title).slice(0, 75)}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#dc2626', color: 'white', padding: '36px 44px', borderRadius: '32px' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {product.original_price && (
                <span style={{ fontSize: '30px', color: '#fecaca', textDecoration: 'line-through' }}>
                  {Number(product.original_price).toLocaleString('tr-TR')} TL
                </span>
              )}
              <span style={{ fontSize: '64px', fontWeight: 900 }}>
                {Number(product.price).toLocaleString('tr-TR')} TL
              </span>
            </div>
            <div style={{ display: 'flex', backgroundColor: 'white', color: '#dc2626', padding: '18px 34px', borderRadius: '20px', fontSize: '28px', fontWeight: 900 }}>
              Firsati Yakala
            </div>
          </div>
        </div>
      ),
      { width: 1080, height: 1080 }
    );
  } catch (err: any) {
    return new Response(`Afis hatasi: ${err.message}`, { status: 500 });
  }
}
