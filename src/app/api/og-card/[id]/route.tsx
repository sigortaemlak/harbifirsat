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
            <div style={{ display: 'flex', backgroundColor: '#dc2626', color: 'white', padding: '16px 32px', borderRadius: '20px', fontSize: '38px', fontWeight: 900 }}>
              harbifirsat.com
            </div>
            {discount > 0 && (
              <div style={{ display: 'flex', backgroundColor: '#0f172a', color: 'white', padding: '16px 32px', borderRadius: '999px', fontSize: '38px', fontWeight: 900 }}>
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
              borderRadius: '36px',
              height: '460px',
              padding: '40px',
              border: '3px solid #e2e8f0',
              textAlign: 'center',
            }}
          >
            <div style={{ display: 'flex', fontSize: '28px', fontWeight: 800, color: '#dc2626', marginBottom: '20px' }}>
              {String(product.category || 'GUNUN FIRSATI').toUpperCase()}
            </div>
            <div style={{ display: 'flex', fontSize: '44px', fontWeight: 900, color: '#0f172a', lineHeight: 1.3 }}>
              {String(product.title).slice(0, 85)}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#dc2626', color: 'white', padding: '40px 48px', borderRadius: '36px' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {product.original_price && (
                <span style={{ fontSize: '32px', color: '#fecaca', textDecoration: 'line-through' }}>
                  {Number(product.original_price).toLocaleString('tr-TR')} TL
                </span>
              )}
              <span style={{ fontSize: '68px', fontWeight: 900 }}>
                {Number(product.price).toLocaleString('tr-TR')} TL
              </span>
            </div>
            <div style={{ display: 'flex', backgroundColor: 'white', color: '#dc2626', padding: '20px 36px', borderRadius: '22px', fontSize: '30px', fontWeight: 900 }}>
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
