import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import mermaid from 'astro-mermaid';
import {foundationSidebar} from './src/data/foundation-sidebar.mjs';

const foundationStructuredData = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'GoHackersCloud Foundation',
  url: 'https://foundation.gohackerscloud.com/',
  description: 'Free practical learning in Cloud, Cybersecurity, AI, DevOps and Enterprise IT.',
  publisher: {
    '@type': 'Organization',
    name: 'GoHackersCloud',
    url: 'https://gohackerscloud.com/',
  },
});

export default defineConfig({
  site: 'https://foundation.gohackerscloud.com',

  markdown: {
    syntaxHighlight: {
      type: 'shiki',
      excludeLangs: ['mermaid'],
    },
  },
  integrations: [
    mermaid({theme: 'neutral',autoTheme: true,enableLog: false}),
    starlight({
      title: 'GoHackersCloud Foundation',

      head: [
        { tag: 'link', attrs: { rel: 'sitemap', href: '/sitemap-index.xml' } },
        { tag: 'script', attrs: { type: 'application/ld+json' }, content: foundationStructuredData },
      ],

      description:
        'Free practical learning in Cloud, Cybersecurity, AI, DevOps and Enterprise IT.',

      logo: {
        light: './src/assets/branding/logo-light.svg',
        dark: './src/assets/branding/logo-dark.svg',
        replacesTitle: true,
      },

      favicon: '/favicon.svg',

      social: [
        {
          icon: 'github',
          label: 'GoHackersCloud on GitHub',
          href: 'https://github.com/go-hackerscloud',
        },
      ],

      customCss: [
        './src/styles/common.css',
        './src/styles/components.css',
        './src/styles/foundation.css',
        './src/styles/landing-layout.css',
      ],

      sidebar: foundationSidebar,
    }),
  ],
});