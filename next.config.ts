import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'i.ytimg.com', pathname: '/vi/**' },
      // Photos uploaded from the dashboard (Neon Object Storage, public bucket),
      // e.g. br-name-123.storage.c-2.us-east-2.aws.neon.tech. Any branch, so
      // preview deployments work too.
      { protocol: 'https', hostname: '*.storage.*.*.aws.neon.tech' },
    ],
  },
  // TV was folded into the Gallery; keep old links and shared video URLs working.
  redirects() {
    return [
      { source: '/tv', destination: '/gallery', permanent: true },
      { source: '/tv/:slug', destination: '/gallery/videos/:slug', permanent: true },
    ]
  },
}

export default nextConfig
