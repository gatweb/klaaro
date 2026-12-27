import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin();

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  // La démo lit ses factures d'exemple sur le disque : elles doivent suivre le build standalone.
  outputFileTracingIncludes: { '/api/demo/read': ['./public/demo/*.jpg'] },
};

console.log("--- KLAARO BUILD: CONFIG LOADED v1.3.3 ---");

export default withNextIntl(nextConfig);
