'use client';

import React, { useMemo, useState } from 'react';
import {
  ShoppingBag,
  ExternalLink,
  Search,
  Tag,
  X,
  Trash2,
  CheckCircle2,
  ShieldCheck,
  SlidersHorizontal,
  ArrowRight,
} from 'lucide-react';
import { STORE_CATEGORIES } from '@/lib/categorize';

export default function Storefront({ initialProducts }: { initialProducts: any[] }) {
  const [selectedCat, setSelectedCat] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'NEWEST' | 'DISCOUNT' | 'PRICE_ASC' | 'PRICE_DESC'>('NEWEST');

  const [cart, setCart] = useState<any[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const addToCart = (product: any) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) return prev.map((i) => (i.id === product.id ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { ...product, qty: 1 }];
    });
    setIsCartOpen(true);
  };

  const removeFromCart = (id: string) => setCart((prev) => prev.filter((i) => i.id !== id));
  const cartTotal = cart.reduce((acc, item) => acc + Number(item.price) * item.qty, 0);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setIsSubmitting(true);
    setOrderStatus('⏳ Sipariş oluşturuluyor...');
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: customerName,
          customer_email: customerEmail,
          customer_phone: customerPhone,
          customer_address: customerAddress,
          items: cart,
          total_amount: cartTotal,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setOrderStatus(`✅ ${data.message} (Sipariş No: ${data.merchant_oid})`);
        setCart([]);
      } else setOrderStatus(`❌ Hata: ${data.error}`);
    } catch (err: any) {
      setOrderStatus(`❌ Bağlantı Hatası: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: initialProducts.length };
    for (const p of initialProducts) {
      const cat = p.category || 'Ev & Mutfak';
      counts[cat] = (counts[cat] || 0) + 1;
    }
    return counts;
  }, [initialProducts]);

  const filteredProducts = useMemo(() => {
    let list = [...initialProducts];
    if (selectedCat !== 'ALL') list = list.filter((p) => (p.category || 'Ev & Mutfak') === selectedCat);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((p) =>
        String(p.title || '').toLowerCase().includes(q) ||
        String(p.description || '').toLowerCase().includes(q) ||
        String(p.category || '').toLowerCase().includes(q)
      );
    }
    list.sort((a, b) => {
      if (sortBy === 'PRICE_ASC') return Number(a.price) - Number(b.price);
      if (sortBy === 'PRICE_DESC') return Number(b.price) - Number(a.price);
      if (sortBy === 'DISCOUNT') {
        const dA = a.original_price > a.price ? (a.original_price - a.price) / a.original_price : 0;
        const dB = b.original_price > b.price ? (b.original_price - b.price) / b.original_price : 0;
        return dB - dA;
      }
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    });
    return list;
  }, [initialProducts, selectedCat, searchQuery, sortBy]);

  const groupedSections = useMemo(() => {
    if (selectedCat !== 'ALL' || searchQuery.trim()) return [];
    return STORE_CATEGORIES.filter((c) => c.id !== 'ALL')
      .map((c) => ({ ...c, items: filteredProducts.filter((p) => (p.category || 'Ev & Mutfak') === c.id) }))
      .filter((sec) => sec.items.length > 0);
  }, [filteredProducts, selectedCat, searchQuery]);
  const renderProductCard = (item: any) => {
    const hasDiscount = item.original_price && Number(item.original_price) > Number(item.price);
    const discountPct = hasDiscount
      ? Math.round(((Number(item.original_price) - Number(item.price)) / Number(item.original_price)) * 100)
      : 0;

    return (
      <div key={item.id} className="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group">
        <div>
          <a href={`/urun/${item.id}`} className="block relative">
            <div style={{ height: '185px', overflow: 'hidden' }} className="relative w-full bg-white p-3 flex items-center justify-center border-b border-slate-100">
              {discountPct > 0 && (
                <span className="absolute top-2.5 left-2.5 z-10 bg-red-600 text-white text-[11px] font-black px-2.5 py-1 rounded-lg shadow-sm">
                  %{discountPct} İNDİRİM
                </span>
              )}
              <span className="absolute top-2.5 right-2.5 z-10 bg-slate-100/90 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-md">
                {item.category || 'Fırsat'}
              </span>
              <img
                src={item.image_url || '/logo.png'}
                alt={item.title}
                style={{ maxHeight: '160px', width: 'auto', maxWidth: '100%', objectFit: 'contain' }}
                className="group-hover:scale-105 transition-transform duration-300"
              />
            </div>
          </a>
          <div className="p-4 space-y-2">
            <a href={`/urun/${item.id}`} className="block">
              <h3 className="font-bold text-sm text-slate-900 line-clamp-2 min-h-[40px] group-hover:text-red-600 transition-colors">
                {item.title}
              </h3>
            </a>
            <div className="pt-1 flex items-baseline gap-2">
              <span className="text-xl font-black text-red-600">{Number(item.price).toLocaleString('tr-TR')} ₺</span>
              {hasDiscount && (
                <span className="text-xs text-slate-400 line-through font-medium">{Number(item.original_price).toLocaleString('tr-TR')} ₺</span>
              )}
            </div>
          </div>
        </div>
        <div className="px-4 pb-4 pt-1">
          {item.product_type === 'AFFILIATE' ? (
            <a href={item.affiliate_url} target="_blank" rel="noopener noreferrer" className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-2.5 rounded-xl text-sm font-bold hover:bg-blue-700 transition-colors shadow-sm">
              Fırsata Git <ExternalLink className="w-4 h-4" />
            </a>
          ) : (
            <button onClick={() => addToCart(item)} className="w-full flex items-center justify-center gap-2 bg-red-600 text-white py-2.5 rounded-xl text-sm font-bold hover:bg-red-700 transition-colors shadow-sm">
              <ShoppingBag className="w-4 h-4" /> Sepete Ekle
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      <div className="bg-slate-900 text-white text-xs py-2 px-4 text-center font-medium">
        🔥 Türkiye&apos;nin Gerçek İndirim &amp; Doğrulanmış Fırsat Vitrini • Günlük Güncel Kampanyalar
      </div>
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <a href="/" className="flex items-center gap-2.5">
            <img src="/logo.png" alt="HarbiFırsat" style={{ height: '42px', width: 'auto' }} />
            <div>
              <span className="font-black text-xl tracking-tight text-slate-900">harbi<span className="text-red-600">fırsat</span></span>
              <p className="text-[10px] text-slate-500 font-semibold -mt-1">Akıllı İndirim &amp; Fırsat Merkezi</p>
            </div>
          </a>
          <div className="flex-1 max-w-md min-w-[220px]">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Marka, ürün veya kategori ara (örn: ayakkabı, kulaklık)..."
                className="w-full pl-10 pr-8 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:border-red-500 outline-none transition-all"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
          <button onClick={() => setIsCartOpen(true)} className="relative flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-slate-800 transition-colors">
            <ShoppingBag className="w-4 h-4" /> Sepetim
            {cart.length > 0 && (
              <span className="bg-red-600 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">
                {cart.reduce((s, i) => s + i.qty, 0)}
              </span>
            )}
          </button>
        </div>
        <div className="max-w-7xl mx-auto px-4 pb-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {STORE_CATEGORIES.map((cat) => {
            const count = categoryCounts[cat.id] || 0;
            if (cat.id !== 'ALL' && count === 0) return null;
            const active = selectedCat === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCat(cat.id)}
                className={`shrink-0 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  active ? 'bg-red-600 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat.label}
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${active ? 'bg-red-700 text-white' : 'bg-white text-slate-600'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </header>
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-700">
            <Tag className="w-4 h-4 text-red-600" />
            <span>{selectedCat === 'ALL' ? 'Tüm Kategoriler' : selectedCat} ({filteredProducts.length} Fırsat)</span>
          </div>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-slate-400" />
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)} className="text-xs font-bold bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 outline-none">
              <option value="NEWEST">En Yeni Fırsatlar</option>
              <option value="DISCOUNT">En Yüksek İndirim (%)</option>
              <option value="PRICE_ASC">Fiyat: Düşükten Yükseğe</option>
              <option value="PRICE_DESC">Fiyat: Yüksekten Düşüğe</option>
            </select>
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
            <p className="text-slate-500 font-medium text-sm">Bu kriterde şu an aktif fırsat bulunamadı.</p>
            <button onClick={() => { setSelectedCat('ALL'); setSearchQuery(''); }} className="bg-red-600 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-red-700">
              Tüm Fırsatları Göster
            </button>
          </div>
        ) : groupedSections.length > 0 ? (
          <div className="space-y-10">
            {groupedSections.map((section) => (
              <section key={section.id} className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg sm:text-xl font-black text-slate-900">{section.label}</h2>
                    <span className="bg-red-50 text-red-600 text-xs font-bold px-2.5 py-0.5 rounded-full">{section.items.length} Ürün</span>
                  </div>
                  <button onClick={() => setSelectedCat(section.id)} className="text-xs font-bold text-red-600 hover:text-red-700 flex items-center gap-1">
                    Tümünü Gör <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                  {section.items.slice(0, 8).map(renderProductCard)}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {filteredProducts.map(renderProductCard)}
          </div>
        )}
      </main>

      {isCartOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col justify-between p-5 overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-black text-lg flex items-center gap-2"><ShoppingBag className="w-5 h-5 text-red-600" /> Alışveriş Sepetim</h3>
                <button onClick={() => setIsCartOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100"><X className="w-5 h-5" /></button>
              </div>
              {cart.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">Sepetinizde henüz mağaza ürünü bulunmuyor.</p>
              ) : (
                <div className="space-y-3">
                  {cart.map((c) => (
                    <div key={c.id} className="flex items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border">
                      <img src={c.image_url || '/logo.png'} alt={c.title} className="w-12 h-12 object-contain bg-white rounded-lg p-1" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold truncate">{c.title}</p>
                        <p className="text-xs text-red-600 font-black">{c.qty} x {Number(c.price).toLocaleString('tr-TR')} ₺</p>
                      </div>
                      <button onClick={() => removeFromCart(c.id)} className="text-red-500 p-1"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  ))}
                </div>
              )}
              {cart.length > 0 && (
                <form onSubmit={handleCheckout} className="space-y-3 pt-4 border-t">
                  <div className="flex justify-between font-black text-base">
                    <span>Toplam Tutar:</span>
                    <span className="text-red-600">{cartTotal.toLocaleString('tr-TR')} ₺</span>
                  </div>
                  <input required placeholder="Adınız Soyadınız" value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full p-2.5 border rounded-xl text-xs" />
                  <input required type="email" placeholder="E-Posta Adresiniz" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} className="w-full p-2.5 border rounded-xl text-xs" />
                  <input required placeholder="Telefon Numaranız" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} className="w-full p-2.5 border rounded-xl text-xs" />
                  <textarea required rows={2} placeholder="Teslimat Adresiniz" value={customerAddress} onChange={(e) => setCustomerAddress(e.target.value)} className="w-full p-2.5 border rounded-xl text-xs" />
                  {orderStatus && <p className="text-xs font-bold text-slate-700">{orderStatus}</p>}
                  <button disabled={isSubmitting} type="submit" className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold text-sm hover:bg-emerald-700 flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4" /> Güvenli Ödemeye Geç (PayTR)
                  </button>
                </form>
              )}
            </div>
            <div className="pt-4 border-t text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> 256-Bit SSL Korumalı Alışveriş
            </div>
          </div>
        </div>
      )}

      <footer className="bg-white border-t border-slate-200 mt-12 py-8 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="HarbiFırsat" style={{ height: '28px', width: 'auto' }} />
            <span>© {new Date().getFullYear()} HarbiFırsat.com — Tüm Hakları Saklıdır.</span>
          </div>
          <div className="flex flex-wrap gap-4 font-semibold">
            <a href="/hakkimizda" className="hover:text-red-600">Hakkımızda</a>
            <a href="/sozlesmeler" className="hover:text-red-600">Mesafeli Satış &amp; İade</a>
            <a href="/sozlesmeler#kvkk" className="hover:text-red-600">Gizlilik ve KVKK</a>
            <a href="/iletisim" className="hover:text-red-600">İletişim &amp; Künye</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
