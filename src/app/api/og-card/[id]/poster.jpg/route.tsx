import { ImageResponse } from 'next/og';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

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
    const rawTitle = String(product.title || 'HarbiFırsat Özel İndirim');
    const shortTitle = rawTitle.length > 56 ? rawTitle.slice(0, 56) + '...' : rawTitle;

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
            backgroundColor: '#FFFFFF',
            padding: '44px 175px',
            fontFamily: 'sans-serif',
          }}
        >
          {/* Üst Minimalist Dergi / Marka Başlığı (Sahte buton yok) */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '730px', borderBottom: '2px solid #F1F5F9', paddingBottom: '18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ display: 'flex', width: '12px', height: '12px', borderRadius: '6px', backgroundColor: '#DC2626' }} />
              <span style={{ display: 'flex', color: '#0F172A', fontSize: '25px', fontWeight: 900, letterSpacing: '-0.5px' }}>
                harbi<span style={{ color: '#DC2626' }}>fırsat</span>
              </span>
            </div>

            {discountPct > 0 ? (
              <div style={{ display: 'flex', backgroundColor: '#FEF2F2', color: '#DC2626', border: '1.5px solid #FECACA', fontSize: '22px', fontWeight: 900, padding: '6px 16px', borderRadius: '999px' }}>
                %{discountPct} İNDİRİM
              </div>
            ) : (
              <div style={{ display: 'flex', color: '#64748B', fontSize: '20px', fontWeight: 700 }}>
                SEÇİLMİŞ FIRSAT
              </div>
            )}
          </div>

          {/* Orta Geniş Stüdyo Ürün Fotoğrafı */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '630px', width: '730px' }}>
            {safeImageSrc ? (
              <img src={safeImageSrc} alt={shortTitle} style={{ maxHeight: '460px', maxWidth: '680px', objectFit: 'contain' }} />
            ) : (
              <div style={{ display: 'flex', fontSize: '30px', fontWeight: 900, color: '#DC2626' }}>HARBİFIRSAT ÖZEL</div>
            )}

            <div style={{ display: 'flex', marginTop: '28px', fontSize: '27px', fontWeight: 700, color: '#1E293B', textAlign: 'center', lineHeight: 1.3, maxWidth: '690px' }}>
              {shortTitle}
            </div>
          </div>

          {/* Alt Temiz Fiyat Tipografisi (Yanıltıcı buton kaldırıldı) */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', width: '730px', borderTop: '2px solid #F1F5F9', paddingTop: '20px' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ display: 'flex', fontSize: '18px', color: '#64748B', fontWeight: 700, marginBottom: '4px' }}>
                GÜNCEL FIRSAT FİYATI
              </span>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '16px' }}>
                <span style={{ display: 'flex', fontSize: '52px', color: '#DC2626', fontWeight: 900, lineHeight: 1 }}>
                  {price.toLocaleString('tr-TR')} ₺
                </span>
                {hasDiscount ? (
                  <span style={{ display: 'flex', fontSize: '24px', color: '#94A3B8', textDecoration: 'line-through', fontWeight: 600 }}>
                    {oldPrice.toLocaleString('tr-TR')} ₺
                  </span>
                ) : (
                  <span style={{ display: 'flex' }} />
                )}
              </div>
            </div>

            <span style={{ display: 'flex', fontSize: '18px', color: '#475569', fontWeight: 700 }}>
              @harbifirsat
            </span>
          </div>
        </div>
      ),
      { width: 1080, height: 1080, headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (err: any) {
    return new Response(`Afiş hatası: ${err.message}`, { status: 500 });
  }
}
