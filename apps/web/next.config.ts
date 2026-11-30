import type { NextConfig } from 'next';

// STATIC_EXPORT=1 builds the self-contained prototype (plain files, hash routing).
// Without it, the app runs on Vercel with real URLs and server-rendered listing metadata.
const staticExport = process.env.STATIC_EXPORT === '1';

const config: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@atrium/tour-protocol'],
  ...(staticExport
    ? { output: 'export', images: { unoptimized: true }, assetPrefix: './' }
    : {
        env: { NEXT_PUBLIC_ROUTE_MODE: 'path' },
        async rewrites() {
          // 360° room photos are served from our own domain so the 3D engine can read them (CORS).
          return [{ source: '/pano/:id.jpg', destination: 'https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/:id.jpg' }];
        },
      }),
};

export default config;
