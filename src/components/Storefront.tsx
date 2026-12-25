'use client';

import React, { useMemo, useState } from 'react';
import {
  ExternalLink,
  Search,
  X,
  SlidersHorizontal,
  ArrowRight,
  Send,
  ShieldCheck,
  Star,
  Flame,
  Zap,
  Sparkles,
  Award,
} from 'lucide-react';
import { STORE_CATEGORIES } from '@/lib/categorize';

export default function Storefront({ initialProducts }: { initialProducts: any[] }) {
  const [selectedCat, setSelectedCat] = useState<string>('ALL');
  const [quickFilter, setQuickFilter] = useState<'ALL' | 'FLASH' | 'TOP_RATED'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'NEWEST' | 'DISCOUNT' | 'RATING' | 'PRICE_ASC' | 'PRICE_DESC'>('NEWEST');

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: initialProducts.length };
    for (const p of initialProducts) {
      const cat = p.category || 'Ev & Mutfak';
      counts[cat] = (counts[cat] || 0) + 1;
    }
    return counts;
  }, [initialProducts]);

  const flashDeals = useMemo(() => {
    return [...initialProducts]
      .filter((p) => Number(p.original_price) > Number(p.price))
      .sort((a, b) => {
        const dA = (Number(a.original_price) - Number(a.price)) / Number(a.original_price);
        const dB = (Number(b.original_price) - Number(b.price)) / Number(b.original_price);
        return dB - dA;
      })
      .slice(0, 6);
  }, [initialProducts]);

  const filteredProducts = useMemo(() => {
    let list = [...initialProducts];
    if (selectedCat !== 'ALL') list = list.filter((p) => (p.category || 'Ev & Mutfak') === selectedCat);
    if (quickFilter === 'FLASH') {
      list = list.filter((p) => Number(p.original_price) > Number(p.price));
    } else if (quickFilter === 'TOP_RATED') {
      list = list.filter((p) => Number(p.rating || 4.8) >= 4.5);
    }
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
      if (sortBy === 'RATING') return Number(b.rating || 4.8) - Number(a.rating || 4.8);
      if (sortBy === 'DISCOUNT') {
        const dA = a.original_price > a.price ? (a.original_price - a.price) / a.original_price : 0;
        const dB = b.original_price > b.price ? (b.original_price - b.price) / b.original_price : 0;
        return dB - dA;
      }
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    });
    return list;
  }, [initialProducts, selectedCat, quickFilter, searchQuery, sortBy]);

  const renderTrendyolCard = (item: any, isFlash = false) => {
    const hasDiscount = item.original_price && Number(item.original_price) > Number(item.price);
    const discountPct = hasDiscount
      ? Math.round(((Number(item.original_price) - Number(item.price)) / Number(item.original_price)) * 100)
      : 0;
    const rating = Number(item.rating || 4.8);
    const reviewCount = Number(item.review_count || 0);

    return (
      <div
        key={`${isFlash ? 'flash-' : ''}${item.id}`}
        className="bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col justify-between overflow-hidden group"
      >
        <div>
          <a href={`/urun/${item.id}`} className="block relative">
            <div style={{ height: '195px', overflow: 'hidden' }} className="relative w-full bg-white p-3.5 flex items-center justify-center border-b border-slate-100">
              {discountPct > 0 && (
                <span className="absolute top-2.5 left-2.5 z-10 bg-gradient-to-r from-red-600 to-orange-500 text-white text-[11px] font-black px-2.5 py-1 rounded-lg shadow-xs">
                  %{discountPct} İNDİRİM
                </span>
              )}
              {isFlash ? (
                <span className="absolute bottom-2 left-2.5 z-10 bg-amber-400 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-md flex items-center gap-1">
                  <Zap className="w-3 h-3 fill-slate-950" /> FLAŞ FIRSAT
                </span>
              ) : (
                <span className="absolute bottom-2 left-2.5 z-10 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-md">
                  ✔ Doğrulanmış Fiyat
                </span>
              )}
              <img
                src={item.image_url || '/logo.png'}
                alt={item.title}
                style={{ maxHeight: '165px', width: 'auto', maxWidth: '100%', objectFit: 'contain' }}
                className="group-hover:scale-105 transition-transform duration-300"
              />
            </div>
          </a>

          <div className="p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
              <span className="truncate">{item.category || 'Günün Fırsatı'}</span>
              <div className="flex items-center gap-1 text-amber-500 shrink-0">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                <span className="text-slate-700 font-extrabold">{rating.toFixed(1)}</span>
                {reviewCount > 0 && <span className="text-slate-400">({reviewCount})</span>}
              </div>
            </div>

            <a href={`/urun/${item.id}`} className="block">
              <h3 className="font-bold text-xs sm:text-sm text-slate-900 line-clamp-2 min-h-[38px] group-hover:text-red-600 transition-colors leading-snug">
                {item.title}
              </h3>
            </a>

            <div className="pt-1 flex items-baseline gap-2">
              <span className="text-lg sm:text-xl font-black text-red-600">
                {Number(item.price).toLocaleString('tr-TR')} TL
              </span>
              {hasDiscount && (
                <span className="text-xs text-slate-400 line-through font-medium">
                  {Number(item.original_price).toLocaleString('tr-TR')} TL
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="px-3.5 pb-3.5 pt-1 flex gap-2">
          <a
            href={`/urun/${item.id}`}
            className="flex-1 text-center bg-slate-100 hover:bg-slate-200 text-slate-800 py-2 rounded-xl text-xs font-bold transition-colors"
          >
            Detay &amp; Yorum
          </a>
          <a
            href={item.affiliate_url || `/urun/${item.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 flex items-center justify-center gap-1 bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 text-white py-2 rounded-xl text-xs font-black shadow-xs transition-all"
          >
            Fırsata Git <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    );
  };
  return (
    <div className="min-h-screen bg-[#F6F6F6] text-slate-900 flex flex-col font-sans">
      <div className="bg-gradient-to-r from-red-700 via-red-600 to-orange-600 text-white text-xs py-2 px-4 text-center font-bold flex flex-wrap items-center justify-center gap-2">
        <span>✨ Gerçek İndirimin Adresi • Seçilmiş Resmi Mağaza Kampanyaları</span>
        <a
          href="https://t.me"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 bg-white text-red-600 hover:bg-slate-100 font-black px-2.5 py-0.5 rounded-full text-[11px] transition-colors"
        >
          <Send className="w-3 h-3" /> Telegram&apos;da Takip Et
        </a>
      </div>

      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <a href="/" onClick={() => { setSelectedCat('ALL'); setQuickFilter('ALL'); }} className="flex items-center gap-2.5">
            <img src="/logo.png" alt="HarbiFırsat" style={{ height: '42px', width: 'auto' }} />
            <div>
              <span className="font-black text-2xl tracking-tight text-slate-900">harbi<span className="text-red-600">fırsat</span></span>
              <p className="text-[10px] text-slate-500 font-bold -mt-1">Gerçek İndirimin Adresi</p>
            </div>
          </a>

          <div className="flex-1 max-w-xl min-w-[230px]">
            <div className="relative">
              <Search className="w-4 h-4 text-red-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Aradığınız ürün, kategori veya markayı yazın..."
                className="w-full pl-10 pr-8 py-2.5 bg-slate-100 border-2 border-transparent focus:border-red-600 focus:bg-white rounded-xl text-xs sm:text-sm font-medium outline-none transition-all"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <a
            href="https://t.me"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-colors"
          >
            <Send className="w-3.5 h-3.5 text-sky-400" /> Anlık Fırsat Bildirimi
          </a>
        </div>

        <div className="border-t border-slate-100 bg-white">
          <div className="max-w-7xl mx-auto px-4 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
            {STORE_CATEGORIES.map((cat) => {
              const count = categoryCounts[cat.id] || 0;
              if (cat.id !== 'ALL' && count === 0) return null;
              const active = selectedCat === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCat(cat.id)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    active ? 'text-red-600 border-b-2 border-red-600 bg-red-50/60' : 'text-slate-700 hover:text-red-600'
                  }`}
                >
                  <span>{cat.label}</span>
                  <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-full">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-5 space-y-7">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            onClick={() => { setSelectedCat('ALL'); setQuickFilter('ALL'); setSortBy('NEWEST'); }}
            className="bg-white hover:border-red-500 border border-slate-200 rounded-2xl p-3 flex items-center gap-3 shadow-2xs transition-all text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-black text-slate-900">Günün Yenileri</p>
              <p className="text-[10px] text-slate-500 font-semibold">Az önce eklenenler</p>
            </div>
          </button>

          <button
            onClick={() => { setQuickFilter('FLASH'); setSortBy('DISCOUNT'); }}
            className="bg-white hover:border-orange-500 border border-slate-200 rounded-2xl p-3 flex items-center gap-3 shadow-2xs transition-all text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-black text-slate-900">Flaş İndirimler</p>
              <p className="text-[10px] text-slate-500 font-semibold">En yüksek oranlar</p>
            </div>
          </button>

          <button
            onClick={() => { setQuickFilter('TOP_RATED'); setSortBy('RATING'); }}
            className="bg-white hover:border-amber-500 border border-slate-200 rounded-2xl p-3 flex items-center gap-3 shadow-2xs transition-all text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-black text-slate-900">Yüksek Puanlılar</p>
              <p className="text-[10px] text-slate-500 font-semibold">4.5+ Yıldızlı ürünler</p>
            </div>
          </button>

          <a
            href="https://t.me"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-gradient-to-r from-red-600 to-orange-500 text-white rounded-2xl p-3 flex items-center gap-3 shadow-xs hover:opacity-95 transition-all"
          >
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-black">Canlı Fırsat Kanalı</p>
              <p className="text-[10px] text-red-100 font-semibold">Anında bildirim al →</p>
            </div>
          </a>
        </div>
        {selectedCat === 'ALL' && !searchQuery && flashDeals.length > 0 && (
          <section className="bg-gradient-to-r from-red-600 via-red-500 to-orange-500 rounded-3xl p-5 sm:p-6 shadow-md space-y-4">
            <div className="flex items-center justify-between text-white">
              <div className="flex items-center gap-2.5">
                <Zap className="w-6 h-6 fill-amber-300 text-amber-300" />
                <h2 className="text-lg sm:text-xl font-black tracking-tight">Flaş Fırsat Ürünleri</h2>
                <span className="bg-white/20 text-white text-[11px] font-extrabold px-2.5 py-0.5 rounded-full">
                  Sınırlı Süreli İndirimler
                </span>
              </div>
              <button
                onClick={() => setSortBy('DISCOUNT')}
                className="text-xs font-black bg-white text-red-600 px-3 py-1.5 rounded-full hover:bg-slate-100 flex items-center gap-1"
              >
                Tümünü Gör <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
              {flashDeals.map((item) => renderTrendyolCard(item, true))}
            </div>
          </section>
        )}

        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-red-600" />
              <h2 className="text-base sm:text-lg font-black text-slate-900">
                {selectedCat === 'ALL' ? 'Popüler & Öne Çıkan Fırsatlar' : selectedCat}
              </h2>
              <span className="bg-red-50 text-red-600 text-xs font-extrabold px-2.5 py-0.5 rounded-full">
                {filteredProducts.length} Ürün
              </span>
            </div>

            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="text-xs font-bold bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 outline-none"
              >
                <option value="NEWEST">Önerilen / En Yeniler</option>
                <option value="DISCOUNT">En Yüksek İndirim (%)</option>
                <option value="RATING">En Yüksek Yıldız Puanı</option>
                <option value="PRICE_ASC">Fiyat: Düşükten Yükseğe</option>
                <option value="PRICE_DESC">Fiyat: Yüksekten Düşüğe</option>
              </select>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
              <p className="text-slate-500 font-medium text-sm">Bu kriterde şu an aktif fırsat bulunamadı.</p>
              <button
                onClick={() => { setSelectedCat('ALL'); setQuickFilter('ALL'); setSearchQuery(''); }}
                className="bg-red-600 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-red-700"
              >
                Tüm Fırsatları Göster
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredProducts.map((item) => renderTrendyolCard(item, false))}
            </div>
          )}
        </section>
      </main>

      <footer className="bg-white border-t border-slate-200 mt-12 py-8 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="HarbiFırsat" style={{ height: '28px', width: 'auto' }} />
            <span>© {new Date().getFullYear()} HarbiFırsat.com — Gerçek İndirimin Adresi.</span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-700 font-bold">
            <ShieldCheck className="w-4 h-4" /> Resmi Mağaza &amp; Güvenli Yönlendirme Platformu
          </div>
          <div className="flex flex-wrap gap-4 font-semibold">
            <a href="/hakkimizda" className="hover:text-red-600">Hakkımızda</a>
            <a href="/sozlesmeler" className="hover:text-red-600">Kullanım Koşulları</a>
            <a href="/sozlesmeler#kvkk" className="hover:text-red-600">Gizlilik ve KVKK</a>
            <a href="/iletisim" className="hover:text-red-600">İletişim &amp; Künye</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
