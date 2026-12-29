import { GUIDES } from '@/lib/guides';

export default function GuidesPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200">
          <a href="/" className="font-black text-xl">harbi<span className="text-red-600">fırsat</span></a>
          <a href="/" className="text-xs font-bold text-red-600">← Ana Vitrine Dön</a>
        </div>
        <h1 className="text-2xl font-black">📖 Alışveriş Rehberi & Karşılaştırma</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {GUIDES.map((g) => (
            <a key={g.slug} href={`/rehber/${g.slug}`} className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-red-500 space-y-2">
              <span className="text-[11px] font-extrabold text-red-600 bg-red-50 px-2.5 py-0.5 rounded-full">{g.cat}</span>
              <h2 className="text-lg font-black">{g.title}</h2>
              <p className="text-xs text-slate-600">{g.tip}</p>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
