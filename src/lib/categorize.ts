export const STORE_CATEGORIES = [
  { id: 'ALL', label: '🔥 Tüm Fırsatlar' },
  { id: 'Giyim', label: '👕 Giyim' },
  { id: 'Ayakkabı & Çanta', label: '👟 Ayakkabı & Çanta' },
  { id: 'Elektronik', label: '📱 Elektronik' },
  { id: 'Ev & Yaşam', label: '🏠 Ev & Yaşam' },
  { id: 'Kozmetik & Bakım', label: '💄 Kozmetik & Bakım' },
  { id: 'Spor & Outdoor', label: '⛺ Spor & Outdoor' },
  { id: 'Kitap & Hobi', label: '📚 Kitap & Hobi' },
  { id: 'Oto & Yapı', label: '🚗 Oto & Yapı' },
];

export const AUDIENCE_FILTERS = [
  { id: 'ALL', label: '👥 Tümü' },
  { id: 'KADIN', label: '👩 Kadın' },
  { id: 'ERKEK', label: '👨 Erkek' },
  { id: 'COCUK_BEBEK', label: '🧸 Çocuk & Bebek' },
];

export const FEATURED_BRANDS = [
  { name: 'Nike', key: 'nike', domain: 'nike.com' },
  { name: 'adidas', key: 'adidas', domain: 'adidas.com' },
  { name: 'Puma', key: 'puma', domain: 'puma.com' },
  { name: 'Under Armour', key: 'under armour', domain: 'underarmour.com' },
  { name: 'Columbia', key: 'columbia', domain: 'columbia.com' },
  { name: 'Koton', key: 'koton', domain: 'koton.com' },
  { name: 'Levi’s', key: 'levi', domain: 'levi.com' },
  { name: 'Philips', key: 'philips', domain: 'philips.com.tr' },
  { name: 'Stanley', key: 'stanley', domain: 'stanley1913.com' },
  { name: 'Kütahya Porselen', key: 'kütahya', domain: 'kutahyaporselen.com' },
  { name: 'Apple', key: 'apple', domain: 'apple.com' },
];

export function detectAudience(title: string): 'KADIN' | 'ERKEK' | 'COCUK_BEBEK' | 'UNISEX' {
  const t = (title || '').toLowerCase();
  if (/(bebek|çocuk|emzik|biberon|puset|baston|mama|ana kucağı|yükseltici|park yatak|yaş|sınıf|kız |erkek çocuk)/.test(t)) {
    return 'COCUK_BEBEK';
  }
  if (/(kadın|wmns|bayan|elbise|etek|bluz|sütyen|büstiyer|korse|tanga|string|hamile|topuklu|mary jane|loafer|bikini|mayo)/.test(t)) {
    return 'KADIN';
  }
  if (/(erkek|boxer|d-men)/.test(t)) {
    return 'ERKEK';
  }
  return 'UNISEX';
}

export function detectSmartCategory(title: string, fallback = 'Ev & Yaşam'): string {
  const t = (title || '').toLowerCase();
  if (/(silecek|bosch|oto |parkmatik|merdiven|matkap)/.test(t)) return 'Oto & Yapı';
  if (/(kitap|masal|lego|oyuncak|puzzle|matematik|tonguç|kalem|sınıf)/.test(t)) return 'Kitap & Hobi';
  if (/(parfüm|krem|serum|şampuan|makyaj|vitamin|omega|kapsül|tablet|yağı|deterjan|bakım|pastil|magnezyum|bromelain|ginseng|diş macunu|vücut spreyi|gummies)/.test(t)) return 'Kozmetik & Bakım';
  if (/(iphone|samsung|xiaomi|telefon|kulaklık|earpods|airpods|bilgisayar|laptop|televizyon|monitör|şarj|kablo|ekran koruyucu|akıllı saat|bluetooth|hoparlör|pil |alkalin|duracell|ledvance|aplik|sensö)/.test(t)) return 'Elektronik';
  if (/(ayakkabı|sneaker|bot|sandalet|terlik|loafer|çanta|backpack|waistpack|portföy|cüzdan|kartlık)/.test(t)) return 'Ayakkabı & Çanta';
  if (/(kamp|çadır|kayak|matara|termos|stanley|eldiven|deniz şortu|yüzücü|koşu|antrenman)/.test(t)) return 'Spor & Outdoor';
  if (/(tişört|t-shirt|gömlek|pantolon|jean|ceket|mont|yelek|kazak|triko|eşofman|tayt|şort|elbise|etek|boxer|tanga|string|büstiyer|korse|saat|casio|bering|polo club|bileklik|bangle|cuff|bracelet|polar|sweatshirt|bluz|atlet|pijama|bere|şapka|çorap|bikini|mayo)/.test(t)) return 'Giyim';
  if (/(tencere|tava|tabak|yemek takımı|kahvaltı takımı|çatal bıçak|kahve|fincan|bardak|kupa|tost makinesi|espresso|airfryer|çarşaf|nevresim|yastık|alez|güneşlik|kutu|hurç|masa örtüsü|raf örtüsü|kesme tahtası|makas|kepçe|ayna|baza|kase|emzik|biberon|puset|bebek arabası|mama|bezi)/.test(t)) return 'Ev & Yaşam';
  return 'Ev & Yaşam';
}

export function normalizeCategory(raw: string, title = ''): string {
  return detectSmartCategory(title, raw || 'Ev & Yaşam');
}
