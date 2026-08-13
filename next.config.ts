/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "20mb", // Tinaasan natin papuntang 20MB
    },
  },
};

module.exports = nextConfig;
