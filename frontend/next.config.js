/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Use a project-local folder for Next output to avoid chunk 404 issues.
  distDir: '.next-dev',
  // OneDrive can fail on recursive delete/readlink during startup.
  // We clean cache via npm predev instead.
  cleanDistDir: false,
  webpack: (config, { dev }) => {
    if (dev) {
      // Prevent EPERM rename warnings on OneDrive by avoiding filesystem cache writes.
      config.cache = { type: 'memory' };
    }
    return config;
  }
};

module.exports = nextConfig;
