import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base dinamica: em desenvolvimento (vite serve) usa '/', em build usa o
// subpath do GitHub Pages. Se o nome do repositorio mudar, atualize o valor
// do build abaixo para '/<nome-do-repo>/'.
export default defineConfig(({ command }) => ({
  base: command === 'serve' ? '/' : '/amenm/',
  plugins: [react()],
  build: {
    // jsPDF carrega html2canvas e dompurify mesmo quando usamos so a API de
    // texto. Isso sobe o bundle para ~570KB. Separamos num chunk proprio para
    // nao bloquear o carregamento inicial da aplicacao.
    rollupOptions: {
      output: {
        manualChunks: {
          jspdf: ['jspdf'],
        },
      },
    },
    chunkSizeWarningLimit: 700,
  },
}))
