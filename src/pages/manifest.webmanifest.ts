import type { APIRoute } from 'astro';
import { withBase } from '../utils/paths';

export const GET: APIRoute = () => {
  const manifest = {
    name: '人物志 — 深度人物传记百科',
    short_name: '人物志',
    description: '以权威传记与公开史料为准绳的纸质出版物风人物传记阅读器',
    start_url: withBase('/'),
    scope: withBase('/'),
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#F7F5F0',
    theme_color: '#FFFFFF',
    lang: 'zh-CN',
    icons: [
      {
        src: withBase('/favicon.svg'),
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };

  return new Response(JSON.stringify(manifest, null, 2), {
    headers: {
      'Content-Type': 'application/manifest+json; charset=utf-8',
    },
  });
};
