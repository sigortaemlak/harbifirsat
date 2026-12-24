import { Bot, ShieldCheck, Zap, Sparkles, ArrowLeft } from 'lucide-react';

export default function HakkimizdaPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200 py-4 px-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <a href="/" className="flex items-center gap-2 text-sm font-bold text-slate-700 hover:text-red-600">
            <ArrowLeft className="w-4 h-4" /> Ana Sayfaya Dön
          </a>
          <a href="/" className="flex items-center gap-2">
            <img src="/logo.png" alt="HarbiFırsat" style={{ height: '38px', width: 'auto' }} />
            <span className="font-black text-lg">harbi<span className="text-red-600">fırsat</span></span>
          </a>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-12 space-y-12">
        <section className="text-center space-y-4 max-w-3xl mx-auto">
          <span className="inline-flex items-center gap-1.5 bg-red-50 text-red-600 text-xs font-extrabold px-3.5 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5" /> HİBRİT E-TİCARET & AKILLI FIRSAT PLATFORMU
          </span>
          <h1 className="text-3xl md:text-5xl font-black tracking-tight text-slate-900">
            HarbiFırsat Nasıl Çalışır?
          </h1>
          <p className="text-slate-600 text-base md:text-lg leading-relaxed">
            <strong>harbifirsat.com</strong>, tüketicileri sahte indirimlerden korumak amacıyla kurulmuş; hem doğrudan stoklu mağaza ürünlerini hem de Türkiye&apos;nin önde gelen pazaryerlerindeki gerçek fiyat düşüşlerini tek çatı altında sunan yeni nesil alışveriş platformudur.
          </p>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <Bot className="w-8 h-8 text-red-600" />
            <h2 className="text-lg font-bold">Yapay Zekâ Destekli Tarama</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Dijital fırsat avcısı ajanlarımız tedarikçi kataloglarını ve kampanya akışlarını 7/24 analiz ederek yalnızca gerçek fiyat avantajı sunan ürünleri tespit eder.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <ShieldCheck className="w-8 h-8 text-emerald-600" />
            <h2 className="text-lg font-bold">İnsan Editör Onayı</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Sistem tarafından yakalanan her fırsat ve stoklu ürün, yayına alınmadan önce editör ekibimizin doğrulamasından geçer; kırık linkler ve tükenen stoklar anında temizlenir.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <Zap className="w-8 h-8 text-blue-600" />
            <h2 className="text-lg font-bold">Güvenli Alışveriş Deneyimi</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              HarbiFırsat stoklu ürünlerini 256-bit SSL korumalı altyapımızla doğrudan sipariş verebilir veya pazaryeri fırsatlarına tek tıkla güvenle ulaşabilirsiniz.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
