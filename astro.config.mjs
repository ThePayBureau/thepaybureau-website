// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Static output: every page is rendered to HTML at build time.
export default defineConfig({
  site: 'https://www.bureauflow.co.uk',
  integrations: [sitemap()],
  build: { format: 'directory' },
  compressHTML: true,
  // Preserve old URLs
  redirects: {
    '/pro': '/pricing',
  },
});
