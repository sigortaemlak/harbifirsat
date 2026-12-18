import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HarbiFırsat | Türkiye'nin En Sıcak İndirim ve Fırsat Vitrini",
  description: "Stoklu mağaza ürünleri ve pazaryeri fırsatları tek adreste.",
  icons: {
    icon: "/logo.png",
    apple: "/logo.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr">
      <head>
        <script dangerouslySetInnerHTML={{ __html: `var s=document.createElement('script');s.src='https://'+'cdn'+'.tailwindcss.com';document.head.appendChild(s);` }} />

      </head>
      <body className="antialiased bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
