export const STORE_CATEGORIES = [
  { id: 'ALL', label: '🔥 Tüm Fırsatlar' },
  { id: 'Giyim', label: '👕 Giyim' },
  { id: 'Ayakkabı & Çanta', label: '👟 Ayakkabı & Çanta' },
  { id: 'Saat & Aksesuar', label: '⌚ Saat & Aksesuar' },
  { id: 'Elektronik', label: '📱 Elektronik' },
  { id: 'Ev & Yaşam', label: '🏠 Ev & Yaşam' },
  { id: 'Anne & Bebek', label: '🍼 Anne & Bebek' },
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

function normTr(s: string): string {
  return (s || '').replace(/İ/g, 'i').replace(/I/g, 'i').replace(/ı/g, 'i').toLowerCase();
}

export function detectAudience(title: string): 'KADIN' | 'ERKEK' | 'COCUK_BEBEK' | 'UNISEX' {
  const t = normTr(title);
  if (/(bebek|cocuk|emzik|biberon|puset|baston|mama|ana kucagi|yukseltici|park yatak|yas|sinif|kiz |erkek cocuk)/.test(t)) return 'COCUK_BEBEK';
  if (/(kadin|wmns|bayan|elbise|etek|bluz|sutyen|bustiyer|korse|tanga|string|hamile|topuklu|mary jane|loafer|bikini|mayo)/.test(t)) return 'KADIN';
  if (/(erkek|boxer|d-men)/.test(t)) return 'ERKEK';
  return 'UNISEX';
}

export function detectSmartCategory(title: string, fallback = 'Ev & Yaşam'): string {
  const t = normTr(title);
  if (/(silecek|bosch|oto |parkmatik|merdiven|matkap)/.test(t)) return 'Oto & Yapı';
  if (/(yemek takimi|kahvalti takimi|pasta takimi|catal bicak|porselen|kutahya|tencere|tava|tabak|kahve makinesi|kahve fincan|kahve takim|turk kahvesi|filtre kahve|fincan|bardak|kupa|tost makinesi|espresso|airfryer|carsaf|nevresim|yastik|alez|guneslik|kutu|hurc|masa ortusu|raf ortusu|kesme tahtasi|makas|kepce|ayna|baza|kase|kurulama bezi)/.test(t)) return 'Ev & Yaşam';
  if (/(emzik|biberon|puset|bebek arabasi|mama sandalyesi|kavanoz mama|ana kucagi|yukseltici|park yatak|gogus ucu)/.test(t)) return 'Anne & Bebek';
  if (/(ayakkabi|sneaker|bot|sandalet|terlik|loafer|canta|backpack|waistpack|portfoy|cuzdan|kartlik)/.test(t)) return 'Ayakkabı & Çanta';
  if (/(kol saati|saati|casio|bering|polo club|bileklik|bangle|cuff|bracelet|gozluk|kemer|kolye|kupe)/.test(t)) return 'Saat & Aksesuar';
  if (/(tisort|t-shirt|gomlek|pantolon|jean|ceket|mont|yelek|kazak|triko|esofman|tayt|sort|elbise|etek|boxer|tanga|string|bustiyer|korse|polar|sweatshirt|bluz|atlet|pijama|bere|sapka|corap|bikini|mayo|hoodie|suveter|polo|hirka|tunik|kaban|trenckot|parka|gecelik|sabahlik|kulot|atki|sal|kapusonlu|bisiklet yaka|slim fit|regular fit|oversize)/.test(t)) return 'Giyim';
  if (/(iphone|samsung|xiaomi|telefon|kulaklik|earpods|airpods|bilgisayar|laptop|televizyon|monitor|sarj|kablo|ekran koruyucu|akilli saat|bluetooth|hoparlor|pil |alkalin|duracell|ledvance|aplik|senso)/.test(t)) return 'Elektronik';
  if (/(kitap|masal|lego|oyuncak|puzzle|matematik|tonguc|kalem|sinif|insanliginizi|zikkimin)/.test(t)) return 'Kitap & Hobi';
  if (/(kamp|cadir|matara|termos|stanley|eldiven|wristband|band)/.test(t)) return 'Spor & Outdoor';
  if (/(parfum|krem|serum|sampuan|makyaj|vitamin|omega|kapsul|tablet|yagi|deterjan|bakim|pastil|magnezyum|bromelain|ginseng|dis macunu|vucut spreyi|gummies)/.test(t)) return 'Kozmetik & Bakım';
  return 'Ev & Yaşam';
}

export function normalizeCategory(raw: string, title = ''): string {
  return detectSmartCategory(title, raw || 'Ev & Yaşam');
}
