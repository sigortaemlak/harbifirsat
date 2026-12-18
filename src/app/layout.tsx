import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HarbiFırsat | Türkiye'nin En Sıcak İndirim ve Fırsat Vitrini",
  description: "Stoklu mağaza ürünleri ve pazaryeri fırsatları tek adreste.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body className="antialiased bg-gray-50 text-gray-900">
        {children}
      </body>
    </html>
  );
}
