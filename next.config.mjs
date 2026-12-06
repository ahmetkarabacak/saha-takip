import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Proje dizini dışında (OneDrive kökünde) başka bir lockfile bulunduğu için
  // Next.js "workspace root"u yanlış algılıyor ve production'da (next start)
  // dosya izleme/yol çözümlemesi bozuluyor (her sayfa 500 dönüyor). Kökü sabitle.
  outputFileTracingRoot: __dirname,
  images: { remotePatterns: [{ protocol: 'https', hostname: '**.supabase.co' }] },
  async headers() {
    return [
      {
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
    ];
  },
};
export default nextConfig;
