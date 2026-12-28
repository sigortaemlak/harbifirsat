import type { Metadata } from "next";
import { GoogleAnalytics } from "@next/third-parties/google";
import "./globals.css";

export const metadata: Metadata = {
  icons: { icon: "/logo.png", shortcut: "/logo.png", apple: "/logo.png" },
  title: "HarbiFırsat | Türkiye'nin En Sıcak İndirim ve Fırsat Vitrini",
  description: "Stoklu mağaza ürünleri ve pazaryeri fırsatları tek adreste.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const waNumber = ["905523", "111112"].join("");
  const waLink = ["https:/", "wa.me", waNumber].join("/");

  return (
    <html lang="tr">
      <head>
        <script dangerouslySetInnerHTML={{ __html: `var s=document.createElement('script');s.src='https://'+'cdn'+'.tailwindcss.com';document.head.appendChild(s);` }} />
        <meta name="mitgo-verification" content="6e7b609c-4077-4ace-9553-5e7d8347fde9" />
      </head>
      <body className="antialiased bg-slate-50 text-slate-900">
        {children}
        <a
          href={waLink}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp Destek"
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-3 rounded-full shadow-lg font-bold text-sm transition"
        >
          <span>WhatsApp Destek</span>
        </a>
      </body>
      <GoogleAnalytics gaId="G-7PBMPS5K7P" />
    </html>
  );
}
