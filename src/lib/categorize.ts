export const STORE_CATEGORIES = [
  { id: 'ALL', label: '🔥 Tüm Fırsatlar' },
  { id: 'Elektronik', label: '📱 Elektronik' },
  { id: 'Ev & Mutfak', label: '🏠 Ev & Mutfak' },
  { id: 'Ayakkabı & Moda', label: '👟 Ayakkabı & Moda' },
  { id: 'Kozmetik & Bakım', label: '💄 Kozmetik & Bakım' },
  { id: 'Anne & Bebek', label: '🧸 Anne & Bebek' },
  { id: 'Kitap & Hobi', label: '📚 Kitap & Hobi' },
  { id: 'Oto & Yapı', label: '🚗 Oto & Yapı' },
  { id: 'Tatil & Seyahat', label: '🏖️ Tatil & Seyahat' },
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

export function detectSmartCategory(title: string, fallback = 'Ev & Mutfak'): string {
  const t = (title || '').toLowerCase();
  if (/(silecek|bosch|oto |parkmatik|merdiven|matkap)/.test(t)) return 'Oto & Yapı';
  if (/(kitap|masal|lego|oyuncak|puzzle|matematik|tonguç|kalem|sınıf)/.test(t)) return 'Kitap & Hobi';
  if (/(bebek|çocuk|emzik|biberon|puset|baston|mama|ana kucağı|yükseltici|park yatak)/.test(t)) return 'Anne & Bebek';
  if (/(otel|turu|uçak|tatil|seyahat|valiz|kamp|çadır|deniz şortu|bikini|mayo|kayak)/.test(t)) return 'Tatil & Seyahat';
  if (/(parfüm|krem|serum|şampuan|makyaj|vitamin|omega|kapsül|tablet|yağı|deterjan|bakım|pastil|magnezyum|bromelain|ginseng|diş macunu|vücut spreyi|gummies)/.test(t)) return 'Kozmetik & Bakım';
  if (/(iphone|samsung|xiaomi|telefon|kulaklık|earpods|airpods|bilgisayar|laptop|televizyon|monitör|şarj|kablo|ekran koruyucu|akıllı saat|bluetooth|hoparlör|pil |alkalin|duracell|ledvance|aplik|sensö)/.test(t)) return 'Elektronik';
  if (/(ayakkabı|sneaker|bot|sandalet|terlik|loafer|tişört|t-shirt|gömlek|pantolon|jean|ceket|mont|yelek|kazak|triko|eşofman|tayt|şort|elbise|etek|boxer|tanga|string|büstiyer|korse|çanta|cüzdan|kartlık|saat|casio|bering|polo club|bileklik|bangle|cuff|bracelet|polar|sweatshirt|bluz|atlet|pijama|bere|şapka|çorap|eldiven|matara)/.test(t)) return 'Ayakkabı & Moda';
  if (/(tencere|tava|tabak|yemek takımı|kahvaltı takımı|çatal bıçak|kahve|fincan|bardak|kupa|termos|stanley|tost makinesi|espresso|airfryer|çarşaf|nevresim|yastık|alez|güneşlik|kutu|hurç|masa örtüsü|raf örtüsü|kesme tahtası|makas|kepçe|ayna|baza|kase)/.test(t)) return 'Ev & Mutfak';
  return fallback || 'Ev & Mutfak';
}

export function normalizeCategory(raw: string, title = ''): string {
  return detectSmartCategory(title, raw || 'Ev & Mutfak');
}
