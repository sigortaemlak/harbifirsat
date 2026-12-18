'use client';
import { useState, useMemo } from 'react';
import { Flame, ExternalLink, ShoppingBag, Search, X, Trash2, ShieldCheck } from 'lucide-react';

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
    <div className="min-h-screen bg-gray-50 text-gray-900 flex flex-col">
      <header className="bg-white border-b sticky top-0 z-20 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
                    <a href="/" className="flex items-center gap-2">
            <img src="/logo.png" alt="HarbiFırsat Logo" className="h-10 w-auto object-contain" />
          </a>
                    <a href="/" className="flex items-center gap-2">
            <img src="/logo.png" alt="HarbiFırsat Logo" style={{ height: '48px', width: 'auto' }} className="object-contain" />
          </a>
          <div className="flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Fırsat veya ürün ara..." className="w-full pl-9 pr-4 py-2 border rounded-full text-sm bg-gray-50 focus:bg-white" />
          </div>
          <div className="flex items-center gap-4">
            <a href="/admin" className="text-sm font-medium text-gray-600 hover:text-orange-600">Yönetim</a>
            <button onClick={() => setIsCartOpen(true)} className="flex items-center gap-2 bg-orange-600 text-white px-4 py-2 rounded-full text-sm font-bold hover:bg-orange-700">
              <ShoppingBag className="w-4 h-4" />
              <span>Sepetim ({cart.reduce((s, i) => s + i.qty, 0)})</span>
            </button>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 py-2 flex gap-2 overflow-x-auto border-t bg-gray-50/70">
          {categories.map((cat) => (
            <button key={cat} onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${selectedCategory === cat ? 'bg-orange-600 text-white' : 'bg-white border text-gray-700'}`}>
              {cat}
            </button>
          ))}
        </div>
      </header>

      <section className="bg-gradient-to-r from-orange-600 to-amber-500 text-white py-8 px-4 text-center">
        <h1 className="text-2xl md:text-4xl font-extrabold">Türkiye'nin En Sıcak İndirim ve Fırsat Vitrini</h1>
        <p className="text-orange-100 text-sm md:text-base mt-1">Stoklu mağaza ürünlerini güvenle satın alın veya dev pazaryerlerindeki kampanyaları yakalayın.</p>
      </section>

      <main className="max-w-7xl mx-auto px-4 py-8 flex-1 w-full">
        {filteredProducts.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border space-y-4">
            <p className="text-lg text-gray-500">Henüz vitrinde ürün bulunmuyor.</p>
            <a href="/admin" className="inline-block bg-orange-600 text-white px-6 py-3 rounded-lg font-bold">İlk Fırsatı veya XML Ürününü Ekle</a>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {filteredProducts.map((item) => {
              const discount = item.original_price && item.original_price > item.price
                ? Math.round(((item.original_price - item.price) / item.original_price) * 100) : 0;
              return (
                <div key={item.id} className="bg-white rounded-xl border shadow-sm overflow-hidden flex flex-col justify-between">
                  <div>
                    <div className="relative h-52 bg-white p-4 flex items-center justify-center border-b">
                      {discount > 0 && <span className="absolute top-3 left-3 bg-red-600 text-white text-xs font-bold px-2.5 py-1 rounded-full">%{discount} İNDİRİM</span>}
                      <span className={`absolute top-3 right-3 text-xs font-semibold px-2.5 py-1 rounded-full ${item.product_type === 'AFFILIATE' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'}`}>
                        {item.product_type === 'AFFILIATE' ? 'Pazaryeri Fırsatı' : 'HarbiFırsat Stok'}
                      </span>
                      <img src={item.image_url || 'https://placehold.co'} alt={item.title} className="max-h-full object-contain" />
                    </div>
                    <div className="p-4 space-y-1.5">
                      <span className="text-xs font-semibold text-orange-600 uppercase">{item.category}</span>
                      <h2 className="font-bold text-gray-800 line-clamp-2">{item.title}</h2>
                    </div>
                  </div>
                  <div className="p-4 pt-0 space-y-3">
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-extrabold text-gray-900">{Number(item.price).toLocaleString('tr-TR')} ₺</span>
                      {item.original_price && <span className="text-sm text-gray-400 line-through">{Number(item.original_price).toLocaleString('tr-TR')} ₺</span>}
                    </div>
                    {item.product_type === 'AFFILIATE' ? (
                      <a href={item.affiliate_url} target="_blank" rel="noopener noreferrer" className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-2.5 rounded-lg font-bold hover:bg-blue-700">
                        Fırsata Git <ExternalLink className="w-4 h-4" />
                      </a>
                    ) : (
                      <button onClick={() => addToCart(item)} className="w-full flex items-center justify-center gap-2 bg-orange-600 text-white py-2.5 rounded-lg font-bold hover:bg-orange-700">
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
                <h2 className="text-xl font-bold">Sepetim</h2>
                <button onClick={() => setIsCartOpen(false)}><X className="w-6 h-6" /></button>
              </div>
              {orderStatus && <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded text-sm font-medium">{orderStatus}</div>}
              {cart.length === 0 ? (
                <p className="text-gray-500 text-center py-10">Sepetiniz şu an boş.</p>
              ) : (
                <div className="divide-y my-4">
                  {cart.map((item) => (
                    <div key={item.id} className="py-3 flex justify-between items-center gap-3">
                      <div>
                        <p className="font-semibold text-sm">{item.title}</p>
                        <p className="text-xs text-gray-500">{item.qty} adet × {Number(item.price).toLocaleString('tr-TR')} ₺</p>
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
                    <span className="text-orange-600">{totalAmount.toLocaleString('tr-TR')} ₺</span>
                  </div>
                  <input required placeholder="Adınız Soyadınız" value={checkoutForm.name} onChange={(e) => setCheckoutForm({ ...checkoutForm, name: e.target.value })} className="w-full p-2 border rounded text-sm" />
                  <input required type="email" placeholder="E-posta" value={checkoutForm.email} onChange={(e) => setCheckoutForm({ ...checkoutForm, email: e.target.value })} className="w-full p-2 border rounded text-sm" />
                  <input required placeholder="Telefon" value={checkoutForm.phone} onChange={(e) => setCheckoutForm({ ...checkoutForm, phone: e.target.value })} className="w-full p-2 border rounded text-sm" />
                  <textarea required placeholder="Teslimat Adresi" value={checkoutForm.address} onChange={(e) => setCheckoutForm({ ...checkoutForm, address: e.target.value })} className="w-full p-2 border rounded text-sm" rows={3} />
                  <button type="submit" className="w-full bg-emerald-600 text-white py-3 rounded-lg font-bold hover:bg-emerald-700">Siparişi Tamamla</button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      <footer className="bg-white border-t mt-16 py-8 px-4 text-center text-sm text-gray-500 space-y-3">
        <div className="flex flex-wrap justify-center gap-6 font-medium text-gray-600">
          <a href="/sozlesmeler#mesafeli-satis" className="hover:text-orange-600">Mesafeli Satış Sözleşmesi</a>
          <a href="/sozlesmeler#iptal-iade" className="hover:text-orange-600">İptal ve İade Koşulları</a>
          <a href="/sozlesmeler#kvkk" className="hover:text-orange-600">Gizlilik ve KVKK</a>
        </div>
        <div className="flex items-center justify-center gap-2 text-gray-700 font-medium">
          <ShieldCheck className="w-5 h-5 text-emerald-600" /> 256-Bit SSL Korumalı Güvenli Alışveriş
        </div>
        <p>© 2026 harbifirsat.com — Tüm Hakları Saklıdır.</p>
      </footer>
    </div>
  );
}
