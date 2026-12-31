import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://wy-data-30.github.io',
  base: '/renwuzhi',
  output: 'static',
  markdown: {
    shikiConfig: {
      theme: 'github-dark',
    },
  },
});
