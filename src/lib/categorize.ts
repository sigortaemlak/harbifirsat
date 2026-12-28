export const STORE_CATEGORIES = [
  { id: 'ALL', label: '🔥 Tüm Fırsatlar' },
  { id: 'Elektronik & Teknoloji', label: '📱 Elektronik' },
  { id: 'Ev & Mutfak', label: '🏠 Ev & Mutfak' },
  { id: 'Ayakkabı & Moda', label: '👟 Ayakkabı & Moda' },
  { id: 'Kozmetik & Kişisel Bakım', label: '💄 Kozmetik & Bakım' },
  { id: 'Anne, Bebek & Oyuncak', label: '🧸 Anne & Bebek' },
  { id: 'Kitap, Hobi & Yaşam', label: '📚 Kitap & Hobi' },
  { id: 'Tatil & Seyahat', label: '🏖️ Tatil & Seyahat' },
];

export function detectSmartCategory(title: string, fallback = 'Ev & Mutfak'): string {
  const t = title.toLowerCase();

  if (/(kitap|roman|masal|hikaye|öykü|şiir|deneme|lego|oyuncak|puzzle|yapboz|kutu oyunu|hobi|gitar|piyano)/.test(t)) {
    return 'Kitap & Hobi';
  }
  if (/(bebek|çocuk|emzik|biberon|bebek arabası|puset|mama|bez|çocuk tişört|kız bebek|erkek bebek)/.test(t)) {
    return 'Anne & Bebek';
  }
  if (/(otel|tur |turu|uçak|bilet|tatil|seyahat|valiz|bavul|kamp|çadır|uyku tulumu|deniz şortu|bikini|mayo|kayak)/.test(t)) {
    return 'Tatil & Seyahat';
  }
  if (/(parfüm|krem|serum|şampuan|makyaj|ruj|rimel|fondöten|vitamin|omega|kapsül|tablet|takviye|kantaron|yağı|deterjan|bakım|sabun|losyon|güneş kremi)/.test(t)) {
    return 'Kozmetik & Bakım';
  }
  if (/(iphone|samsung|xiaomi|telefon|kulaklık|earpods|airpods|bilgisayar|laptop|tablet|televizyon|tv|monitör|klavye|mouse|şarj|kablo|ekran koruyucu|kamera|akıllı saat|bluetooth|hoparlör|pil |alkalin|ledvance|ampul|aydınlatma)/.test(t)) {
    return 'Elektronik';
  }
  if (/(ayakkabı|sneaker|bot|çizme|sandalet|terlik|tişört|t-shirt|gömlek|pantolon|jean|ceket|mont|kaban|yelek|kazak|triko|eşofman|tayt|şort|elbise|etek|iç giyim|boxer|tanga|sütyen|büstiyer|korse|çanta|cüzdan|kartlık|kemer|kol saati|saat |gözlük|bileklik|takı|polar|sweatshirt)/.test(t)) {
    return 'Ayakkabı & Moda';
  }
  if (/(tencere|tava|tabak|yemek takımı|kahve|fincan|bardak|termos|stanley|tost makinesi|espresso|airfryer|süpürge|ütü|blender|mikser|çarşaf|nevresim|yastık|perde|güneşlik|halı|kutu|makas|kepçe|mutfak|banyo|dekorasyon)/.test(t)) {
    return 'Ev & Mutfak';
  }

  return fallback || 'Ev & Mutfak';
}
