import { ImageResponse } from 'next/og';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';


function detectBrandInfo(product: any): { name: string; domain: string } {
  const title = String(product?.title || "").trim();
  const agent = String(product?.found_by_agent || "").trim();
  const text = (title + " " + agent + " " + String(product?.image_url || "")).toLowerCase();

  const brands: Array<[RegExp, string, string]> = [
    [/\barena\b/, "ARENA", "arenasport.com"],
    [/under\s*armour/, "UNDER ARMOUR", "underarmour.com"],
    [/daniel\s*wellington|sheffield|petite\s*melrose/, "DANIEL WELLINGTON", "danielwellington.com"],
    [/puma/, "PUMA", "puma.com"],
    [/nike|jordan/, "NIKE", "nike.com"],
    [/adidas/, "ADIDAS", "adidas.com"],
    [/new\s*balance/, "NEW BALANCE", "newbalance.com.tr"],
    [/skechers/, "SKECHERS", "skechers.com.tr"],
    [/converse/, "CONVERSE", "converse.com.tr"],
    [/\bvans\b/, "VANS", "vans.com.tr"],
    [/\bcrocs\b/, "CROCS", "crocs.com.tr"],
    [/timberland/, "TIMBERLAND", "timberland.com"],
    [/levi'?s/, "LEVI'S", "levi.com"],
    [/columbia/, "COLUMBIA", "columbia.com"],
    [/north\s*face/, "THE NORTH FACE", "thenorthface.com.tr"],
    [/jack\s*wolfskin/, "JACK WOLFSKIN", "jack-wolfskin.com"],
    [/slazenger/, "SLAZENGER", "slazenger.com"],
    [/reebok/, "REEBOK", "reebok.com"],
    [/salomon/, "SALOMON", "salomon.com"],
    [/hummel/, "HUMMEL", "hummel.com.tr"],
    [/\blotto\b/, "LOTTO", "lotto.it"],
    [/\bkappa\b/, "KAPPA", "kappa.com"],
    [/\bfila\b/, "FILA", "fila.com"],
    [/koton/, "KOTON", "koton.com"],
    [/colin'?s/, "COLIN'S", "colins.com.tr"],
    [/\bmavi\b/, "MAVİ", "mavi.com"],
    [/defacto/, "DEFACTO", "defacto.com.tr"],
    [/lc\s*waikiki|lcw/, "LC WAIKIKI", "lcw.com"],
    [/hatemo[gğ]lu/, "HATEMOĞLU", "hatemoglu.com"],
    [/ki[gğ][ıi]l[ıi]/, "KİĞILI", "kigili.com"],
    [/alt[ıi]ny[ıi]ld[ıi]z/, "ALTINYILDIZ", "altinyildizclassics.com"],
    [/damat|tween/, "DS DAMAT", "dsdamat.com"],
    [/pierre\s*cardin/, "PIERRE CARDIN", "pierrecardin.com.tr"],
    [/us\s*polo|u\.s\.\s*polo|uspa/, "U.S. POLO ASSN.", "uspoloassn.com.tr"],
    [/tommy\s*hilfiger/, "TOMMY HILFIGER", "tommy.com"],
    [/calvin\s*klein/, "CALVIN KLEIN", "calvinklein.com"],
    [/lacoste/, "LACOSTE", "lacoste.com.tr"],
    [/\bguess\b/, "GUESS", "guess.eu"],
    [/\bnetwork\b/, "NETWORK", "network.com.tr"],
    [/ipekyol/, "İPEKYOL", "ipekyol.com.tr"],
    [/derimod/, "DERİMOD", "derimod.com.tr"],
    [/hoti[cç]/, "HOTİÇ", "hotic.com.tr"],
    [/bambi/, "BAMBI", "bambiayakkabi.com.tr"],
    [/dagi/, "DAGİ", "dagi.com.tr"],
    [/casio/, "CASIO", "casio.com"],
    [/fossil/, "FOSSIL", "fossil.com"],
    [/swatch/, "SWATCH", "swatch.com"],
    [/seiko/, "SEIKO", "seikowatches.com"],
    [/ray-?ban/, "RAY-BAN", "ray-ban.com"],
    [/beverly\s*hills/, "BEVERLY HILLS POLO", "saatvesaat.com.tr"],
    [/saat\s*&\s*saat|saatvesaat/, "SAAT & SAAT", "saatvesaat.com.tr"],
    [/k[uü]tahya\s*porselen/, "KÜTAHYA PORSELEN", "kutahyaporselen.com"],
    [/karaca/, "KARACA", "karaca.com"],
    [/tefal/, "TEFAL", "tefal.com.tr"],
    [/korkmaz/, "KORKMAZ", "korkmazstore.com.tr"],
    [/emsan/, "EMSAN", "emsan.com.tr"],
    [/schafer/, "SCHAFER", "schafer.com.tr"],
    [/pa[sş]abah[cç]e/, "PAŞABAHÇE", "pasabahcemagazalari.com"],
    [/madame\s*coco/, "MADAME COCO", "madamecoco.com"],
    [/english\s*home/, "ENGLISH HOME", "englishhome.com"],
    [/ta[cç]\b|linens/, "TAÇ & LINENS", "tac.com.tr"],
    [/yata[sş]|enza\s*home/, "YATAŞ", "yatasbedding.com.tr"],
    [/stanley/, "STANLEY", "stanley1913.com"],
    [/philips/, "PHILIPS", "philips.com.tr"],
    [/bosch/, "BOSCH", "bosch-home.com.tr"],
    [/braun/, "BRAUN", "braun.com"],
    [/dyson/, "DYSON", "dyson.com.tr"],
    [/ar[cç]elik/, "ARÇELİK", "arcelik.com.tr"],
    [/beko/, "BEKO", "beko.com.tr"],
    [/vestel/, "VESTEL", "vestel.com.tr"],
    [/fakir/, "FAKİR", "fakir.com.tr"],
    [/arzum/, "ARZUM", "arzum.com.tr"],
    [/apple|iphone|airpods|earpods|ipad|macbook/, "APPLE", "apple.com"],
    [/samsung/, "SAMSUNG", "samsung.com"],
    [/xiaomi|redmi/, "XIAOMI", "mi.com"],
    [/\bjbl\b/, "JBL", "jbl.com"],
    [/\bsony\b/, "SONY", "sony.com.tr"],
    [/duracell/, "DURACELL", "duracell.com"],
    [/ledvance/, "LEDVANCE", "ledvance.com"],
    [/ko[cç]ta[sş]/, "KOÇTAŞ", "koctas.com.tr"],
    [/ebebek|e-bebek/, "EBEBEK", "ebebek.com"],
    [/chicco/, "CHICCO", "chicco.com.tr"],
    [/prima|pampers/, "PRİMA", "prima.com.tr"],
    [/\bflo\b|kinetix|polaris/, "FLO", "flo.com.tr"],
    [/ayakkab[ıi]\s*d[uü]nyas[ıi]|twigy/, "AYAKKABI DÜNYASI", "ayakkabidunyasi.com.tr"],
    [/d&r|dr\.com\.tr|lego/, "D&R", "dr.com.tr"],
    [/solgar|doppelherz|vitaminler|supplementler|orzax|ocean/, "SUPPLEMENTLER", "supplementler.com"],
    [/yves\s*rocher/, "YVES ROCHER", "yvesrocher.com.tr"],
    [/nivea/, "NIVEA", "nivea.com.tr"],
    [/l'oreal|loreal/, "L'ORÉAL", "lorealparis.com.tr"],
    [/garnier/, "GARNIER", "garnier.com.tr"],
    [/bioderma/, "BIODERMA", "bioderma.com.tr"],
    [/la\s*roche/, "LA ROCHE-POSAY", "laroche-posay.com.tr"],
    [/watsons/, "WATSONS", "watsons.com.tr"],
    [/gratis/, "GRATİS", "gratis.com"],
    [/boyner/, "BOYNER", "boyner.com.tr"],
    [/touristica/, "TOURISTICA", "touristica.com.tr"],
    [/amazon/, "AMAZON TÜRKİYE", "amazon.com.tr"]
  ];

  for (const [rx, name, domain] of brands) {
    if (rx.test(text)) return { name, domain };
  }

  if (agent && !agent.toLowerCase().includes("manuel") && !agent.toLowerCase().includes("harbi")) {
    const cleanStore = agent.replace(/İndirim Avcısı|Fırsat Avcısı/gi, "").trim();
    if (cleanStore.length >= 2) {
      return { name: cleanStore.toUpperCase(), domain: "harbifirsat.com" };
    }
  }

  const firstWord = title.split(/\s+/)[0]?.replace(/[^a-zA-ZçğıöşüÇĞİÖŞÜ0-9&'-]/g, "") || "";
  if (firstWord.length >= 3) {
    return { name: firstWord.toUpperCase(), domain: "harbifirsat.com" };
  }

  return { name: "HARBİ FIRSAT", domain: "harbifirsat.com" };
}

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

    const brand = detectBrandInfo(product);
    const rawLogoUrl = brand.domain === 'harbifirsat.com'
      ? 'https://' + 'www.harbifirsat.com' + '/logo.png'
      : 'https://' + 'www.google.com' + '/s2/favicons?domain=' + brand.domain + '&sz=128';
    let safeLogoSrc = '';
    try {
      const logoRes = await fetch(rawLogoUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      if (logoRes.ok) {
        const lct = (logoRes.headers.get('content-type') || 'image/png').toLowerCase();
        if (lct.includes('png') || lct.includes('jpeg') || lct.includes('jpg') || lct.includes('icon') || lct.includes('webp')) {
          const lbuf = await logoRes.arrayBuffer();
          const mime = lct.includes('jpeg') || lct.includes('jpg') ? 'image/jpeg' : 'image/png';
          safeLogoSrc = `data:${mime};base64,${Buffer.from(lbuf).toString('base64')}`;
        }
      }
    } catch {}

    const price = Number(product.price || 0);
    const oldPrice = Number(product.original_price || 0);
    const hasDiscount = oldPrice > price;
    const discountPct = hasDiscount ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0;
    const rating = Number(product.rating || 0);
    const reviewCount = Number(product.review_count || 0);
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
          {/* Üst Kurumsal Kırmızı Marka & İndirim Şeridi */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              width: '740px',
              backgroundColor: '#DC2626',
              borderRadius: '20px',
              padding: '15px 24px',
            }}
          >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', backgroundColor: '#FFFFFF', padding: '8px 18px', borderRadius: '14px' }}>
            {safeLogoSrc ? (
              <img src={safeLogoSrc} width={36} height={36} style={{ borderRadius: '8px', objectFit: 'contain' }} />
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', borderRadius: '8px', backgroundColor: '#DC2626', color: '#FFFFFF', fontSize: '20px', fontWeight: 900 }}>
                {brand.name.slice(0, 1)}
              </div>
            )}
            <span style={{ display: 'flex', color: '#111827', fontSize: '26px', fontWeight: 900, letterSpacing: '-0.3px' }}>
              {brand.name}
            </span>
          </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {rating > 0 && reviewCount > 0 ? (
                <div
                  style={{
                    display: 'flex',
                    backgroundColor: '#FEF3C7',
                    color: '#92400E',
                    fontSize: '20px',
                    fontWeight: 900,
                    padding: '6px 14px',
                    borderRadius: '12px',
                  }}
                >
                  ★ {rating.toFixed(1)} ({reviewCount})
                </div>
              ) : (
                <div style={{ display: 'flex' }} />
              )}

              {discountPct > 0 ? (
                <div
                  style={{
                    display: 'flex',
                    backgroundColor: '#FFFFFF',
                    color: '#DC2626',
                    fontSize: '22px',
                    fontWeight: 900,
                    padding: '6px 15px',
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
                  FIRSAT
                </div>
              )}
            </div>
          </div>

          {/* Orta Stüdyo Ürün Sahnesi */}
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
              height: '615px',
              width: '740px',
            }}
          >
            {safeImageSrc ? (
              <img src={safeImageSrc} alt={shortTitle} style={{ maxHeight: '415px', maxWidth: '640px', objectFit: 'contain' }} />
            ) : (
              <div style={{ display: 'flex', fontSize: '30px', fontWeight: 900, color: '#DC2626' }}>ÖZEL KAMPANYA</div>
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

          {/* Alt Kurumsal Kırmızı Fiyat & Marka Slogan Kutusu */}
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

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
              <span
                style={{
                  display: 'flex',
                  backgroundColor: '#FFFFFF',
                  color: '#DC2626',
                  fontSize: '19px',
                  fontWeight: 900,
                  padding: '9px 16px',
                  borderRadius: '12px',
                }}
              >
                Gerçek İndirimin Adresi
              </span>
              <span style={{ display: 'flex', color: '#FEE2E2', fontSize: '15px', fontWeight: 700 }}>
                @harbifirsat • Seçilmiş Kampanya
              </span>
            </div>
          </div>
        </div>
      ),
      { width: 1080, height: 1080, headers: { 'Cache-Control': 'public, max-age=3600' } }
    );
  } catch (err: any) {
    return new Response(`Afiş hatası: ${err.message}`, { status: 500 });
  }
}
