'use client';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';

export default function AdminPage() {
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState('');
  const [products, setProducts] = useState<any[]>([]);
  const [form, setForm] = useState({
    title: '', price: '', original_price: '', image_url: '',
    category: 'Elektronik', product_type: 'AFFILIATE', affiliate_url: '', description: ''
  });
  const [xmlData, setXmlData] = useState({ xmlUrl: '', profitMargin: '25' });

  const fetchProducts = async () => {
    const { data } = await supabase.from('products').select('*').order('created_at', { ascending: false });
    if (data) setProducts(data);
  };

  useEffect(() => {
    fetchProducts();
  }, []);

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
      setStatus('✅ Ürün başarıyla eklendi!');
      fetchProducts();
    } else {
      setStatus(`❌ Hata: ${data.error}`);
    }
  };

  const handleXmlImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('XML çekiliyor ve işleniyor, lütfen bekleyin...');
    const res = await fetch('/api/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'IMPORT_XML', ...xmlData, password }),
    });
    const data = await res.json();
    if (data.success) {
      setStatus(`✅ ${data.count} adet XML ürünü başarıyla aktarıldı!`);
      fetchProducts();
    } else {
      setStatus(`❌ Hata: ${data.error}`);
    }
  };

  const handleDelete = async (id: string) => {
    if (!password) {
      setStatus('❌ Silmek için önce yukarıya Admin Şifresini girin!');
      return;
    }
    const res = await fetch('/api/admin/products', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, password }),
    });
    const data = await res.json();
    if (data.success) {
      setStatus('🗑️ Ürün silindi.');
      fetchProducts();
    } else {
      setStatus(`❌ Hata: ${data.error}`);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-8 text-gray-800">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-orange-600">HarbiFırsat Yönetim Paneli</h1>
        <a href="/" className="text-sm text-blue-600 hover:underline">← Vitrine Dön</a>
      </div>

      <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
        <label className="block text-sm font-semibold mb-1">Admin Şifresi (.env.local içindeki)</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
          className="w-full p-2 border rounded bg-white" placeholder="Şifrenizi girin..." />
      </div>

      {status && <div className="p-3 bg-blue-50 border border-blue-200 rounded font-medium">{status}</div>}

      <form onSubmit={handleSingleSubmit} className="bg-white p-6 rounded-xl shadow border space-y-4">
        <h2 className="text-lg font-bold">1. Tekli Fırsat veya Ürün Ekle</h2>
        <select value={form.product_type} onChange={(e) => setForm({ ...form, product_type: e.target.value })}
          className="w-full p-2 border rounded">
          <option value="AFFILIATE">Affiliate Fırsat (Trendyol, Amazon vb. Yönlendirme)</option>
          <option value="DROPSHIPPING">Kendi Mağazam (Sepete Ekle / Doğrudan Satış)</option>
        </select>
        <input required placeholder="Ürün Başlığı" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full p-2 border rounded" />
        <div className="grid grid-cols-2 gap-4">
          <input required type="number" step="0.01" placeholder="Fırsat Fiyatı (TL)" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="p-2 border rounded" />
          <input type="number" step="0.01" placeholder="Üstü Çizili Eski Fiyat (TL)" value={form.original_price} onChange={(e) => setForm({ ...form, original_price: e.target.value })} className="p-2 border rounded" />
        </div>
        <input required placeholder="Ürün Görsel URL (Doğrudan .jpg/.webp resim adresi)" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} className="w-full p-2 border rounded" />
        <input placeholder="Kategori (Elektronik, Kozmetik, Ev Yaşam vb.)" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full p-2 border rounded" />
        {form.product_type === 'AFFILIATE' && (
          <input required placeholder="Affiliate Yönlendirme Linki (https://...)" value={form.affiliate_url} onChange={(e) => setForm({ ...form, affiliate_url: e.target.value })} className="w-full p-2 border rounded" />
        )}
        <button type="submit" className="w-full bg-orange-600 text-white py-2.5 rounded-lg font-bold hover:bg-orange-700">Ürünü Yayına Al</button>
      </form>

      <form onSubmit={handleXmlImport} className="bg-white p-6 rounded-xl shadow border space-y-4">
        <h2 className="text-lg font-bold">2. Toplu XML Tedarikçi Ürün Çekme</h2>
        <input required placeholder="Tedarikçi XML Linki (https://...)" value={xmlData.xmlUrl} onChange={(e) => setXmlData({ ...xmlData, xmlUrl: e.target.value })} className="w-full p-2 border rounded" />
        <div>
          <label className="block text-sm mb-1">Üzerine Eklenecek Kar Marjı (%)</label>
          <input required type="number" value={xmlData.profitMargin} onChange={(e) => setXmlData({ ...xmlData, profitMargin: e.target.value })} className="w-full p-2 border rounded" />
        </div>
        <button type="submit" className="w-full bg-emerald-600 text-white py-2.5 rounded-lg font-bold hover:bg-emerald-700">XML Ürünlerini Çek ve Güncelle</button>
      </form>

      {/* Mevcut Ürünler Listesi ve Silme */}
      <div className="bg-white p-6 rounded-xl shadow border space-y-4">
        <h2 className="text-lg font-bold">3. Yayındaki Ürünler ({products.length})</h2>
        {products.length === 0 ? (
          <p className="text-sm text-gray-500">Henüz ürün yok.</p>
        ) : (
          <div className="divide-y">
            {products.map((p) => (
              <div key={p.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-sm">{p.title}</p>
                  <p className="text-xs text-gray-500">{p.product_type} • {p.price} TL</p>
                </div>
                <button onClick={() => handleDelete(p.id)}
                  className="bg-red-100 text-red-700 hover:bg-red-600 hover:text-white px-3 py-1.5 rounded text-xs font-bold transition">
                  Sil
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
