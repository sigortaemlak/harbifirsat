import { ArrowLeft, Building2, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';

export default function IletisimPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200 py-4 px-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <a href="/" className="flex items-center gap-2 text-sm font-bold text-slate-700 hover:text-red-600">
            <ArrowLeft className="w-4 h-4" /> Ana Sayfaya Dön
          </a>
          <a href="/" className="flex items-center gap-2">
            <img src="/logo.png" alt="HarbiFırsat" style={{ height: '38px', width: 'auto' }} />
            <span className="font-black text-lg">harbi<span className="text-red-600">fırsat</span></span>
          </a>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-12 space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-black text-slate-900">İletişim ve Firma Künyesi</h1>
          <p className="text-sm text-slate-500">
            6502 Sayılı Tüketicinin Korunması Hakkında Kanun ve Mesafeli Sözleşmeler Yönetmeliği uyarınca satıcı ve platform bilgileri.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 md:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
            <div className="flex items-start gap-3">
              <Building2 className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-slate-900">Ticari Unvan / İşletme Sahibi</p>
                <p className="text-slate-600">NAZLI KALIT </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-slate-900">Nilüfer V.D. 58936313930</p>
                <p className="text-slate-600">Nilüfer V.d. 58936313930</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-slate-900">Müşteri Hizmetleri & WhatsApp</p>
                <p className="text-slate-600">+90 552 311 11 12</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-slate-900">Kurumsal E-Posta</p>
                <p className="text-slate-600">destek@harbifirsat.com</p>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3 pt-4 border-t border-slate-100 text-sm">
            <MapPin className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-slate-900">Merkez / Tebligat Adresi</p>
              <p className="text-slate-600">ihsaniye Mah. Camii Sk. No:54A Nilüfer / BURSA 16130</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
