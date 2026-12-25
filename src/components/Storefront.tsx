'use client';
import { useState, useMemo } from 'react';
import { ExternalLink, ShoppingBag, Search, X, Trash2, ShieldCheck, Truck, Zap, Tag } from 'lucide-react';

export default function Storefront({ initialProducts }: { initialProducts: any[] }) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tümü');
  const [cart, setCart] = useState<any[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [checkoutForm, setCheckoutForm] = useState({ name: '', email: '', phone: '', address: '' });
  const [orderStatus, setOrderStatus] = useState('');

  const categories = useMemo(() => {
    const cats = Array.from(new Set(initialProducts.map((p) => p.category || 'Genel')));
    return ['Tümü', ...cats];
  }, [initialProducts]);

  const filteredProducts = useMemo(() => {
    return initialProducts.filter((p) => {
      const matchCat = selectedCategory === 'Tümü' || (p.category || 'Genel') === selectedCategory;
      const matchSearch = p.title.toLowerCase().includes(search.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [initialProducts, selectedCategory, search]);

  const addToCart = (product: any) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) => item.id === product.id ? { ...item, qty: item.qty + 1 } : item);
      }
      return [...prev, { ...product, qty: 1 }];
    });
    setIsCartOpen(true);
  };

  const removeFromCart = (id: string) => setCart((prev) => prev.filter((item) => item.id !== id));
  const totalAmount = cart.reduce((sum, item) => sum + Number(item.price) * item.qty, 0);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setOrderStatus('Sipariş kaydediliyor...');
    const res = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_name: checkoutForm.name,
        customer_email: checkoutForm.email,
        customer_phone: checkoutForm.phone,
        shipping_address: checkoutForm.address,
        items: cart,
        total_amount: totalAmount,
      }),
    });
    const data = await res.json();
    if (data.success) {
      setOrderStatus(`✅ ${data.message} (Sipariş No: ${data.merchant_oid})`);
      setCart([]);
    } else {
      setOrderStatus(`❌ Hata: ${data.error}`);
    }
  };
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      <div className="bg-slate-900 text-white text-xs py-2 px-4 text-center font-medium">
        🔥 Günün En Sıcak İndirimleri ve Stoklu Fırsat Ürünleri Tek Adreste!
      </div>

      <header className="bg-white border-b border-slate-200 sticky top-0 z-20 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <a href="/" className="flex items-center gap-3">
            <img src="/logo.png" alt="HarbiFırsat" style={{ height: '46px', width: 'auto' }} className="object-contain" />
            <span className="text-xl font-black tracking-tight text-slate-900 hidden sm:inline">
              harbi<span className="text-red-600">fırsat</span>
            </span>
          </a>

          <div className="flex-1 max-w-xl relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Binlerce fırsat ve stoklu ürün arasında ara..."
              className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm bg-slate-100/70 focus:bg-white focus:outline-none" />
          </div>

          <button onClick={() => setIsCartOpen(true)}
            className="flex items-center gap-2.5 bg-red-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-red-700 shadow-sm">
            <ShoppingBag className="w-4 h-4" />
            <span>Sepetim</span>
            <span className="bg-white text-red-600 text-xs font-extrabold px-2 py-0.5 rounded-full">
              {cart.reduce((s, i) => s + i.qty, 0)}
            </span>
          </button>
        </div>

        <div className="max-w-7xl mx-auto px-4 py-2.5 flex gap-2 overflow-x-auto border-t border-slate-100 bg-white">
          {categories.map((cat) => (
            <button key={cat} onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                selectedCategory === cat ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-red-50'
              }`}>
              {cat}
            </button>
          ))}
        </div>
      </header>

      <section className="bg-gradient-to-br from-red-600 via-red-500 to-rose-500 text-white py-12 px-4">
        <div className="max-w-5xl mx-auto text-center space-y-4">
          <span className="inline-flex items-center gap-1.5 bg-white/20 text-white text-xs font-bold px-3.5 py-1 rounded-full">
            <Zap className="w-3.5 h-3.5" /> ANLIK FİYAT DÜŞÜŞLERİ & STOKLU FIRSATLAR
          </span>
          <h1 className="text-3xl md:text-5xl font-black tracking-tight">Gerçek İndirimleri Yakala, Fırsatı Kaçırma!</h1>
          <p className="text-red-50 text-sm md:text-lg max-w-2xl mx-auto font-medium">
            Mağazamıza özel stoklu ürünleri güvenli ödeme ile hemen sipariş verin veya büyük pazaryerlerindeki kampanyalara tek tıkla ulaşın.
          </p>
        </div>
      </section>

      <div className="bg-white border-b border-slate-200 py-4 px-4">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-4 text-center text-xs font-bold text-slate-700">
          <div className="flex items-center justify-center gap-2"><ShieldCheck className="w-5 h-5 text-emerald-600" /> 256-Bit SSL Güvenli Ödeme</div>
          <div className="flex items-center justify-center gap-2"><Tag className="w-5 h-5 text-red-600" /> Editör Onaylı Gerçek İndirimler</div>
          <div className="flex items-center justify-center gap-2"><Truck className="w-5 h-5 text-blue-600" /> Hızlı Kargo & Kolay İade</div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 py-10 flex-1 w-full">
        {filteredProducts.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-slate-200 shadow-sm max-w-lg mx-auto px-6 space-y-3">
            <p className="text-xl font-bold text-slate-800">Çok Yakında Sıcak Fırsatlarla Buradayız!</p>
            <p className="text-sm text-slate-500">Şu an yeni kampanyalarımız ve stoklu fırsat ürünlerimiz hazırlanıyor.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {filteredProducts.map((item) => {
              const discount = item.original_price && item.original_price > item.price
                ? Math.round(((item.original_price - item.price) / item.original_price) * 100) : 0;
              return (
                <div key={item.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-xl transition overflow-hidden flex flex-col justify-between">
                  <div>
                    <div className="relative h-56 bg-white p-5 flex items-center justify-center border-b border-slate-100">
                      {discount > 0 && <span className="absolute top-3 left-3 bg-red-600 text-white text-xs font-extrabold px-2.5 py-1 rounded-lg">%{discount} İNDİRİM</span>}
                      <span className={`absolute top-3 right-3 text-[11px] font-bold px-2.5 py-1 rounded-lg ${item.product_type === 'AFFILIATE' ? 'bg-blue-50 text-blue-700' : 'bg-emerald-50 text-emerald-700'}`}>
                        {item.product_type === 'AFFILIATE' ? 'Pazaryeri Fırsatı' : 'HarbiFırsat Stok'}
                      </span>
                      <a href={`/urun/${item.id}`}><img src={item.image_url || '/logo.png'} alt={item.title} style={{ maxHeight: "165px", width: "auto", maxWidth: "100%", objectFit: "contain" }} /></a>
                    </div>
                    <div className="p-4 space-y-1.5">
                      <span className="text-[11px] font-bold text-red-600 uppercase">{item.category}</span>
                      <a href={`/urun/${item.id}`}><h2 className="font-bold text-slate-800 hover:text-red-600 line-clamp-2 text-sm">{item.title}</h2></a>
                    </div>
                  </div>
                  <div className="p-4 pt-0 space-y-3">
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-black text-slate-900">{Number(item.price).toLocaleString('tr-TR')} ₺</span>
                      {item.original_price && <span className="text-xs text-slate-400 line-through">{Number(item.original_price).toLocaleString('tr-TR')} ₺</span>}
                    </div>
                    {item.product_type === 'AFFILIATE' ? (
                      <a href={item.affiliate_url} target="_blank" rel="noopener noreferrer" className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-2.5 rounded-xl text-sm font-bold hover:bg-blue-700">
                        Fırsata Git <ExternalLink className="w-4 h-4" />
                      </a>
                    ) : (
                      <button onClick={() => addToCart(item)} className="w-full flex items-center justify-center gap-2 bg-red-600 text-white py-2.5 rounded-xl text-sm font-bold hover:bg-red-700">
                        <ShoppingBag className="w-4 h-4" /> Sepete Ekle
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
      {isCartOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col justify-between p-6 overflow-y-auto">
            <div>
              <div className="flex justify-between items-center border-b pb-4">
                <h2 className="text-xl font-bold">Alışveriş Sepetim</h2>
                <button onClick={() => setIsCartOpen(false)}><X className="w-6 h-6" /></button>
              </div>
              {orderStatus && <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-sm font-medium">{orderStatus}</div>}
              {cart.length === 0 ? (
                <p className="text-slate-500 text-center py-10">Sepetinizde henüz ürün bulunmuyor.</p>
              ) : (
                <div className="divide-y my-4">
                  {cart.map((item) => (
                    <div key={item.id} className="py-3 flex justify-between items-center gap-3">
                      <div>
                        <p className="font-semibold text-sm">{item.title}</p>
                        <p className="text-xs text-slate-500">{item.qty} adet × {Number(item.price).toLocaleString('tr-TR')} ₺</p>
                      </div>
                      <button onClick={() => removeFromCart(item.id)} className="text-red-500"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  ))}
                </div>
              )}
              {cart.length > 0 && (
                <form onSubmit={handleCheckout} className="space-y-3 border-t pt-4">
                  <div className="flex justify-between font-bold text-lg">
                    <span>Toplam:</span>
                    <span className="text-red-600">{totalAmount.toLocaleString('tr-TR')} ₺</span>
                  </div>
                  <input required placeholder="Adınız Soyadınız" value={checkoutForm.name} onChange={(e) => setCheckoutForm({ ...checkoutForm, name: e.target.value })} className="w-full p-2.5 border rounded-xl text-sm" />
                  <input required type="email" placeholder="E-posta" value={checkoutForm.email} onChange={(e) => setCheckoutForm({ ...checkoutForm, email: e.target.value })} className="w-full p-2.5 border rounded-xl text-sm" />
                  <input required placeholder="Telefon" value={checkoutForm.phone} onChange={(e) => setCheckoutForm({ ...checkoutForm, phone: e.target.value })} className="w-full p-2.5 border rounded-xl text-sm" />
                  <textarea required placeholder="Teslimat Adresi" value={checkoutForm.address} onChange={(e) => setCheckoutForm({ ...checkoutForm, address: e.target.value })} className="w-full p-2.5 border rounded-xl text-sm" rows={3} />
                  <button type="submit" className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700">Siparişi Tamamla</button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      <footer className="bg-white border-t border-slate-200 mt-16 py-8 px-4 text-center text-sm text-slate-500 space-y-3">
        <div className="flex flex-wrap justify-center gap-6 font-medium text-slate-600">
          <a href="/hakkimizda" className="hover:text-red-600">Hakkımızda &amp; Nasıl Çalışır?</a><a href="/sozlesmeler#mesafeli-satis" className="hover:text-red-600">Mesafeli Satış Sözleşmesi</a>
          <a href="/sozlesmeler#iptal-iade" className="hover:text-red-600">İptal ve İade Koşulları</a>
          <a href="/sozlesmeler#kvkk" className="hover:text-red-600">Gizlilik ve KVKK</a>
          <a href="/iletisim" className="hover:text-red-600">İletişim &amp; Künye</a>
        </div>
        <p className="text-xs text-slate-400">HarbiFırsat.com, kendi stoklu ürünlerinin yanı sıra önde gelen pazaryerlerindeki kampanyaları listeleyen hibrit fırsat platformudur.</p>
        <p>© 2026 harbifirsat.com — Tüm Hakları Saklıdır.</p>
      </footer>
    </div>
  );
}
