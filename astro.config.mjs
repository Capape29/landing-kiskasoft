import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import { loadEnv } from 'vite';

// Astro estático no ejecuta las Functions de Vercel durante el desarrollo.
const contactoLocal = {
  name: 'contacto-local',
  configureServer(server) {
    const env = loadEnv(server.config.mode, process.cwd(), ['CONTACT_', 'RESEND_']);
    server.middlewares.use(async (req, res, next) => {
      if (req.url !== '/api/contacto') return next();
      try {
        const url = new URL(req.url, 'http://' + req.headers.host);
        const request = new Request(url, {
          method: req.method,
          headers: req.headers,
          ...(req.method === 'POST' && { body: req, duplex: 'half' }),
        });
        // Vite invalida la función y su plantilla cuando se editan en desarrollo.
        const { contacto } = await server.ssrLoadModule('/api/contacto.js');
        const result = await contacto(request, env);
        res.writeHead(result.status, Object.fromEntries(result.headers));
        res.end(await result.text());
      } catch {
        res.writeHead(400).end();
      }
    });
  },
};
// https://astro.build/config
export default defineConfig({
  site: 'https://kiskasoft.com',
  markdown: { syntaxHighlight: false },
  security: {
    csp: {
      directives: [
        "default-src 'self'", "object-src 'none'", "base-uri 'none'",
        "form-action 'self'", "font-src 'self' https://fonts.gstatic.com",
        "img-src 'self' data:",
      ],
      styleDirective: { resources: ["'self'", 'https://fonts.googleapis.com'] },
    },
  },
  vite: {
    plugins: [tailwindcss(), contactoLocal]
  }
});
