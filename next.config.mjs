/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  images: {
    unoptimized: true,
  },
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.externals = config.externals || [];
      config.externals.push(({ request }, callback) => {
        if (request === 'node:sqlite') {
          return callback(null, 'commonjs node:sqlite');
        }
        return callback();
      });
    }
    return config;
  },
};

export default nextConfig;
