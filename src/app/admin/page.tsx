'use client';
import { useState } from 'react';

export default function AdminPage() {
  const [password, setPassword] = useState('');
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [activeTab, setActiveTab] = useState<'add' | 'xml' | 'products' | 'orders'>('add');
  const [status, setStatus] = useState('');
  const [products, setProducts] = useState<any[]>([]);
  const [feeds, setFeeds] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);

  const [form, setForm] = useState({
    title: '', price: '', original_price: '', image_url: '',
    category: 'Elektronik', product_type: 'AFFILIATE', affiliate_url: '', description: '', stock: '10'
  });
  const [feedForm, setFeedForm] = useState({ supplierName: '', xmlUrl: '', profitMargin: '25' });

  const loadDashboard = async (pwd = password) => {
    const res = await fetch(`/api/admin/products?password=${encodeURIComponent(pwd)}`);
    if (!res.ok) {
      setStatus('❌ Hatalı şifre!');
      return;
    }
    const data = await res.json();
    setProducts(data.products);
    setFeeds(data.feeds);
    setOrders(data.orders);
    setIsUnlocked(true);
    setStatus('');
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
      setForm({ title: '', price: '', original_price: '', image_url: '', category: 'Elektronik', product_type: 'AFFILIATE', affiliate_url: '', description: '', stock: '10' });
      loadDashboard();
    } else setStatus(`❌ Hata: ${data.error}`);
  };

  const handleAddFeed = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('XML tedarikçisi kaydediliyor ve ürünler çekiliyor (biraz sürebilir)...');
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
        <button onClick={() => setActiveTab('add')} className={`px-4 py-2 rounded-xl text-sm font-bold ${activeTab === 'add' ? 'bg-red-600 text-white' : 'bg-white border'}`}>+ Tekli Fırsat/Ürün</button>
        <button onClick={() => setActiveTab('xml')} className={`px-4 py-2 rounded-xl text-sm font-bold ${activeTab === 'xml' ? 'bg-red-600 text-white' : 'bg-white border'}`}>XML Tedarikçileri ({feeds.length})</button>
        <button onClick={() => setActiveTab('products')} className={`px-4 py-2 rounded-xl text-sm font-bold ${activeTab === 'products' ? 'bg-red-600 text-white' : 'bg-white border'}`}>Ürünler ({products.length})</button>
        <button onClick={() => setActiveTab('orders')} className={`px-4 py-2 rounded-xl text-sm font-bold ${activeTab === 'orders' ? 'bg-red-600 text-white' : 'bg-white border'}`}>Siparişler ({orders.length})</button>
      </div>

      {status && <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl font-semibold text-sm">{status}</div>}

      {activeTab === 'add' && (
        <form onSubmit={handleSingleSubmit} className="bg-white p-6 rounded-2xl shadow-sm border space-y-4">
          <h2 className="text-lg font-bold">Yeni Fırsat veya Stoklu Ürün Ekle</h2>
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
            <input placeholder="Kategori (Elektronik, Kozmetik vb.)" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="p-2.5 border rounded-xl" />
            {form.product_type === 'DROPSHIPPING' && (
              <input type="number" placeholder="Stok Adedi" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="p-2.5 border rounded-xl" />
            )}
          </div>
          <textarea placeholder="Ürün Açıklaması (Detay sayfasında görünür)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full p-2.5 border rounded-xl" rows={3} />
          {form.product_type === 'AFFILIATE' && (
            <input required placeholder="Affiliate Yönlendirme Linki (https://...)" value={form.affiliate_url} onChange={(e) => setForm({ ...form, affiliate_url: e.target.value })} className="w-full p-2.5 border rounded-xl" />
          )}
          <button type="submit" className="w-full bg-red-600 text-white py-3 rounded-xl font-bold hover:bg-red-700">Ürünü Yayına Al</button>
        </form>
      )}

      {activeTab === 'xml' && (
        <div className="space-y-6">
          <form onSubmit={handleAddFeed} className="bg-white p-6 rounded-2xl shadow-sm border space-y-4">
            <h2 className="text-lg font-bold">Yeni XML Tedarikçisi Ekle (Her Gün Otomatik Güncellenir)</h2>
            <input required placeholder="Tedarikçi Adı (Örn: Moda Toptan)" value={feedForm.supplierName} onChange={(e) => setFeedForm({ ...feedForm, supplierName: e.target.value })} className="w-full p-2.5 border rounded-xl" />
            <input required placeholder="XML Linki (https://...)" value={feedForm.xmlUrl} onChange={(e) => setFeedForm({ ...feedForm, xmlUrl: e.target.value })} className="w-full p-2.5 border rounded-xl" />
            <div>
              <label className="block text-xs font-bold mb-1">Kâr Marjı (%)</label>
              <input required type="number" value={feedForm.profitMargin} onChange={(e) => setFeedForm({ ...feedForm, profitMargin: e.target.value })} className="w-full p-2.5 border rounded-xl" />
            </div>
            <button type="submit" className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700">Kaydet ve Ürünleri Çek</button>
          </form>

          <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold">Kayıtlı XML Tedarikçileri</h3>
              <button onClick={handleSyncAll} className="bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-slate-800">Tümünü Şimdi Güncelle</button>
            </div>
            {feeds.map((f) => (
              <div key={f.id} className="p-3 border rounded-xl flex justify-between items-center">
                <div>
                  <p className="font-bold text-sm">{f.supplier_name} (%{f.profit_margin} kâr)</p>
                  <p className="text-xs text-slate-500 truncate max-w-md">{f.xml_url}</p>
                </div>
                <button onClick={() => handleDelete(f.id, 'xml_feeds')} className="text-red-600 text-xs font-bold">Sil</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'products' && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border divide-y">
          {products.map((p) => (
            <div key={p.id} className="py-3 flex justify-between items-center gap-4">
              <div>
                <p className="font-bold text-sm">{p.title}</p>
                <p className="text-xs text-slate-500">{p.product_type} • {p.price} ₺ • Stok: {p.stock}</p>
              </div>
              <button onClick={() => handleDelete(p.id, 'products')} className="bg-red-50 text-red-600 px-3 py-1.5 rounded-lg text-xs font-bold">Sil</button>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-4">
          <h2 className="text-lg font-bold">Gelen Siparişler</h2>
          {orders.length === 0 ? <p className="text-sm text-slate-500">Henüz sipariş yok.</p> : orders.map((o) => (
            <div key={o.id} className="p-4 border rounded-xl space-y-1 text-sm">
              <div className="flex justify-between font-bold">
                <span>{o.merchant_oid} — {o.customer_name}</span>
                <span className="text-red-600">{o.total_amount} ₺ ({o.status})</span>
              </div>
              <p className="text-xs text-slate-600">Tel: {o.customer_phone} • E-posta: {o.customer_email}</p>
              <p className="text-xs text-slate-600">Adres: {o.shipping_address}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
