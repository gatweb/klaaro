import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin();

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
};

console.log("--- KLAARO BUILD: CONFIG LOADED v1.3.3 ---");

export default withNextIntl(nextConfig);
