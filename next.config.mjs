/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  async redirects() {
    return [
      { source: "/dashboard", destination: "/removal", permanent: false },
      { source: "/exposure", destination: "/breaches", permanent: false },
    ];
  },
};

export default nextConfig;
