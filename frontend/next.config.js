/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '',
        pathname: '/wp-content/uploads/**',
      },
      {
        protocol: 'https',
        hostname: '*.woocommerce.com',
        pathname: '/**',
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: '/api/wc/:path*',
        destination: `${process.env.NEXT_PUBLIC_WORDPRESS_URL}/wp-json/wc/v3/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;
