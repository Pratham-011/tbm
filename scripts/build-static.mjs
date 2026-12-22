// Builds a plain static copy of the site into dist/ (for Render Static Site or any static host).
// No dependencies: run with `node scripts/build-static.mjs` (or `npm run build:static`).
import { cpSync, mkdirSync, rmSync, copyFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const out = join(root, "dist");

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

// Everything in public/ (assets, favicon, etc.) is served from the site root.
cpSync(join(root, "public"), out, { recursive: true });

// Home page.
copyFileSync(join(root, "pages/index.html"), join(out, "index.html"));

// Each sub-page as both /name/index.html and /name.html, so /name, /name/ and /name.html all work.
for (const page of ["about", "work", "education", "blog", "contact"]) {
  const src = join(root, "pages", `${page}.html`);
  mkdirSync(join(out, page), { recursive: true });
  copyFileSync(src, join(out, page, "index.html"));
  copyFileSync(src, join(out, `${page}.html`));
}

console.log("Static site written to dist/");
