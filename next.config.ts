import type { NextConfig } from "next";
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  output: 'standalone',
};

console.log("--- KLAARO BUILD: CONFIG LOADED v1.3.3 ---");

export default withNextIntl(nextConfig);
