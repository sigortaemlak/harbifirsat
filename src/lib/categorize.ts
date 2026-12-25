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

export function detectSmartCategory(title: string, sourceHint = ''): string {
  const text = `${title} ${sourceHint}`.toLowerCase();

  if (/(touristica|otel|tatil|tur|konaklama|uçak|seyahat|jolly|ets)/i.test(text)) {
    return 'Tatil & Seyahat';
  }
  if (/(ayakkabı|bot|çizme|sneaker|mont|ceket|tişört|pantolon|kazak|sweatshirt|elbise|gömlek|çanta|columbia|flo|hatemoğlu|dagi|colin|gap|koton|defacto|boyner)/i.test(text)) {
    return 'Ayakkabı & Moda';
  }
  if (/(bebek|ebebek|çocuk|emzik|biberon|bez|oyuncak|puset|mama)/i.test(text)) {
    return 'Anne, Bebek & Oyuncak';
  }
  if (/(kitap|roman|d&r|defter|kalem|kırtasiye|oyun|puzzle|plak)/i.test(text)) {
    return 'Kitap, Hobi & Yaşam';
  }
  if (/(parfüm|krem|şampuan|serum|makyaj|ruj|epilasyon|tıraş|diş|bakım|watsons|gratis|lumea)/i.test(text)) {
    return 'Kozmetik & Kişisel Bakım';
  }
  if (/(airfryer|süpürge|kahve|tencere|tava|termos|stanley|bardak|mutfak|nevresim|yastık|blender|ütü|dyson|philips|karaca)/i.test(text)) {
    return 'Ev & Mutfak';
  }
  if (/(kulaklık|telefon|bilgisayar|laptop|tablet|akıllı saat|televizyon|tv|şarj|kablo|hoparlör|jbl|apple|samsung|xiaomi|anker|kamera|monitör)/i.test(text)) {
    return 'Elektronik & Teknoloji';
  }
  return 'Ev & Mutfak';
}
