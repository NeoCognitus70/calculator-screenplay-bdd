// Drift + self-containment gate for the static API reference (CAL-21 /
// LAND-09C / CAL-26). Runs on plain Node against built `dist/`. Fails (exit 1)
// if the generated reference drifts from the committed contract, contains a
// fabricated example, breaks any local schema `$ref` anchor, is
// non-deterministic, pulls external assets, or would call documented endpoints.
//
// Run via `npm run check:api-docs` (builds first) or directly after a build.
// Optional CLI flag: `--input-dir <dir>` validates emitted artefacts on disk.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildApiDocsArtefacts,
  ILLUSTRATIVE_CALCULATION_REQUEST,
  OPENAPI_JSON_FILENAME,
} from '../dist/apidocs/generateApiDocs.js';
import { calculate } from '../dist/calculatorDomain.js';
import { openApiDocument } from '../dist/openApiDocument.js';

function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function schemaAnchor(name) {
  return `schema-${name.replace(/[^A-Za-z0-9_-]/g, '-')}`;
}

function collectLocalSchemaRefs(node, found = new Set()) {
  if (!node || typeof node !== 'object') return found;
  if (Array.isArray(node)) {
    for (const item of node) collectLocalSchemaRefs(item, found);
    return found;
  }
  const prefix = '#/components/schemas/';
  for (const [key, value] of Object.entries(node)) {
    if (key === '$ref' && typeof value === 'string' && value.startsWith(prefix)) {
      found.add(value.slice(prefix.length));
    } else {
      collectLocalSchemaRefs(value, found);
    }
  }
  return found;
}

/**
 * Pure fail-closed validator for generated API documentation artefacts.
 *
 * @param {{
 *   artefacts: { indexHtml: unknown, openapiJson: unknown },
 *   secondArtefacts?: { indexHtml: unknown, openapiJson: unknown },
 *   document: Record<string, any>,
 *   expectedResponse: { result: number, expression: string },
 * }} input
 */
