export default function SozlesmelerPage() {
  return (
    <div className="max-w-4xl mx-auto p-6 space-y-10 text-gray-800 bg-white my-8 rounded-xl shadow-sm border">
      <div className="flex justify-between items-center border-b pb-4">
        <h1 className="text-2xl font-bold text-orange-600">Yasal Bilgilendirme ve Sözleşmeler</h1>
        <a href="/" className="text-sm text-blue-600 hover:underline">← Ana Sayfaya Dön</a>
      </div>

      <section id="mesafeli-satis" className="space-y-2">
        <h2 className="text-xl font-bold">1. Mesafeli Satış Sözleşmesi</h2>
        <p className="text-sm leading-relaxed text-gray-600">
          İşbu sözleşme, alıcının <strong>harbifirsat.com</strong> internet sitesi üzerinden elektronik ortamda siparişini verdiği ürünlerin satışı ve teslimi ile ilgili olarak 6502 sayılı Tüketicinin Korunması Hakkında Kanun ve Mesafeli Sözleşmeler Yönetmeliği hükümleri gereğince tarafların hak ve yükümlülüklerini düzenler.
        </p>
        <p className="text-sm text-gray-600">
          <strong>Satıcı Bilgileri:</strong> [HarbiFırsat / Nazlı KALIT] — Adres: [ihsaniye Mah. Camii Sk. No:54/A Nilüfer, Bursa/Türkiye] — E-posta: info@harbifirsat.com
        </p>
      </section>

      <section id="iptal-iade" className="space-y-2 border-t pt-6">
        <h2 className="text-xl font-bold">2. Teslimat, İptal ve İade Koşulları</h2>
        <p className="text-sm leading-relaxed text-gray-600">
          Alıcı, sözleşme konusu ürünün kendisine veya gösterdiği adresteki kişi/kuruluşa tesliminden itibaren 14 (on dört) gün içinde herhangi bir gerekçe göstermeksizin ve cezai şart ödemeksizin cayma hakkına sahiptir. İade edilecek ürünlerin kutusu, ambalajı ve varsa standart aksesuarları eksiksiz ve hasarsız olarak teslim edilmelidir.
        </p>
      </section>

      <section id="kvkk" className="space-y-2 border-t pt-6">
        <h2 className="text-xl font-bold">3. Gizlilik ve KVKK Aydınlatma Metni</h2>
        <p className="text-sm leading-relaxed text-gray-600">
          6698 sayılı Kişisel Verilerin Korunması Kanunu uyarınca, sipariş ve teslimat süreçlerinin yürütülmesi amacıyla paylaşılan ad, soyad, adres, telefon ve e-posta bilgileriniz yalnızca siparişin tamamlanması ve yasal yükümlülüklerin yerine getirilmesi amacıyla işlenmekte olup üçüncü taraflarla izinsiz paylaşılmaz. Kredi kartı bilgileriniz sistemimizde kesinlikle saklanmaz; ödemeler 256-bit SSL korumalı PayTR altyapısı üzerinden gerçekleşir.
        </p>
      </section>
    </div>
  );
}
