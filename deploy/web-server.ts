import path from 'node:path';

const distDir = path.resolve(import.meta.dir, 'dist');
const indexFile = Bun.file(path.join(distDir, 'index.html'));
const port = Number(process.env.PORT ?? 3000);

Bun.serve({
  port,
  async fetch(req) {
    const url = new URL(req.url);
    const pathname = decodeURIComponent(url.pathname);
    const filePath = path.resolve(distDir, `.${pathname}`);

    if (filePath.startsWith(`${distDir}${path.sep}`)) {
      const file = Bun.file(filePath);
      if (await file.exists()) {
        const headers = pathname.startsWith('/assets/')
          ? { 'Cache-Control': 'public, max-age=31536000, immutable' }
          : undefined;
        return new Response(file, { headers });
      }
    }

    return new Response(indexFile, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  },
});

console.log(`Web server listening on http://0.0.0.0:${port}`);
