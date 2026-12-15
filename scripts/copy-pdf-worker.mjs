import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const source = resolve(process.cwd(), "node_modules/pdfjs-dist/build/pdf.worker.min.mjs");
const destination = resolve(process.cwd(), "public/pdf.worker.min.mjs");

if (!existsSync(source)) {
  console.warn("[copy-pdf-worker] pdf.worker.min.mjs not found at:", source);
  process.exit(0);
}

mkdirSync(dirname(destination), { recursive: true });
copyFileSync(source, destination);
console.log("[copy-pdf-worker] Copied worker to public/pdf.worker.min.mjs");
