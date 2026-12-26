import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import { VitePWA } from 'vite-plugin-pwa';

// https://vitejs.dev/config/
export default defineConfig({
  server: {
    // 저장하는 도중의 빈 파일을 읽어 화면이 통째로 비는 것을 막는다
    watch: { awaitWriteFinish: { stabilityThreshold: 100, pollInterval: 20 } },
    // 로그인 쿠키가 오가는 요청은 같은 주소로 보내 서버로 중계한다. 배포한 곳에서는 vercel.json이 한다
    proxy: {
      '/api/v1/auth': {
        target: `http://localhost:${process.env.MEOKU_API_PORT ?? 8080}`,
        changeOrigin: false,
      },
    },
  },
  plugins: [
    react({
      jsxImportSource: '@emotion/react',
      // @ts-expect-error: Unreachable code error
      babel: {
        plugins: ['@emotion/babel-plugin'],
      },
    }),
    VitePWA({
      registerType: 'autoUpdate',
      // 관리자만 쓰는 편집기를 이용자가 미리 받지 않게 한다
      workbox: { globIgnores: ['**/RichTextEditor-*'] },
      devOptions: {
        enabled: false,
      },
      manifest: {
        id: '/',
        name: '먹어요구내식당',
        short_name: 'meoku',
        start_url: '/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#000000',
        icons: [
          {
            src: 'icMain144.svg',
            sizes: '144x144',
            type: 'image/svg+xml',
            purpose: 'any',
          },
          {
            src: 'icMain192.svg',
            sizes: '192x192',
            type: 'image/svg+xml',
            purpose: 'any',
          },
          {
            src: 'icMain512.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
      },
    }),
  ],
});
