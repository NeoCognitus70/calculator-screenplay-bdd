// Writes the static API reference (CAL-21 / landing LAND-09C) to disk for
// GitHub Pages. Runs on plain Node against built `dist/` (no ts-node/tsx, no new
// dependency). Build first (`npm run build`) or use `npm run docs:api`.
//
// Usage: node scripts/generate-api-docs.mjs [outDir]   (default: docs-site)
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildApiDocsArtefacts, OPENAPI_JSON_FILENAME } from '../dist/apidocs/generateApiDocs.js';

/**
 * Writes the static API reference (`index.html` and `openapi.json`) to `outDir`.
 *
 * @param {string} outDir
 */
export function writeApiDocs(outDir) {
  const resolvedOutDir = resolve(outDir);
  const { indexHtml, openapiJson } = buildApiDocsArtefacts();

  mkdirSync(resolvedOutDir, { recursive: true });
  writeFileSync(resolve(resolvedOutDir, 'index.html'), indexHtml, 'utf8');
  writeFileSync(resolve(resolvedOutDir, OPENAPI_JSON_FILENAME), openapiJson, 'utf8');

  return {
    outDir: resolvedOutDir,
    htmlBytes: Buffer.byteLength(indexHtml, 'utf8'),
    jsonBytes: Buffer.byteLength(openapiJson, 'utf8'),
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const outDir = resolve(process.cwd(), process.argv[2] ?? 'docs-site');
    const written = writeApiDocs(outDir);
    console.log(
      `api-docs: wrote ${written.outDir}/index.html (${written.htmlBytes} bytes) ` +
        `and ${written.outDir}/${OPENAPI_JSON_FILENAME} (${written.jsonBytes} bytes)`,
    );
  } catch (error) {
    console.error(`api-docs: FAIL — ${error.message}`);
    process.exit(1);
  }
}
