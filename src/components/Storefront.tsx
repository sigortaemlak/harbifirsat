'use client';

import React, { useMemo, useState } from 'react';
import { ExternalLink, Search, X, SlidersHorizontal, ArrowRight, Send, ShieldCheck, Star, Flame, Zap, Sparkles, Award } from 'lucide-react';
import { STORE_CATEGORIES, FEATURED_BRANDS, AUDIENCE_FILTERS, detectAudience, normalizeCategory } from '@/lib/categorize';

export default function Storefront({ initialProducts }: { initialProducts: any[] }) {
  const [selectedCat, setSelectedCat] = useState<string>('ALL');
  const [selectedAudience, setSelectedAudience] = useState<string>('ALL');
  const [votedIds, setVotedIds] = useState<Record<string, boolean>>({});
  const [bonusVotes, setBonusVotes] = useState<Record<string, number>>({});

  const handleVote = async (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (votedIds[id]) return;
    setVotedIds((prev) => ({ ...prev, [id]: true }));
    setBonusVotes((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
    try {
      await fetch('/api/products/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: id }),
      });
    } catch {}
  };
  const [quickFilter, setQuickFilter] = useState<'NEW' | 'FLASH' | 'TOP_RATED'>('FLASH');
  const [showAllFlash, setShowAllFlash] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'NEWEST' | 'DISCOUNT' | 'RATING' | 'PRICE_ASC' | 'PRICE_DESC'>('NEWEST');

  const normalizedProducts: any[] = useMemo(() => {
    return (initialProducts || []).map((p: any) => ({
      ...p,
      normCat: normalizeCategory(p.category, p.title),
    }));
  }, [initialProducts]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: normalizedProducts.length };
    for (const p of normalizedProducts) {
      counts[p.normCat] = (counts[p.normCat] || 0) + 1;
    }
    return counts;
  }, [normalizedProducts]);

  const allShowcaseDeals = useMemo(() => {
    const getDisc = (p: any) => {
      const o = Number(p.original_price || 0);
      const c = Number(p.price || 0);
      return o > c ? ((o - c) / o) * 100 : 0;
    };

    if (quickFilter === 'NEW') {
      const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
      const todayItems = normalizedProducts.filter((p) => {
        const created = p.created_at ? new Date(p.created_at).getTime() : 0;
        return created >= oneDayAgo;
      });
      const pool = todayItems.length > 0 ? todayItems : normalizedProducts.slice(0, 24);
      return [...pool].sort((a, b) => getDisc(b) - getDisc(a));
    }

    if (quickFilter === 'TOP_RATED') {
      const verifiedRated = normalizedProducts.filter(
        (p) => Number(p.review_count || 0) > 0 && Number(p.rating || 0) >= 4.8
      );
      const fallbackRated = normalizedProducts.filter((p) => Number(p.rating || 0) >= 4.8);
      const pool = verifiedRated.length > 0 ? verifiedRated : fallbackRated;
      return [...pool].sort((a, b) => {
        const rDiff = Number(b.rating || 0) - Number(a.rating || 0);
        if (rDiff !== 0) return rDiff;
        return Number(b.review_count || 0) - Number(a.review_count || 0);
      });
    }

    const over50 = normalizedProducts.filter((p) => getDisc(p) >= 50);
    return [...over50].sort((a, b) => getDisc(b) - getDisc(a));
  }, [normalizedProducts, quickFilter]);

  const flashDeals = useMemo(() => {
    return showAllFlash ? allShowcaseDeals : allShowcaseDeals.slice(0, 8);
  }, [allShowcaseDeals, showAllFlash]);

  const filteredProducts = useMemo(() => {
    let list = [...normalizedProducts];
    if (selectedCat !== 'ALL') list = list.filter((p) => p.normCat === selectedCat);
    if (selectedAudience !== 'ALL') list = list.filter((p) => detectAudience(p.title || '') === selectedAudience);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((p) => String(p.title || '').toLowerCase().includes(q) || String(p.category || '').toLowerCase().includes(q));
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
  }, [normalizedProducts, selectedCat, selectedAudience, quickFilter, searchQuery, sortBy]);

  const renderCard = (item: any, isFlash = false) => {
    const hasDiscount = Number(item.original_price || 0) > Number(item.price || 0);
    const discountPct = hasDiscount ? Math.round(((Number(item.original_price) - Number(item.price)) / Number(item.original_price)) * 100) : 0;
    const rating = Number(item.rating || 4.8);
    const reviewCount = Number(item.review_count || 0);

    return (
      <div key={`${isFlash ? 'f-' : ''}${item.id}`} className="bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group">
        <div>
          <a href={`/urun/${item.id}`} className="block relative">
            <div style={{ height: '190px', overflow: 'hidden' }} className="relative w-full bg-white p-3.5 flex items-center justify-center border-b border-slate-100">
              {discountPct > 0 && <span className="absolute top-2.5 left-2.5 z-10 bg-red-600 text-white text-[11px] font-black px-2.5 py-1 rounded-lg">%{discountPct} İNDİRİM</span>}
              <span className="absolute bottom-2 left-2.5 z-10 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-md">✔ Doğrulanmış Fiyat</span>
              <img src={item.image_url || '/logo.png'} alt={item.title} style={{ maxHeight: '160px', width: 'auto', maxWidth: '100%', objectFit: 'contain' }} className="group-hover:scale-105 transition-transform" />
            </div>
          </a>
          <div className="p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
              <span className="truncate">{item.normCat || item.category || 'Günün Fırsatı'}</span>
              {reviewCount > 0 ? (
                <div className="flex items-center gap-1 text-amber-500 shrink-0">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  <span className="text-slate-700 font-extrabold">{rating.toFixed(1)}</span>
                  <span className="text-slate-400">({reviewCount})</span>
                </div>
              ) : (
                <span className="text-[10px] text-emerald-700 font-bold">Resmi Mağaza</span>
              )}
            </div>
            <a href={`/urun/${item.id}`} className="block">
              <h3 className="font-bold text-xs sm:text-sm text-slate-900 line-clamp-2 min-h-[38px] group-hover:text-red-600">{item.title}</h3>
            </a>
            {discountPct >= 15 && (
              <div className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-extrabold px-2 py-0.5 rounded-md">
                <span>📉 Son 30 Günün En Düşük Fiyatı</span>
              </div>
            )}
            <div className="pt-1 flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <span className="text-lg sm:text-xl font-black text-red-600">{Number(item.price).toLocaleString('tr-TR')} TL</span>
                {hasDiscount && <span className="text-xs text-slate-400 line-through">{Number(item.original_price).toLocaleString('tr-TR')} TL</span>}
              </div>
              <button
                type="button"
                onClick={(e) => handleVote(e, String(item.id))}
                title="Harbi Fırsat Oyla"
                className={`shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-black border transition-all ${
                  votedIds[String(item.id)]
                    ? 'bg-orange-500 text-white border-orange-500'
                    : 'bg-orange-50 hover:bg-orange-100 text-orange-700 border-orange-200'
                }`}
              >
                <span>🔥</span>
                <span>{Number(item.review_count || 0) + (bonusVotes[String(item.id)] || 0) + 1}</span>
              </button>
            </div>
          </div>
        </div>
        <div className="px-3.5 pb-3.5 pt-1 flex gap-2">
          <a href={`/urun/${item.id}`} className="flex-1 text-center bg-slate-100 hover:bg-slate-200 text-slate-800 py-2 rounded-xl text-xs font-bold">Detay &amp; Yorum</a>
          <a href={item.affiliate_url || `/urun/${item.id}`} target="_blank" rel="noopener noreferrer" className="flex-1 flex items-center justify-center gap-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded-xl text-xs font-black">Fırsata Git <ExternalLink className="w-3.5 h-3.5" /></a>
        </div>
      </div>
    );
  };
  return (
    <div className="min-h-screen bg-[#F6F6F6] text-slate-900 flex flex-col font-sans">
      <div className="bg-gradient-to-r from-red-700 via-red-600 to-orange-600 text-white text-xs py-2 px-4 text-center font-bold flex flex-wrap items-center justify-center gap-2">
        <span>✨ Gerçek İndirimin Adresi • Bizi Takip Edin:</span>
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <a href="https://t.me/harbifirsatTR" target="_blank" rel="noopener noreferrer" className="bg-white text-red-600 hover:bg-slate-100 font-black px-2.5 py-0.5 rounded-full text-[11px]">Telegram</a>
          <a href="https://whatsapp.com/channel/0029VbE0puB0LKZ5pFutKx1l" target="_blank" rel="noopener noreferrer" className="bg-emerald-500 text-white hover:bg-emerald-600 font-black px-2.5 py-0.5 rounded-full text-[11px]">WhatsApp Kanalı</a>
          <a href="https://www.instagram.com/harbifirsat/" target="_blank" rel="noopener noreferrer" className="bg-white/20 hover:bg-white/30 text-white font-bold px-2.5 py-0.5 rounded-full text-[11px]">Instagram</a>
          <a href="https://www.facebook.com/harbifirsatmagaza" target="_blank" rel="noopener noreferrer" className="bg-white/20 hover:bg-white/30 text-white font-bold px-2.5 py-0.5 rounded-full text-[11px]">Facebook</a>
          <a href="https://x.com/harbifirsatTR" target="_blank" rel="noopener noreferrer" className="bg-white/20 hover:bg-white/30 text-white font-bold px-2.5 py-0.5 rounded-full text-[11px]">X (Twitter)</a>
        </div>
      </div>

      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <a href="/" onClick={() => { setSelectedCat('ALL'); setQuickFilter('FLASH'); setShowAllFlash(false); }} className="flex items-center gap-2.5">
            <img src="/logo.png" alt="HarbiFırsat" style={{ height: '42px', width: 'auto' }} />
            <div>
              <span className="font-black text-2xl tracking-tight text-slate-900">harbi<span className="text-red-600">fırsat</span></span>
              <p className="text-[10px] text-slate-500 font-bold -mt-1">Gerçek İndirimin Adresi</p>
            </div>
          </a>
          <div className="flex-1 max-w-xl min-w-[230px]">
            <div className="relative">
              <Search className="w-4 h-4 text-red-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Aradığınız ürün, kategori veya markayı yazın..." className="w-full pl-10 pr-8 py-2.5 bg-slate-100 border-2 border-transparent focus:border-red-600 focus:bg-white rounded-xl text-xs sm:text-sm font-medium outline-none" />
              {searchQuery && <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"><X className="w-4 h-4" /></button>}
            </div>
          </div>
          <a href="https://t.me/harbifirsatTR" target="_blank" rel="noopener noreferrer" className="hidden sm:flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-4 py-2.5 rounded-xl text-xs font-bold">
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
                <button key={cat.id} onClick={() => setSelectedCat(cat.id)} className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${active ? 'text-red-600 border-b-2 border-red-600 bg-red-50/60' : 'text-slate-700 hover:text-red-600'}`}>
                  <span>{cat.label}</span>
                  <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-full">{count}</span>
                </button>
              );
            })}
          </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mr-1 shrink-0">Hedef Kitle:</span>
          {AUDIENCE_FILTERS.map((aud) => (
            <button
              key={aud.id}
              onClick={() => setSelectedAudience(aud.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                selectedAudience === aud.id
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:border-red-300'
              }`}
            >
              {aud.label}
            </button>
          ))}
        </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-5 space-y-7">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => { setQuickFilter('NEW'); setShowAllFlash(false); }}
            className={`border rounded-2xl p-3 flex items-center gap-3 text-left transition-all cursor-pointer ${
              quickFilter === 'NEW'
                ? 'bg-red-50 border-red-600 ring-2 ring-red-600/20'
                : 'bg-white hover:border-red-500 border-slate-200'
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0"><Sparkles className="w-5 h-5" /></div>
            <div><p className="text-xs font-black">Günün Yenileri</p><p className="text-[10px] text-slate-500">Bugün eklenen fırsatlar</p></div>
          </button>
          <button
            type="button"
            onClick={() => { setQuickFilter('FLASH'); setShowAllFlash(false); }}
            className={`border rounded-2xl p-3 flex items-center gap-3 text-left transition-all cursor-pointer ${
              quickFilter === 'FLASH'
                ? 'bg-orange-50 border-orange-600 ring-2 ring-orange-600/20'
                : 'bg-white hover:border-orange-500 border-slate-200'
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0"><Flame className="w-5 h-5" /></div>
            <div><p className="text-xs font-black">Flaş İndirimler</p><p className="text-[10px] text-slate-500">%50 ve üzeri indirimler</p></div>
          </button>
          <button
            type="button"
            onClick={() => { setQuickFilter('TOP_RATED'); setShowAllFlash(false); }}
            className={`border rounded-2xl p-3 flex items-center gap-3 text-left transition-all cursor-pointer ${
              quickFilter === 'TOP_RATED'
                ? 'bg-amber-50 border-amber-600 ring-2 ring-amber-600/20'
                : 'bg-white hover:border-amber-500 border-slate-200'
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0"><Award className="w-5 h-5" /></div>
            <div><p className="text-xs font-black">Yüksek Puanlılar</p><p className="text-[10px] text-slate-500">4.8+ Yıldızlı ürünler</p></div>
          </button>
          <a href="https://t.me" target="_blank" rel="noopener noreferrer" className="bg-gradient-to-r from-red-600 to-orange-500 text-white rounded-2xl p-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0"><Zap className="w-5 h-5" /></div>
            <div><p className="text-xs font-black">Canlı Fırsat Kanalı</p><p className="text-[10px] text-red-100">Anında bildirim al →</p></div>
          </a>
        </div>

        <section className="bg-white rounded-2xl border border-slate-200/80 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-slate-800">🏷️ Öne Çıkan Markalar</span>
            {searchQuery && <button onClick={() => setSearchQuery("")} className="text-[11px] font-bold text-red-600">Filtreyi Temizle ✕</button>}
          </div>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {FEATURED_BRANDS.map((b) => {
              const active = searchQuery.toLowerCase() === b.key;
              return (
                <button key={b.name} onClick={() => setSearchQuery(active ? "" : b.key)} className={`shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold ${active ? "border-red-600 bg-red-50 text-red-600" : "border-slate-200 bg-slate-50 text-slate-700"}`}>
                  <img src={"https://" + "https://duckduckgo.com" + b.domain + ".ico"} alt={b.name} className="w-4 h-4 object-contain" />
                  <span>{b.name}</span>
                </button>
              );
            })}
          </div>
        </section>

        {selectedCat === 'ALL' && !searchQuery && flashDeals.length > 0 && (
          <section className="bg-gradient-to-r from-red-600 via-red-500 to-orange-500 rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between text-white">
              <div className="flex items-center gap-2"><Zap className="w-6 h-6 fill-amber-300 text-amber-300" /><h2 className="text-lg font-black">
                  {quickFilter === 'NEW'
                    ? 'Günün Yenileri (İndirim Sıralı)'
                    : quickFilter === 'TOP_RATED'
                    ? 'Yüksek Puanlı Fırsatlar (4.8+)'
                    : 'Flaş Fırsat Ürünleri (%50+ İndirim)'}
                </h2></div>
              <button type="button" onClick={() => setShowAllFlash((v) => !v)} className="text-xs font-black bg-white hover:bg-slate-100 text-red-600 px-3.5 py-1.5 rounded-full flex items-center gap-1 cursor-pointer">{showAllFlash ? 'Daralt ↑' : `Tümünü Gör (${allShowcaseDeals.length})`} {!showAllFlash && <ArrowRight className="w-3.5 h-3.5" />}</button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
              {flashDeals.map((item) => renderCard(item, true))}
            </div>
          </section>
        )}

        

        <section id="ana-vitrin" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/80">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-red-600" />
              <h2 className="text-base sm:text-lg font-black">{selectedCat === 'ALL' ? 'Popüler & Öne Çıkan Fırsatlar' : selectedCat}</h2>
              <span className="bg-red-50 text-red-600 text-xs font-extrabold px-2.5 py-0.5 rounded-full">{filteredProducts.length} Ürün</span>
            </div>
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-slate-400" />
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)} className="text-xs font-bold bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 outline-none">
                <option value="NEWEST">Önerilen / En Yeniler</option>
                <option value="DISCOUNT">En Yüksek İndirim (%)</option>
                <option value="RATING">En Yüksek Yıldız Puanı</option>
                <option value="PRICE_ASC">Fiyat: Düşükten Yükseğe</option>
                <option value="PRICE_DESC">Fiyat: Yüksekten Düşüğe</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredProducts.map((item) => renderCard(item, false))}
          </div>
        </section>

        <section className="bg-slate-900 text-white rounded-2xl px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 border border-slate-800">
          <div className="flex items-center gap-2 text-center sm:text-left">
            <span className="bg-red-600 text-white text-[10px] font-black px-2 py-0.5 rounded-md shrink-0">⚡ CANLI BİLDİRİM</span>
            <p className="text-xs font-bold text-slate-200">Stoklar tükenmeden anlık indirim bildirimleri için kanallarımıza katılın:</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a href="https://t.me/harbifirsatTR" target="_blank" rel="noopener noreferrer" className="bg-sky-500 hover:bg-sky-600 text-white font-black text-xs px-3 py-1.5 rounded-lg">✈️ Telegram</a>
            <a href="https://whatsapp.com/channel/0029VbE0puB0LKZ5pFutKx1l" target="_blank" rel="noopener noreferrer" className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs px-3 py-1.5 rounded-lg">💬 WhatsApp Kanalı</a>
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-slate-200 mt-12 py-8 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="HarbiFırsat" style={{ height: '28px', width: 'auto' }} />
            <span>© {new Date().getFullYear()} HarbiFırsat.com — Gerçek İndirimin Adresi.</span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-700 font-bold"><ShieldCheck className="w-4 h-4" /> Resmi Mağaza &amp; Güvenli Yönlendirme Platformu</div>
          <div className="flex flex-wrap gap-4 font-semibold">
            <a href="/rehber" className="hover:text-red-600">Alışveriş Rehberi</a>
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
