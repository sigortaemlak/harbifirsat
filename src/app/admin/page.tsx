'use client';
import * as XLSX from "xlsx";
import { useState } from 'react';

export default function AdminPage() {
  const [password, setPassword] = useState('');
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'add' | 'products' | 'xml' | 'orders' | 'agents' | 'social'>('add');
  const [status, setStatus] = useState('');
  const [products, setProducts] = useState<any[]>([]);
  const [feeds, setFeeds] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);

  const [socialForm, setSocialForm] = useState({
    telegram_bot_token: '',
    telegram_chat_id: '',
    webhook_url: '',
    auto_publish_on_approve: true,
    amazon_tag: '',
    affiliate_prefix: '',
  });

  const [form, setForm] = useState({
    title: '', price: '', original_price: '', image_url: '',
    category: 'Elektronik', product_type: 'AFFILIATE', affiliate_url: '', description: '', social_caption: '', stock: '10'
  });
  const [feedForm, setFeedForm] = useState({ supplierName: '', xmlUrl: '', profitMargin: '25' });
  const [scoutUrl, setScoutUrl] = useState('');

  const loadDashboard = async (pwd = password) => {
    const res = await fetch(`/api/admin/products?password=${encodeURIComponent(pwd)}`);
    if (!res.ok) {
      setStatus('❌ Hatalı şifre!');
      return;
    }
    const rawTxt = await res.text(); let data: any = {}; try { data = JSON.parse(rawTxt); } catch { throw new Error("Sunucu zaman aşımına uğradı, lütfen tekrar deneyin."); }
    setProducts(data.products);
    setFeeds(data.feeds);
    setOrders(data.orders);
    setLogs(data.logs || []);
    if (data.socialSettings) {
      setSocialForm({
        telegram_bot_token: data.socialSettings.telegram_bot_token || '',
        telegram_chat_id: data.socialSettings.telegram_chat_id || '',
        webhook_url: data.socialSettings.webhook_url || '',
        auto_publish_on_approve: data.socialSettings.auto_publish_on_approve ?? true,
        amazon_tag: data.socialSettings.amazon_tag || '',
        affiliate_prefix: data.socialSettings.affiliate_prefix || '',
      });
    }
    setIsUnlocked(true);
    setStatus('');
  };

  const handleSaveSocial = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('Sosyal medya ayarları kaydediliyor...');
    const res = await fetch('/api/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'SAVE_SOCIAL', ...socialForm, password }),
    });
    const data = await res.json();
    setStatus(data.success ? '✅ Sosyal medya ve Telegram ayarları kaydedildi!' : `❌ Hata: ${data.error}`);
  };

  const handlePublishSocial = async (productId: string) => {
    try {
      setStatus("📢 Sosyal Medya Ajanı afişi ve metni tüm kanallara gönderiyor...");
      const res = await fetch("/api/agents/publish-social", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, password }),
      });
      const data = await res.json();
      setStatus(data.success ? `✅ ${data.message || "Tüm sosyal medya kanallarında paylaşıldı!"}` : `❌ Hata: ${data.error}`);
      loadDashboard();
    } catch (err: any) {
      setStatus(`❌ Bağlantı Hatası: ${err.message}`);
    }
  };

  
  const handleRunScout = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("🕵️ Fırsat Avcısı Ajanı kaynağı tarıyor ve fırsatları analiz ediyor...");
    const res = await fetch("/api/agents/scout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ feedUrl: scoutUrl, password }),
    });
    const data = await res.json();
    if (data.success) {
      setStatus(`✅ Fırsat Avcısı ${data.added} yeni fırsatı "ONAY BEKLİYOR" havuzuna ekledi! Ürünler sekmesinden onaylayabilirsiniz.`);
      setScoutUrl("");
      setActiveTab("products");
      loadDashboard();
    } else setStatus(`❌ Hata: ${data.error}`);
  };

  
  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatus("📊 Excel / CSV dosyası okunuyor ve ürünler mağazaya aktarılıyor...");
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) {
      setStatus("❌ Dosya boş veya geçersiz.");
      return;
    }
    const sep = lines[0].includes(";") ? ";" : ",";
    const headers = lines[0].split(sep).map(h => h.replace(/^"|"$/g, "").trim());
    const items = lines.slice(1).map(line => {
      const cols = line.split(sep).map(v => v.replace(/^"|"$/g, "").trim());
      const obj: any = {};
      headers.forEach((h, i) => { obj[h] = cols[i] || ""; });
      return obj;
    });

    const res = await fetch("/api/admin/import-csv", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items, password }),
    });
    const data = await res.json();
    if (data.success) {
      setStatus(`✅ Harika! ${data.count} adet mağaza ürününüz vitrine eklendi!`);
      setActiveTab("products");
      loadDashboard();
    } else setStatus(`❌ Hata: ${data.error}`);
  };

  
  
  const processExcelFile = async (file: File) => {
    setStatus("📊 Excel (.xlsx) dosyası okunuyor ve ürünler mağazaya aktarılıyor...");
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const items = XLSX.utils.sheet_to_json(firstSheet);

      if (!items || items.length === 0) {
        setStatus("❌ Excel dosyası boş görünüyor.");
        return;
      }

      const res = await fetch("/api/admin/import-csv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items, password }),
      });
      const data = await res.json();
      if (data.success) {
        setStatus(`✅ Harika! ${data.count} adet mağaza ürününüz doğrudan Excel dosyasından vitrine eklendi!`);
        setActiveTab("products");
        loadDashboard();
      } else setStatus(`❌ Hata: ${data.error}`);
    } catch (err: any) {
      setStatus(`❌ Okuma Hatası: ${err.message}`);
    }
  };

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatus("📊 Excel (.xlsx) dosyası okunuyor ve ürünler mağazaya aktarılıyor...");
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const items = XLSX.utils.sheet_to_json(firstSheet);

      if (!items || items.length === 0) {
        setStatus("❌ Excel dosyası boş görünüyor.");
        return;
      }

      const res = await fetch("/api/admin/import-csv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items, password }),
      });
      const data = await res.json();
      if (data.success) {
        setStatus(`✅ Harika! ${data.count} adet mağaza ürününüz doğrudan Excel dosyasından vitrine eklendi!`);
        setActiveTab("products");
        loadDashboard();
      } else setStatus(`❌ Hata: ${data.error}`);
    } catch (err: any) {
      setStatus(`❌ Okuma Hatası: ${err.message}`);
    }
  };

  
  const uploadMultipleExcelFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    setStatus("📊 " + files.length + " Excel dosyası taranıyor ve birleştiriliyor...");
    try {
      let allRows: any[] = [];
      for (const f of files) {
        const buf = await f.arrayBuffer();
        const wb = XLSX.read(buf, { type: "array" });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const matrix: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1 });
        let headerRowIdx = 0;
        for (let i = 0; i < Math.min(10, matrix.length); i++) {
          const rowStr = (matrix[i] || []).join(" ").toLowerCase();
          if (rowStr.includes("barkod") || rowStr.includes("ürün") || rowStr.includes("urun") || rowStr.includes("fiyat") || rowStr.includes("sku")) {
            headerRowIdx = i;
            break;
          }
        }
        const rows = XLSX.utils.sheet_to_json(sheet, { range: headerRowIdx });
        allRows = allRows.concat(rows);
      }

      if (!allRows.length) {
        setStatus("❌ Excel dosyalarında okunabilir satır bulunamadı.");
        return;
      }

      const res = await fetch("/api/admin/import-csv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: allRows, password }),
      });
      const d = await res.json();
      if (d.success) {
        setStatus("✅ Harika! " + d.count + " adet mağaza ürününüz vitrine eklendi!");
        setActiveTab("products");
        loadDashboard();
      } else {
        setStatus("❌ Hata: " + d.error);
      }
    } catch (err: any) {
      setStatus("❌ Okuma Hatası: " + err.message);
    }
  };

  
  const handleAutoHunt = async () => {
    setStatus("🕵️ Fırsat Avcısı Ajanı internetteki sıcak indirimleri araştırıyor, metin ve afişlerini hazırlıyor...");
    try {
      const res = await fetch(`/api/cron/auto-scout?secret=${encodeURIComponent(password)}`);
      const data = await res.json();
      if (data.success) {
        setStatus(`✅ Fırsat Avcısı ${data.added} yeni gerçek fırsat buldu ve "ONAY BEKLİYOR" havuzuna ekledi! Aşağıdan onaylayıp sosyal medyada paylaşabilirsiniz.`);
        setActiveTab("products");
        loadDashboard();
      } else setStatus(`❌ Hata: ${data.error}`);
    } catch (e: any) {
      setStatus(`❌ Bağlantı Hatası: ${e.message}`);
    }
  };

  const handleGenerateAI = async () => {
    if (!form.title || !form.price) {
      setStatus('❌ Yapay zekânın yazması için önce Ürün Başlığı ve Fiyatını girin.');
      return;
    }
    setStatus("✅ Ürün onaylandı ve vitrine eklendi!"); loadDashboard();
    try {
      const res = await fetch('/api/agents/publish-social', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, password }),
      });
      const text = await res.text();
      let data;
      try { data = JSON.parse(text); } catch { throw new Error(`Sunucu Yanıtı (${res.status}): ${text.slice(0, 120)}`); }
      if (data.success) {
        setForm({ ...form, description: data.seo_description, social_caption: data.social_caption });
        setStatus('✅ Ajan SEO açıklamasını ve sosyal medya metnini hazırladı!');
        loadDashboard();
      } else setStatus(`❌ Hata: ${data.error}`);
    } catch (err: any) {
      setStatus(`❌ Bağlantı Hatası: ${err.message}`);
    }
  };

  const handleSingleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('Ekleniyor...');
    const res = await fetch('/api/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, password }),
    });
    const data = await res.json();
    if (data.success) {
      setStatus('✅ Ürün yayına alındı!');
      setForm({ title: '', price: '', original_price: '', image_url: '', category: 'Elektronik', product_type: 'AFFILIATE', affiliate_url: '', description: '', social_caption: '', stock: '10' });
      loadDashboard();
    } else setStatus(`❌ Hata: ${data.error}`);
  };

  const handleApprove = async (id: string) => {
    const res = await fetch('/api/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'APPROVE_PRODUCT', id, password }),
    });
    if (res.ok) {
      setStatus('✅ Fırsat onaylandı ve canlı vitrine alındı!');
      if (socialForm.auto_publish_on_approve) {
        await handlePublishSocial(id);
      } else {
        loadDashboard();
      }
    }
  };

  const handleAddFeed = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('XML tedarikçisi kaydediliyor ve ürünler çekiliyor...');
    const res = await fetch('/api/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'ADD_FEED', ...feedForm, password }),
    });
    const data = await res.json();
    if (data.success) {
      setStatus(`✅ Tedarikçi eklendi ve ${data.synced} ürün senkronize edildi!`);
      setFeedForm({ supplierName: '', xmlUrl: '', profitMargin: '25' });
      loadDashboard();
    } else setStatus(`❌ Hata: ${data.error}`);
  };

  const handleSyncAll = async () => {
    setStatus('Tüm aktif XML tedarikçileri güncelleniyor...');
    const res = await fetch('/api/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'SYNC_ALL', password }),
    });
    const data = await res.json();
    if (data.success) {
      setStatus(`✅ Senkronizasyon tamamlandı! Toplam ${data.synced} ürün güncellendi.`);
      loadDashboard();
    } else setStatus(`❌ Hata: ${data.error}`);
  };

  const handleDelete = async (id: string, table = 'products') => {
    const res = await fetch('/api/admin/products', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, table, password }),
    });
    if (res.ok) {
      setStatus('🗑️ Kayıt silindi.');
      loadDashboard();
    }
  };
  if (!isUnlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
        <div className="bg-white p-8 rounded-2xl shadow-md border max-w-md w-full space-y-4">
          <h1 className="text-2xl font-black text-red-600 text-center">HarbiFırsat Yönetim</h1>
          {status && <p className="text-sm text-red-600 font-semibold text-center">{status}</p>}
          <input type="password" placeholder="Admin Şifreniz..." value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadDashboard()}
            className="w-full p-3 border rounded-xl" />
          <button onClick={() => loadDashboard()} className="w-full bg-red-600 text-white py-3 rounded-xl font-bold hover:bg-red-700">
            Panele Giriş Yap
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6 text-slate-800">
      <div className="flex flex-wrap justify-between items-center gap-4 border-b pb-4">
        <h1 className="text-2xl font-black text-red-600">HarbiFırsat Kontrol Merkezi</h1>
        <a href="/" className="text-sm font-bold text-slate-600 hover:text-red-600">← Siteye Dön</a>
      </div>

      <div className="flex flex-wrap gap-2">
        <button onClick={() => setActiveTab('add')} className={`px-4 py-2 rounded-xl text-sm font-bold ${activeTab === 'add' ? 'bg-red-600 text-white' : 'bg-white border'}`}>+ Fırsat/Ürün Ekle</button>
        <button onClick={() => setActiveTab('products')} className={`px-4 py-2 rounded-xl text-sm font-bold ${activeTab === 'products' ? 'bg-red-600 text-white' : 'bg-white border'}`}>Ürünler & Afiş Stüdyosu ({products.length})</button>
        <button onClick={() => setActiveTab('csv' as any)} className={`px-4 py-2 rounded-xl text-sm font-bold ${(activeTab as string) === 'csv' ? 'bg-blue-600 text-white' : 'bg-white border'}`}>📊 Excel / CSV Yükle</button>
        <button onClick={() => setActiveTab('xlsx' as any)} className={`px-4 py-2 rounded-xl text-sm font-bold ${(activeTab as string) === 'xlsx' ? 'bg-blue-600 text-white' : 'bg-white border'}`}>📊 Excel (.xlsx) Yükle</button>
        <button onClick={() => setActiveTab('xml')} className={`px-4 py-2 rounded-xl text-sm font-bold ${activeTab === 'xml' ? 'bg-red-600 text-white' : 'bg-white border'}`}>XML Tedarikçileri ({feeds.length})</button>
        <button onClick={() => setActiveTab('orders')} className={`px-4 py-2 rounded-xl text-sm font-bold ${activeTab === 'orders' ? 'bg-red-600 text-white' : 'bg-white border'}`}>Siparişler ({orders.length})</button>
        <button onClick={() => setActiveTab('social')} className={`px-4 py-2 rounded-xl text-sm font-bold ${activeTab === 'social' ? 'bg-emerald-600 text-white' : 'bg-white border'}`}>📢 Sosyal Medya & 💰 Affiliate</button>
        <button onClick={() => setActiveTab('scout' as any)} className={`px-4 py-2 rounded-xl text-sm font-bold ${(activeTab as string) === 'scout' ? 'bg-amber-600 text-white' : 'bg-white border'}`}>🕵️ Fırsat Avcısı</button>
        <button onClick={() => setActiveTab('agents')} className={`px-4 py-2 rounded-xl text-sm font-bold ${activeTab === 'agents' ? 'bg-slate-900 text-white' : 'bg-white border'}`}>🤖 YZ Ekibi & CEO Raporu</button>
      </div>

      {status && <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl font-semibold text-sm">{status}</div>}

      {activeTab === 'add' && (
        <form onSubmit={handleSingleSubmit} className="bg-white p-6 rounded-2xl shadow-sm border space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold">Yeni Fırsat veya Stoklu Ürün Ekle</h2>
            <button type="button" onClick={handleGenerateAI}
              className="bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-slate-800">
              🤖 YZ Ajanına Metin Yazdır
            </button>
          </div>
          <select value={form.product_type} onChange={(e) => setForm({ ...form, product_type: e.target.value })} className="w-full p-2.5 border rounded-xl">
            <option value="AFFILIATE">Affiliate Fırsat (Trendyol, Amazon vb. Yönlendirme)</option>
            <option value="DROPSHIPPING">Kendi Mağazam (Sepete Ekle / Doğrudan Satış)</option>
          </select>
          <input required placeholder="Ürün Başlığı" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full p-2.5 border rounded-xl" />
          <div className="grid grid-cols-2 gap-4">
            <input required type="number" step="0.01" placeholder="Fırsat Fiyatı (TL)" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="p-2.5 border rounded-xl" />
            <input type="number" step="0.01" placeholder="Üstü Çizili Eski Fiyat (TL)" value={form.original_price} onChange={(e) => setForm({ ...form, original_price: e.target.value })} className="p-2.5 border rounded-xl" />
          </div>
          <input required placeholder="Ürün Görsel URL (Doğrudan .jpg/.webp resim adresi)" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} className="w-full p-2.5 border rounded-xl" />
          <div className="grid grid-cols-2 gap-4">
            <input placeholder="Kategori" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="p-2.5 border rounded-xl" />
            {form.product_type === 'DROPSHIPPING' && (
              <input type="number" placeholder="Stok Adedi" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="p-2.5 border rounded-xl" />
            )}
          </div>
          <textarea placeholder="SEO Ürün Açıklaması (YZ Ajanı otomatik doldurabilir)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full p-2.5 border rounded-xl text-sm" rows={3} />
          <textarea placeholder="Instagram / Telegram Paylaşım Metni (YZ Ajanı otomatik doldurabilir)" value={form.social_caption} onChange={(e) => setForm({ ...form, social_caption: e.target.value })} className="w-full p-2.5 border rounded-xl text-sm bg-slate-50" rows={3} />
          {form.product_type === 'AFFILIATE' && (
            <input required placeholder="Affiliate Yönlendirme Linki (https://...)" value={form.affiliate_url} onChange={(e) => setForm({ ...form, affiliate_url: e.target.value })} className="w-full p-2.5 border rounded-xl" />
          )}
          <button type="submit" className="w-full bg-red-600 text-white py-3 rounded-xl font-bold hover:bg-red-700">Ürünü Yayına Al</button>
        </form>
      )}
      {activeTab === 'products' && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border divide-y">
          <div className="p-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={products.length > 0 && selectedIds.length === products.length}
                onChange={(e) => setSelectedIds(e.target.checked ? products.map((x: any) => x.id) : [])}
                className="w-4 h-4 accent-red-600 rounded"
              />
              <span>Tümünü Seç ({selectedIds.length} / {products.length})</span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedIds(products.filter((x: any) => x.approval_status === "PENDING_APPROVAL").map((x: any) => x.id))}
                className="bg-amber-100 hover:bg-amber-200 text-amber-900 px-3 py-1.5 rounded-xl text-xs font-bold"
              >
                Onay Bekleyenleri Seç
              </button>
              {selectedIds.length > 0 && (<><button
                  type="button"
                  onClick={async () => {
                    if (!confirm(`${selectedIds.length} ürünü silmek istediğinize emin misiniz?`)) return;
                    setStatus(`⏳ ${selectedIds.length} ürün siliniyor...`);
                    const delRes = await fetch("/api/admin/products", {
                      method: "DELETE",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ password, ids: selectedIds }),
                    });
                    if (!delRes.ok) {
                      setStatus("❌ Toplu silme sırasında yetki hatası oluştu.");
                      return;
                    }
                    setSelectedIds([]);
                    setStatus(`🗑️ ${selectedIds.length} ürün toplu silindi!`);
                    loadDashboard();
                  }}
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-1.5 rounded-xl text-xs font-black"
                >
                  🗑️ Seçilenleri Sil ({selectedIds.length})
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setStatus(`⏳ ${selectedIds.length} ürün toplu onaylanıyor...`);
                    const res = await fetch("/api/admin/products", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ action: "APPROVE_BULK", ids: selectedIds, password }),
                    });
                    if (res.ok) {
                      setStatus(`✅ Seçilen ${selectedIds.length} ürün onaylandı ve vitrine eklendi!`);
                      setSelectedIds([]);
                      loadDashboard();
                    } else {
                      setStatus("❌ Toplu onaylama sırasında hata oluştu.");
                    }
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-1.5 rounded-xl text-xs font-black"
                >
                  ✅ Seçilenleri Onayla ({selectedIds.length})</button></>)}
            </div>
          </div>
          {products.map((p) => (
            <div key={p.id} className="py-4 flex flex-wrap justify-between items-center gap-4">
              <input
                type="checkbox"
                checked={selectedIds.includes(p.id)}
                onChange={(e) =>
                  setSelectedIds((prev) =>
                    e.target.checked ? [...prev, p.id] : prev.filter((x) => x !== p.id)
                  )
                }
                style={{ width: "20px", height: "20px", accentColor: "#DC2626", cursor: "pointer", flexShrink: 0 }}
              />
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${p.approval_status === 'PENDING_APPROVAL' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                    {p.approval_status === 'PENDING_APPROVAL' ? 'ONAY BEKLİYOR' : 'YAYINDA'}
                  </span>
                  <p className="font-bold text-sm">{p.title}</p>
                </div>
                <p className="text-xs text-slate-500">{p.product_type} • {p.price} ₺ • Ekleyen: {p.found_by_agent || 'Manuel'}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {p.approval_status === 'PENDING_APPROVAL' && (
                  <button onClick={() => handleApprove(p.id)} className="bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold">Onayla</button>
                )}
                <button onClick={() => handlePublishSocial(p.id)} className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-blue-700">
                  📢 Sosyal Medyada Paylaş
                </button>
                <a href={`/api/og-card/${p.id}/poster.jpg`} target="_blank" rel="noopener noreferrer"
                  className="bg-slate-900 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-slate-800">
                  🎨 Afişi Gör
                </a>
                <button onClick={() => handleDelete(p.id, 'products')} className="bg-red-50 text-red-600 px-3 py-1.5 rounded-lg text-xs font-bold">Sil</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'social' && (
        <form onSubmit={handleSaveSocial} className="bg-white p-6 rounded-2xl shadow-sm border space-y-4">
          <h2 className="text-lg font-bold">📢 Çoklu Sosyal Medya & Telegram Dağıtım Ayarları</h2>
          <p className="text-xs text-slate-500">
            Buraya girdiğiniz kanallara, bir fırsatı onayladığınızda veya &quot;📢 Sosyal Medyada Paylaş&quot; butonuna bastığınızda otomatik olarak kampanya afişi ve metni gönderilir.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">Telegram Bot Token (@BotFather)</label>
              <input placeholder="789123456:AAH..." value={socialForm.telegram_bot_token}
                onChange={(e) => setSocialForm({ ...socialForm, telegram_bot_token: e.target.value })}
                className="w-full p-2.5 border rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Telegram Kanal ID / Kullanıcı Adı</label>
              <input placeholder="@harbifirsatcom" value={socialForm.telegram_chat_id}
                onChange={(e) => setSocialForm({ ...socialForm, telegram_chat_id: e.target.value })}
                className="w-full p-2.5 border rounded-xl text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Çoklu Platform Webhook URL (Make.com / Zapier — Instagram, Facebook, X, Pinterest)</label>
            <input placeholder="https://make.com..." value={socialForm.webhook_url}
              onChange={(e) => setSocialForm({ ...socialForm, webhook_url: e.target.value })}
              className="w-full p-2.5 border rounded-xl text-sm" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t">
            <div>
              <label className="block text-xs font-bold mb-1">💰 Amazon Türkiye Ortaklık Etiketi (Tag)</label>
              <input placeholder="harbifirsat-21" value={socialForm.amazon_tag}
                onChange={(e) => setSocialForm({ ...socialForm, amazon_tag: e.target.value })}
                className="w-full p-2.5 border rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">💰 Admitad / ReklamAction DeepLink Ön Eki</label>
              <input placeholder="https://admitad.com" value={socialForm.affiliate_prefix}
                onChange={(e) => setSocialForm({ ...socialForm, affiliate_prefix: e.target.value })}
                className="w-full p-2.5 border rounded-xl text-sm" />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={socialForm.auto_publish_on_approve}
              onChange={(e) => setSocialForm({ ...socialForm, auto_publish_on_approve: e.target.checked })} />
            Onaylanan fırsatları otomatik olarak tüm bağlı sosyal medya kanallarında paylaş
          </label>
          <button type="submit" className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700">
            Sosyal Medya Ayarlarını Kaydet
          </button>
        </form>
      )}

      
      {(activeTab as string) === "csv" && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-4">
          <h2 className="text-lg font-bold">📊 Trendyol / Hepsiburada / Excel Toplu Ürün Yükleme</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Satıcı panelinizden indirdiğiniz Excel dosyasını <strong>CSV (Virgülle veya Noktalı Virgülle Ayrılmış)</strong> olarak kaydedip aşağıdan seçin. Sistem ürün adı, fiyat, kategori, stok ve görsel sütunlarını otomatik tanıyıp mağazanıza (Sepete Ekle) ekler.
          </p>
          <div
            onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (e.dataTransfer.files?.length) uploadMultipleExcelFiles(e.dataTransfer.files);
            }}
            className="p-8 bg-blue-50 border-2 border-dashed border-blue-400 rounded-xl text-center space-y-3"
          >
            <p className="text-sm font-bold text-blue-900">📥 2 veya daha fazla Excel (.xlsx) dosyasını birlikte seçip bu mavi kutunun içine sürükleyip bırakın</p>
            <input type="file" multiple onChange={(e) => { if (e.target.files?.length) uploadMultipleExcelFiles(e.target.files); }} className="text-sm font-semibold" />
          </div>
        </div>
      )}

      
      {(activeTab as string) === "xlsx" && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-4">
          <h2 className="text-lg font-bold">📊 Trendyol &amp; Hepsiburada Doğrudan Excel (.xlsx) Yükleme</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Trendyol veya Hepsiburada satıcı panelinizden indirdiğiniz <strong>.xlsx</strong> dosyasını hiç dönüştürmeden doğrudan aşağıdan seçin. Sistem ürün adı, fiyat, kategori, stok ve görsel sütunlarını otomatik okuyup mağazanıza (Sepete Ekle) aktarır.
          </p>
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) processExcelFile(f);
            }}
            className="p-8 bg-blue-50/50 border-2 border-dashed border-blue-400 rounded-xl text-center space-y-3"
          >
            <p className="text-sm font-bold text-blue-900">📥 Excel (.xlsx) dosyanızı Finder&apos;dan tutup doğrudan bu kutunun içine sürükleyip bırakın</p>
            <p className="text-xs text-slate-500">veya alttaki butondan seçin:</p>
            <input type="file" multiple onChange={async (e) => { const files = Array.from(e.target.files || []); if (!files.length) return; let all: any[] = []; for (const f of files) { const buf = await f.arrayBuffer(); const wb = XLSX.read(buf, { type: "array" }); all = all.concat(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]])); } setStatus("📊 " + files.length + " Excel dosyası birleştiriliyor..."); const res = await fetch("/api/admin/import-csv", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: all, password }) }); const d = await res.json(); if (d.success) { setStatus("✅ Harika! " + d.count + " adet mağaza ürününüz vitrine eklendi!"); setActiveTab("products"); loadDashboard(); } else setStatus("❌ Hata: " + d.error); }} className="text-sm font-semibold" />
          </div>
        </div>
      )}

      {activeTab === 'xml' && (
        <div className="space-y-6">
          <form onSubmit={handleAddFeed} className="bg-white p-6 rounded-2xl shadow-sm border space-y-4">
            <h2 className="text-lg font-bold">Yeni XML Tedarikçisi Ekle</h2>
            <input required placeholder="Tedarikçi Adı" value={feedForm.supplierName} onChange={(e) => setFeedForm({ ...feedForm, supplierName: e.target.value })} className="w-full p-2.5 border rounded-xl" />
            <input required placeholder="XML Linki" value={feedForm.xmlUrl} onChange={(e) => setFeedForm({ ...feedForm, xmlUrl: e.target.value })} className="w-full p-2.5 border rounded-xl" />
            <input required type="number" placeholder="Kâr Marjı (%)" value={feedForm.profitMargin} onChange={(e) => setFeedForm({ ...feedForm, profitMargin: e.target.value })} className="w-full p-2.5 border rounded-xl" />
            <button type="submit" className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold">Kaydet ve Çek</button>
          </form>
          <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-bold">Kayıtlı Tedarikçiler</h3>
              <button onClick={handleSyncAll} className="bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-bold">Tümünü Güncelle</button>
            </div>
            {feeds.map((f) => (
              <div key={f.id} className="p-3 border rounded-xl flex justify-between items-center">
                <div>
                  <p className="font-bold text-sm">{f.supplier_name} (%{f.profit_margin})</p>
                  <p className="text-xs text-slate-500 truncate max-w-md">{f.xml_url}</p>
                </div>
                <button onClick={() => handleDelete(f.id, 'xml_feeds')} className="text-red-600 text-xs font-bold">Sil</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-4">
          <h2 className="text-lg font-bold">Gelen Siparişler</h2>
          {orders.length === 0 ? (
            <p className="text-sm text-slate-500">Henüz sipariş yok.</p>
          ) : (
            orders.map((o) => (
              <div key={o.id} className="p-4 border rounded-xl space-y-1 text-sm">
                <div className="flex justify-between font-bold">
                  <span>{o.merchant_oid} — {o.customer_name}</span>
                  <span className="text-red-600">{o.total_amount} ₺</span>
                </div>
                <p className="text-xs text-slate-600">{o.customer_phone} • {o.shipping_address}</p>
              </div>
            ))
          )}
        </div>
      )}

      
      {(activeTab as string) === "scout" && (
        <form onSubmit={handleRunScout} className="bg-white p-6 rounded-2xl shadow-sm border space-y-4">
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex flex-wrap justify-between items-center gap-3">
            <div>
              <p className="font-bold text-sm text-amber-950">🚀 Tek Tıkla Otomatik Fırsat Avı Başlat</p>
              <p className="text-xs text-amber-800">Ajan sizin yerinize güncel indirim kaynaklarını tarar, komisyon kodunuzu (harbifirsat0d-21) ekler ve onay havuzuna düşürür.</p>
            </div>
            <button type="button" onClick={handleAutoHunt} className="bg-amber-600 text-white px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-amber-700">
              🕵️ Şimdi Fırsatları Bul &amp; Getir
            </button>
  <button
    onClick={async () => {
      setStatus("🛡️ Fiyat ve stok bekçisi tüm ürünleri denetliyor...");
                  const r = await fetch(`/api/cron/price-guard?secret=${encodeURIComponent(password)}`);
      const d = await r.json();
      setStatus(d.message ? `✅ ${d.message}` : d.error ? `❌ ${d.error}` : "❌ Denetim hatası");
      loadDashboard();
    }}
    className="ml-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-xs"
  >
    🛡️ Fiyat & Stok Denetimi Başlat
  </button>
          </div>
          <h2 className="text-lg font-bold">🕵️ Özel RSS / XML Kaynağı Tara (Otomatik Kampanya & RSS/XML Tarayıcı)</h2>
          <p className="text-xs text-slate-500">
            Herhangi bir fırsat/kampanya RSS veya XML besleme adresini girin. Fırsat Avcısı ürünleri inceler, Gemini AI ile Türkçe başlık/açıklama/sosyal medya metni hazırlar ve <strong>Ürünler &amp; Afiş Stüdyosu</strong> sekmesine <strong>ONAY BEKLİYOR</strong> etiketiyle düşürür.
          </p>
          <input required placeholder="Taranacak RSS veya XML Fırsat Linki (https://...)" value={scoutUrl}
            onChange={(e) => setScoutUrl(e.target.value)} className="w-full p-2.5 border rounded-xl text-sm" />
          <button type="submit" className="w-full bg-amber-600 text-white py-3 rounded-xl font-bold hover:bg-amber-700">
            🕵️ Ajanı Göreve Gönder ve Fırsatları Topla
          </button>
        </form>
      )}

      {activeTab === 'agents' && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-4">
          <h2 className="text-lg font-bold">🤖 Yapay Zekâ Ekibi & Genel Müdür Günlük Kayıtları</h2>
          {logs.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">Henüz ajan hareketi kaydedilmedi.</p>
          ) : (
            <div className="divide-y">
              {logs.map((l) => (
                <div key={l.id} className="py-3 flex justify-between items-center text-sm">
                  <div>
                    <span className="font-bold text-slate-900">{l.agent_name}: </span>
                    <span className="text-slate-600">{l.action_summary}</span>
                  </div>
                  <span className="text-xs text-slate-400">{new Date(l.created_at).toLocaleString('tr-TR')}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
