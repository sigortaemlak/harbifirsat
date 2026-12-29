import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'HarbiFırsat — Gerçek İndirimin Adresi',
    short_name: 'HarbiFırsat',
    description: 'Doğrulanmış en sıcak indirimler, hatalı fiyatlar ve resmi mağaza kampanyaları.',
    start_url: '/',
    display: 'standalone',
    background_color: '#F8FAFC',
    theme_color: '#DC2626',
    icons: [
      { src: '/logo.png', sizes: '192x192', type: 'image/png' },
      { src: '/logo.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
