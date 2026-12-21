import { defineConfig } from 'astro/config';

// Explicit alternate build; not included in normal app routes or dist.
export default defineConfig({
  srcDir: './qualification/voice-entry/src',
  publicDir: './qualification/voice-entry/empty-public',
  outDir: './node_modules/.cache/ghc-voice-entry-qualification',
  cacheDir: './node_modules/.cache/ghc-voice-entry-astro',
  output: 'static',
  build: { inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
});
