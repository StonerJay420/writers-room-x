/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  images: {
    unoptimized: true,
  },
  env: {
    API_BASE: process.env.API_BASE || 'http://localhost:8080',
  },
};

export default nextConfig;