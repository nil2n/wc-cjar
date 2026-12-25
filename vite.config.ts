import { resolve } from 'node:path';
import { defineConfig } from 'vite-plus';

export default defineConfig({
  base: '/wc-cjar/',
  build: {
    outDir: 'dist-site',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: resolve(import.meta.dirname, 'index.html'),
        reference: resolve(import.meta.dirname, 'reference.html'),
        'test-standard': resolve(import.meta.dirname, 'test-standard.html'),
        'test-cookie': resolve(import.meta.dirname, 'test-cookie.html'),
        'test-banner': resolve(import.meta.dirname, 'test-banner.html'),
        'policy-sample': resolve(import.meta.dirname, 'policy-sample.html'),
        'policy-sample-compact': resolve(import.meta.dirname, 'policy-sample-compact.html'),
        'demo/embed-demo': resolve(import.meta.dirname, 'demo/embed-demo.html'),
      },
    },
  },
  server: {
    headers: {
      'Cache-Control': 'no-store',
    },
  },
  fmt: {
    ignorePatterns: ['dist/**', 'dist-site/**'],
    singleQuote: true,
    semi: true,
    sortPackageJson: true,
  },
  lint: {
    ignorePatterns: ['dist/**', 'dist-site/**'],
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },
  test: {
    environment: 'happy-dom',
    include: ['src/**/*.test.ts'],
  },
  pack: [
    {
      entry: {
        cjar: 'src/index.ts',
      },
      format: ['esm', 'iife'],
      globalName: 'Cjar',
      dts: true,
      minify: true,
      sourcemap: true,
      clean: true,
      platform: 'browser',
    },
    {
      entry: {
        'cjar-banner': 'src/banner.ts',
      },
      format: ['esm', 'iife'],
      globalName: 'Cjar',
      dts: true,
      minify: true,
      sourcemap: true,
      clean: false,
      platform: 'browser',
    },
  ],
});
