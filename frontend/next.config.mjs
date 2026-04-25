/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1',
    NEXT_PUBLIC_WS_URL: process.env.NEXT_PUBLIC_WS_URL ?? 'http://localhost:4000',
  },
  images: {
    remotePatterns: [],
  },
  async redirects() {
    return [
      { source: '/ai-monitor', destination: '/ai-agent/anomaly', permanent: false },
      { source: '/ai-monitor/:path*', destination: '/ai-agent/anomaly', permanent: false },
      { source: '/reports', destination: '/kpi/dashboard', permanent: false },
      { source: '/users', destination: '/admin/users', permanent: false },
      { source: '/settings', destination: '/admin/system', permanent: false },
    ];
  },
};

export default nextConfig;