export function checkApiDocs({
  artefacts,
  secondArtefacts = artefacts,
  document,
  expectedResponse,
}) {
  const problems = [];
  const check = (ok, message) => {
    if (!ok) problems.push(message);
  };

  if (!artefacts || typeof artefacts !== 'object') {
    return { ok: false, problems: ['artefacts object is missing'] };
  }

  const html = typeof artefacts.indexHtml === 'string' ? artefacts.indexHtml : '';
  const openapiJson = typeof artefacts.openapiJson === 'string' ? artefacts.openapiJson : '';

  check(html.trim().length > 0, 'index.html must be non-empty');
  check(openapiJson.trim().length > 0, 'openapi.json must be non-empty');

  // Determinism: same source -> identical bytes.
  check(
    artefacts.indexHtml === secondArtefacts?.indexHtml,
    'index.html is not byte-stable across runs',
  );
  check(
    artefacts.openapiJson === secondArtefacts?.openapiJson,
    'openapi.json is not byte-stable across runs',
  );

  // The emitted contract must deep-equal the source the server serves verbatim.
  let parsed;
  try {
    parsed = JSON.parse(openapiJson);
  } catch (error) {
    problems.push(`openapi.json is not valid JSON: ${error.message}`);
  }
  if (parsed) {
    check(
      JSON.stringify(parsed) === JSON.stringify(document),
      'openapi.json does not deep-equal src/openApiDocument.ts (drift)',
    );
  }

  // Content coverage: every path, operation, response code and schema (with each
  // property) in the contract must appear in the rendered reference.
  for (const [path, item] of Object.entries(document?.paths ?? {})) {
    check(html.includes(path), `reference is missing path ${path}`);
    for (const [method, op] of Object.entries(item ?? {})) {
      check(
        html.includes(method.toUpperCase()),
        `reference is missing method ${method.toUpperCase()} for ${path}`,
      );
      for (const code of Object.keys(op?.responses ?? {})) {
        check(
          html.includes(`>${code}<`),
          `reference is missing response ${code} for ${method} ${path}`,
        );
      }
    }
  }
  for (const [name, schema] of Object.entries(document?.components?.schemas ?? {})) {
    check(html.includes(name), `reference is missing schema ${name}`);
    for (const propName of Object.keys(schema?.properties ?? {})) {
      check(html.includes(propName), `reference is missing property ${propName} of schema ${name}`);
    }
  }

  // Every local #/components/schemas/* $ref must resolve to a rendered id="schema-*" anchor.
  const referencedSchemas = collectLocalSchemaRefs(document);
  for (const schemaName of referencedSchemas) {
    const anchor = schemaAnchor(schemaName);
    check(
      Boolean(document?.components?.schemas?.[schemaName]),
      `document $ref #/components/schemas/${schemaName} has no matching schema definition`,
    );
    check(
      html.includes(`id="${anchor}"`),
      `reference is missing anchor id="${anchor}" for $ref #/components/schemas/${schemaName}`,
    );
    check(
      html.includes(`href="#${anchor}"`),
      `reference is missing link href="#${anchor}" for $ref #/components/schemas/${schemaName}`,
    );
  }

  // Domain-derived illustrative example (R-02): must match calculatorDomain.ts
  // output and never revert to the fabricated "2 add 3" expression.
  if (document?.paths?.['/api/calculations']?.post) {
    check(
      !html.includes('2 add 3'),
      'reference contains fabricated illustrative expression "2 add 3"',
    );
    check(
      typeof expectedResponse?.expression === 'string' &&
        html.includes(expectedResponse.expression),
      `reference is missing domain-derived expression "${expectedResponse?.expression ?? ''}"`,
    );
    const escapedExpectedJson = escapeHtml(JSON.stringify(expectedResponse, null, 2));
    check(
      html.includes(escapedExpectedJson),
      'reference illustrative response JSON does not match domain calculate() output',
    );
  }

  // Self-containment: no external URLs, no asset src, no runtime calls. The only
  // links are the relative openapi.json and in-page schema anchors.
  check(!/https?:\/\//.test(html), 'reference must not reference any external http(s):// URL');
  check(!/\bsrc=/.test(html), 'reference must not load external assets (src=)');
  check(
    !/\bfetch\s*\(|XMLHttpRequest|EventSource|new\s+WebSocket/.test(html),
    'reference must not call the documented endpoints (no fetch/XHR/WebSocket)',
  );
  check(html.includes(OPENAPI_JSON_FILENAME), 'reference must expose the raw openapi.json');

  return {
    ok: problems.length === 0,
    problems,
    byteLength: Buffer.byteLength(html, 'utf8'),
  };
}

function main(argv = process.argv.slice(2)) {
  let inputDir;
  let openApiPath;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--input-dir' && argv[index + 1]) {
      inputDir = resolve(argv[++index]);
    } else if (arg === '--openapi' && argv[index + 1]) {
      openApiPath = resolve(argv[++index]);
    } else {
      throw new Error(`Unknown or incomplete argument: ${arg}`);
    }
  }

  const document = openApiPath ? JSON.parse(readFileSync(openApiPath, 'utf8')) : openApiDocument;
  const expectedResponse = calculate(ILLUSTRATIVE_CALCULATION_REQUEST);

  let first;
  let second;
  if (inputDir) {
    const htmlPath = resolve(inputDir, 'index.html');
    const jsonPath = resolve(inputDir, OPENAPI_JSON_FILENAME);
    if (!existsSync(htmlPath) || !existsSync(jsonPath)) {
      console.error('check-api-docs: FAIL');
      if (!existsSync(htmlPath)) console.error(`  - missing index.html at ${htmlPath}`);
      if (!existsSync(jsonPath)) console.error(`  - missing ${OPENAPI_JSON_FILENAME} at ${jsonPath}`);
      process.exit(1);
    }
    first = {
      indexHtml: readFileSync(htmlPath, 'utf8'),
      openapiJson: readFileSync(jsonPath, 'utf8'),
    };
    second = first;
  } else {
    first = buildApiDocsArtefacts();
    second = buildApiDocsArtefacts();
  }

  const result = checkApiDocs({
    artefacts: first,
    secondArtefacts: second,
    document,
    expectedResponse,
  });

  if (!result.ok) {
    console.error('check-api-docs: FAIL');
    for (const problem of result.problems) console.error(`  - ${problem}`);
    process.exit(1);
  }

  console.log(
    `check-api-docs: PASS (deterministic, contract-faithful, self-contained; ${result.byteLength} bytes)`,
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(`check-api-docs: FAIL\n  - ${error.message}`);
    process.exit(1);
  }
}
