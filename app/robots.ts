import type { MetadataRoute } from 'next';

function getBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXTAUTH_URL ||
    'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getBaseUrl();

  return {
    rules: {
      userAgent: '*',
      allow: [
        '/',
        '/dashboard',
        '/dashboard/planner',
        '/lacak-pesanan',
        '/syarat-ketentuan',
        '/kebijakan-privasi',
      ],
      disallow: ['/admin/', '/booster/', '/invoice/', '/pesanan-saya', '/api/'],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
