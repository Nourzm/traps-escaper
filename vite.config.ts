import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { devvit } from '@devvit/start/vite';

export default defineConfig({
  plugins: [react(), tailwind(), devvit()],
  build: {
    // Sounds always ship as files. Vite tucks files under 4 KB into the code
    // as data: URLs, and Reddit's app won't fetch those: the steps and the
    // button tap were silent on phones.
    assetsInlineLimit: (file) => (file.endsWith('.mp3') ? false : undefined),
  },
});
