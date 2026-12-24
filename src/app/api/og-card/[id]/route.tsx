import { ImageResponse } from 'next/og';
import { supabase } from '@/lib/supabase';

export const runtime = 'edge';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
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
        {/* Üst Marka Şeridi */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{ backgroundColor: '#dc2626', color: 'white', padding: '12px 24px', borderRadius: '16px', fontSize: '34px', fontWeight: 900 }}>
              harbifırsat.com
            </div>
          </div>
          {discount > 0 && (
            <div style={{ backgroundColor: '#dc2626', color: 'white', padding: '14px 28px', borderRadius: '999px', fontSize: '36px', fontWeight: 900 }}>
              %{discount} İNDİRİM
            </div>
          )}
        </div>

        {/* Orta Ürün Görseli Kutusu */}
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
          {product.image_url ? (
            <img src={product.image_url} style={{ maxHeight: '460px', maxWidth: '900px', objectFit: 'contain' }} />
          ) : (
            <div style={{ fontSize: '40px', color: '#94a3b8' }}>HarbiFırsat</div>
          )}
        </div>

        {/* Alt Başlık ve Fiyat Alanı */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', backgroundColor: 'white', padding: '36px', borderRadius: '32px', border: '2px solid #e2e8f0' }}>
          <div style={{ fontSize: '34px', fontWeight: 800, color: '#0f172a', lineHeight: 1.25 }}>
            {String(product.title).slice(0, 75)}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '20px' }}>
              <span style={{ fontSize: '58px', fontWeight: 900, color: '#dc2626' }}>
                {Number(product.price).toLocaleString('tr-TR')} ₺
              </span>
              {product.original_price && (
                <span style={{ fontSize: '34px', color: '#94a3b8', textDecoration: 'line-through' }}>
                  {Number(product.original_price).toLocaleString('tr-TR')} ₺
                </span>
              )}
            </div>
            <div style={{ backgroundColor: '#0f172a', color: 'white', padding: '16px 28px', borderRadius: '18px', fontSize: '26px', fontWeight: 800 }}>
              Fırsatı Yakala →
            </div>
          </div>
        </div>
      </div>
    ),
    { width: 1080, height: 1080 }
  );
}
