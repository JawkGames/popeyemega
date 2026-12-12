import { defineConfig } from 'vite';

// base: './' -> build çıktısı (dist/) herhangi bir klasörden / sunucudan açılabilsin.
export default defineConfig({
    base: './',
    build: {
        chunkSizeWarningLimit: 2000
    }
});
