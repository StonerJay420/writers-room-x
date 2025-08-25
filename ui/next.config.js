/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  output: 'standalone', // Optimized for DigitalOcean App Platform
  images: {
    unoptimized: true,
  },
  env: {
    API_BASE: process.env.API_BASE || 'http://localhost:8080',
  },
  // Enable for DigitalOcean App Platform
  experimental: {
    outputFileTracingRoot: __dirname,
  },
};

export default nextConfig;