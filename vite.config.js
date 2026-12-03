import { defineConfig } from 'vite';
const csp = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'";
export default defineConfig(({ command }) => ({
  base: './',
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
  build: { sourcemap: false },
  plugins: [{ name: 'production-content-policy', transformIndexHtml(html) {
    return command === 'build' ? html.replace('<!-- production-policy -->', `<meta http-equiv="Content-Security-Policy" content="${csp}">`) : html;
  }}]
}));
