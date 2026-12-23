/**
 * Responsibility: prove every contract/guard/build/audit script fails closed on
 * bad inputs (`CAL-C1`, `R-02`, `R-03`, `R-07`, `R-08`, `R-09`, `XPS-01` D6).
 *
 * Exercises both exported pure validation helpers and real Node CLI subprocess
 * exit codes against isolated temporary fixtures under `os.tmpdir()`.
 */
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { expect, test } from '@playwright/test';
import { buildApiDocsArtefacts } from '../src/apidocs/generateApiDocs.js';
import { calculate } from '../src/calculatorDomain.js';
import { openApiDocument } from '../src/openApiDocument.js';
import { outcomeFrom } from './calculatorFixtures.js';
import {
  createCalculatorBrowserScenario,
  createCalculatorRestScenario,
} from './screenplay/screenplayProviderGateway.js';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const providerPackageName = ['hand-baked', 'screenplay', 'pattern'].join('-');

function withTempDir<T>(prefix: string, body: (dir: string) => T): T {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  try {
    return body(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function runNodeScript(scriptRelPath: string, args: readonly string[] = []) {
  return spawnSync(process.execPath, [resolve(repoRoot, scriptRelPath), ...args], {
    cwd: repoRoot,
    encoding: 'utf8',
    shell: false,
  });
}

function createTempRepoCopy(dir: string, options: { includeNodeModulesProvider?: boolean } = {}): string {
  const copyPaths = [
    'package.json',
    'package-lock.json',
    'playwright.config.ts',
    'README.md',
    'src',
    'tests',
    'docs/adr',
    '.github/workflows',
  ];

  for (const relPath of copyPaths) {
    const source = resolve(repoRoot, relPath);
    const target = resolve(dir, relPath);
    mkdirSync(dirname(target), { recursive: true });
    cpSync(source, target, { recursive: true });
  }

  if (options.includeNodeModulesProvider) {
    const providerPkgDir = resolve(dir, 'node_modules/hand-baked-screenplay-pattern');
    mkdirSync(providerPkgDir, { recursive: true });
    writeFileSync(
      resolve(providerPkgDir, 'package.json'),
      JSON.stringify({ name: 'hand-baked-screenplay-pattern', version: '0.3.0' }, null, 2),
      'utf8',
    );
  }

  return dir;
}

function makeCleanAuditReport(
  overrides: Partial<Record<'info' | 'low' | 'moderate' | 'high' | 'critical' | 'total', number>> = {},
) {
  const vulnerabilities = {
    info: 0,
    low: 0,
    moderate: 0,
    high: 0,
    critical: 0,
    total: 0,
    ...overrides,
  };
  return JSON.stringify({
    auditReportVersion: 2,
    vulnerabilities: {},
    metadata: { vulnerabilities },
  });
}

/**
 * Validates workflow hardening invariants: SHA-pinned Actions, checkout
 * `persist-credentials: false`, explicit `timeout-minutes` per job, and
 * least-privilege permissions on `dependency-audit.yml`.
 */
export function validateWorkflowGovernance(workflowFilename: string, yamlText: string): string[] {
  const failures: string[] = [];
  const usesMatches = [...yamlText.matchAll(/^\s*-?\s*uses:\s*([^\s#]+)/gm)];

  for (const match of usesMatches) {
    const ref = match[1] ?? '';
    if (!/^[^@]+@[a-f0-9]{40}$/.test(ref)) {
      failures.push(`${workflowFilename}: action "${ref}" must be pinned to a 40-character commit SHA`);
    }
  }

  // Every actions/checkout step must disable persisted credentials.
  const checkoutBlocks = yamlText.split(/(?=\buses:\s*actions\/checkout@)/).slice(1);
  for (const block of checkoutBlocks) {
    const stepSlice = block.split(/\n\s+-\s+name:/)[0] ?? block;
    if (!/persist-credentials:\s*false/.test(stepSlice)) {
      failures.push(`${workflowFilename}: actions/checkout step must set persist-credentials: false`);
    }
  }

  // Every job under `jobs:` must declare an explicit `timeout-minutes:`.
  const jobsSection = yamlText.split(/^jobs:\s*$/m)[1] ?? '';
  const jobBlocks = jobsSection.split(/(?=^  [A-Za-z0-9_-]+:\s*$)/m).filter((chunk) => /^  [A-Za-z0-9_-]+:\s*$/m.test(chunk));
  if (jobBlocks.length === 0) {
    failures.push(`${workflowFilename}: no jobs found under jobs:`);
  }
  for (const block of jobBlocks) {
    const jobName = block.match(/^  ([A-Za-z0-9_-]+):/m)?.[1] ?? 'unknown';
    if (!/^\s+timeout-minutes:\s*\d+/m.test(block)) {
      failures.push(`${workflowFilename}: job "${jobName}" must declare timeout-minutes`);
    }
  }

  // Weekly dependency-audit workflow must hold contents: read only.
  if (workflowFilename === 'dependency-audit.yml') {
    if (/\b(?:pages|id-token|contents|packages|actions|security-events|statuses|issues|pull-requests):\s*write\b/.test(yamlText)) {
      failures.push(`${workflowFilename}: must not request any write permission`);
    }
    if (!/permissions:\s*\r?\n\s+contents:\s*read\b/.test(yamlText)) {
      failures.push(`${workflowFilename}: must declare permissions: { contents: read }`);
    }
  }

  return failures;
}

test.describe('BDD fixture profile isolation & outcome stack preservation (R-03, R-09)', () => {
  test('rejects cross-profile actor requests on split REST and browser scenarios', () => {
    const restScenario = createCalculatorRestScenario({
      description: 'REST isolation test',
      apiClient: {
        send: async () => ({ status: 200, headers: {}, body: {} }),
      },
    });
    expect(() => restScenario.actor('Ada', 'browser')).toThrow(/only allows the rest profile/i);

    const browserScenario = createCalculatorBrowserScenario({
      description: 'Browser isolation test',
      page: {} as never,
    });
    expect(() => browserScenario.actor('Ada', 'rest')).toThrow(/only allows the browser profile/i);
  });

  test('preserves testInfo.error.stack in failure outcomes', () => {
    const stack = 'Error: boom\n    at tests/calculatorSteps.ts:42:11';
    const outcome = outcomeFrom({
      status: 'failed',
      error: { message: 'boom', stack },
    });

    expect(outcome.status).toBe('failure');
    if (outcome.status === 'failure') {
      expect(outcome.error.message).toBe('boom');
      expect(outcome.error.stack).toBe(stack);
    }
  });
});

test.describe('scripts/check-api-docs.mjs negative controls (R-02, CAL-C1)', () => {
  test('passes on real buildApiDocsArtefacts() and rejects all 6 mutated failure modes', async () => {
    const mod = (await import(
      pathToFileURL(resolve(repoRoot, 'scripts/check-api-docs.mjs')).href
    )) as {
      checkApiDocs: (input: {
        artefacts: { indexHtml: unknown; openapiJson: unknown };
        secondArtefacts?: { indexHtml: unknown; openapiJson: unknown };
        document: unknown;
        expectedResponse: { result: number; expression: string };
      }) => { ok: boolean; problems: string[] };
    };

    const artefacts = buildApiDocsArtefacts();
    const expectedResponse = calculate({ leftOperand: 2, operator: 'add', rightOperand: 3 });

    const baseline = mod.checkApiDocs({
      artefacts,
      secondArtefacts: artefacts,
      document: openApiDocument,
      expectedResponse,
    });
    expect(baseline.ok).toBe(true);

    // 1. Fabricated "2 add 3" expression
    const fabricated = mod.checkApiDocs({
      artefacts: {
        ...artefacts,
        indexHtml: artefacts.indexHtml.replace('2 + 3 = 5', '2 add 3'),
      },
      document: openApiDocument,
      expectedResponse,
    });
    expect(fabricated.ok).toBe(false);
    expect(fabricated.problems.join('\n')).toContain('2 add 3');

    // 2. External CDN URL and src=
    const externalAsset = mod.checkApiDocs({
      artefacts: {
        ...artefacts,
        indexHtml: `${artefacts.indexHtml}<link rel="stylesheet" href="https://cdn.example/x.css"><script src="app.js"></script>`,
      },
      document: openApiDocument,
      expectedResponse,
    });
    expect(externalAsset.ok).toBe(false);
    expect(externalAsset.problems.join('\n')).toContain('external http(s)://');
    expect(externalAsset.problems.join('\n')).toContain('src=');

    // 3. Runtime fetch() call
    const liveCall = mod.checkApiDocs({
      artefacts: {
        ...artefacts,
        indexHtml: `${artefacts.indexHtml}<script>fetch('/api/calculations')</script>`,
      },
      document: openApiDocument,
      expectedResponse,
    });
    expect(liveCall.ok).toBe(false);
    expect(liveCall.problems.join('\n')).toContain('fetch/XHR/WebSocket');

    // 4. Broken #/components/schemas/MissingSchema $ref without matching anchor
    const brokenRefDoc = structuredClone(openApiDocument) as Record<string, unknown>;
    (
      (brokenRefDoc.paths as Record<string, Record<string, Record<string, Record<string, unknown>>>>)['/api/calculations']
        .post.responses as Record<string, { content: { 'application/json': { schema: { $ref: string } } } }>
    )['200'].content['application/json'].schema.$ref = '#/components/schemas/MissingSchema';
    const brokenRef = mod.checkApiDocs({
      artefacts,
      document: brokenRefDoc,
      expectedResponse,
    });
    expect(brokenRef.ok).toBe(false);
    expect(brokenRef.problems.join('\n')).toContain('MissingSchema');

    // 5. Non-deterministic bytes across runs
    const nonDeterministic = mod.checkApiDocs({
      artefacts,
      secondArtefacts: {
        ...artefacts,
        indexHtml: `${artefacts.indexHtml}<!-- drift -->`,
      },
      document: openApiDocument,
      expectedResponse,
    });
    expect(nonDeterministic.ok).toBe(false);
    expect(nonDeterministic.problems.join('\n')).toContain('not byte-stable');

    // 6. Invalid openapi.json
    const invalidJson = mod.checkApiDocs({
      artefacts: {
        ...artefacts,
        openapiJson: '{ not valid json',
      },
      document: openApiDocument,
      expectedResponse,
    });
    expect(invalidJson.ok).toBe(false);
    expect(invalidJson.problems.join('\n')).toContain('not valid JSON');

    // Subprocess exit-code proof against mutated temp directory
    withTempDir('cal-api-docs-neg-', (dir) => {
      writeFileSync(
        resolve(dir, 'index.html'),
        artefacts.indexHtml.replace('2 + 3 = 5', '2 add 3'),
        'utf8',
      );
      writeFileSync(resolve(dir, 'openapi.json'), artefacts.openapiJson, 'utf8');

      const proc = runNodeScript('scripts/check-api-docs.mjs', ['--input-dir', dir]);
      expect(proc.status).toBe(1);
      expect(proc.stderr).toContain('2 add 3');
    });
  });
});

test.describe('scripts/check-screenplay-boundary.mjs subprocess negative controls (CAL-C1, R-03, R-07)', () => {
  test('passes on the real repository and fails closed on every boundary violation', () => {
    const clean = runNodeScript('scripts/check-screenplay-boundary.mjs');
    expect(clean.status).toBe(0);

    // 1. Forbidden provider import in tests/calculatorTasks.ts
    withTempDir('cal-boundary-tasks-', (dir) => {
      createTempRepoCopy(dir);
      const tasksPath = resolve(dir, 'tests/calculatorTasks.ts');
      writeFileSync(
        tasksPath,
        `import { Actor } from '${providerPackageName}';\n${readFileSync(tasksPath, 'utf8')}`,
        'utf8',
      );
      const proc = runNodeScript('scripts/check-screenplay-boundary.mjs', [dir]);
      expect(proc.status).toBe(1);
      expect(proc.stderr).toContain('tests/calculatorTasks.ts');
    });

    // 2. Forbidden provider import in src/calculatorDomain.ts
    withTempDir('cal-boundary-src-', (dir) => {
      createTempRepoCopy(dir);
      const domainPath = resolve(dir, 'src/calculatorDomain.ts');
      writeFileSync(
        domainPath,
        `import { Stage } from '${providerPackageName}';\n${readFileSync(domainPath, 'utf8')}`,
        'utf8',
      );
      const proc = runNodeScript('scripts/check-screenplay-boundary.mjs', [dir]);
      expect(proc.status).toBe(1);
      expect(proc.stderr).toContain('src/calculatorDomain.ts');
    });

    // 3. process.env toggle in screenplayProviderGateway.ts
    withTempDir('cal-boundary-env-', (dir) => {
      createTempRepoCopy(dir);
      const gatewayPath = resolve(dir, 'tests/screenplay/screenplayProviderGateway.ts');
      writeFileSync(
        gatewayPath,
        `${readFileSync(gatewayPath, 'utf8')}\nconst toggle = process.env.PROVIDER;\n`,
        'utf8',
      );
      const proc = runNodeScript('scripts/check-screenplay-boundary.mjs', [dir]);
      expect(proc.status).toBe(1);
      expect(proc.stderr).toContain('environment runtime toggle');
    });

    // 4. PromiseNativeScreenplayProvider leaked into screenplayProviderGateway.ts
    withTempDir('cal-boundary-alt-', (dir) => {
      createTempRepoCopy(dir);
      const gatewayPath = resolve(dir, 'tests/screenplay/screenplayProviderGateway.ts');
      writeFileSync(
        gatewayPath,
        `${readFileSync(gatewayPath, 'utf8')}\n// PromiseNativeScreenplayProvider\n`,
        'utf8',
      );
      const proc = runNodeScript('scripts/check-screenplay-boundary.mjs', [dir]);
      expect(proc.status).toBe(1);
      expect(proc.stderr).toContain('alternate provider must not enter');
    });

    // 5. page fixture leaked into calculatorRestScenario in calculatorFixtures.ts
    withTempDir('cal-boundary-page-', (dir) => {
      createTempRepoCopy(dir);
      const fixturesPath = resolve(dir, 'tests/calculatorFixtures.ts');
      writeFileSync(
        fixturesPath,
        readFileSync(fixturesPath, 'utf8').replace(
          'calculatorRestScenario: async ({ request }',
          'calculatorRestScenario: async ({ page, request }',
        ),
        'utf8',
      );
      const proc = runNodeScript('scripts/check-screenplay-boundary.mjs', [dir]);
      expect(proc.status).toBe(1);
      expect(proc.stderr).toContain('must not destructure page');
    });
  });
});

test.describe('scripts/check-screenplay-provider.mjs subprocess negative controls (CAL-C1, R-07, R-08)', () => {
  test('passes on the real repository and fails closed on manifest, lockfile, node_modules, workflow and image drift', () => {
    const clean = runNodeScript('scripts/check-screenplay-provider.mjs');
    expect(clean.status).toBe(0);

    // 1. Tampered tarball URL (file:../) in package.json
    withTempDir('cal-provider-pkg-', (dir) => {
      createTempRepoCopy(dir, { includeNodeModulesProvider: true });
      const pkgPath = resolve(dir, 'package.json');
      const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as {
        dependencies: Record<string, string>;
      };
      pkg.dependencies['hand-baked-screenplay-pattern'] = 'file:../hand-baked-screenplay-pattern';
      writeFileSync(pkgPath, JSON.stringify(pkg, null, 2), 'utf8');

      const proc = runNodeScript('scripts/check-screenplay-provider.mjs', [dir]);
      expect(proc.status).toBe(1);
      expect(proc.stderr).toContain('package.json must pin');
    });

    // 2. Altered integrity hash in package-lock.json
    withTempDir('cal-provider-lock-', (dir) => {
      createTempRepoCopy(dir, { includeNodeModulesProvider: true });
      const lockPath = resolve(dir, 'package-lock.json');
      const lock = JSON.parse(readFileSync(lockPath, 'utf8')) as {
        packages: Record<string, { integrity?: string }>;
      };
      lock.packages['node_modules/hand-baked-screenplay-pattern'].integrity = 'sha512-tampered==';
      writeFileSync(lockPath, JSON.stringify(lock, null, 2), 'utf8');

      const proc = runNodeScript('scripts/check-screenplay-provider.mjs', [dir]);
      expect(proc.status).toBe(1);
      expect(proc.stderr).toContain('locked provider integrity');
    });

    // 3. Mismatched node_modules/hand-baked-screenplay-pattern/package.json version
    withTempDir('cal-provider-nm-', (dir) => {
      createTempRepoCopy(dir, { includeNodeModulesProvider: true });
      writeFileSync(
        resolve(dir, 'node_modules/hand-baked-screenplay-pattern/package.json'),
        JSON.stringify({ name: 'hand-baked-screenplay-pattern', version: '0.2.0' }, null, 2),
        'utf8',
      );

      const proc = runNodeScript('scripts/check-screenplay-provider.mjs', [dir]);
      expect(proc.status).toBe(1);
      expect(proc.stderr).toContain('installed node_modules/hand-baked-screenplay-pattern version');
    });

    // 4. Mutable provider checkout injected into dependency-audit.yml
    withTempDir('cal-provider-wf-', (dir) => {
      createTempRepoCopy(dir, { includeNodeModulesProvider: true });
      writeFileSync(
        resolve(dir, '.github/workflows/dependency-audit.yml'),
        'name: Bad\nsteps:\n  - uses: actions/checkout@abc\n    with:\n      repository: NeoCognitus70/hand-baked-screenplay-pattern\n',
        'utf8',
      );

      const proc = runNodeScript('scripts/check-screenplay-provider.mjs', [dir]);
      expect(proc.status).toBe(1);
      expect(proc.stderr).toContain('dependency-audit.yml');
    });

    // 5. Playwright container tag mismatched against package-lock.json
    withTempDir('cal-provider-img-', (dir) => {
      createTempRepoCopy(dir, { includeNodeModulesProvider: true });
      const ciPath = resolve(dir, '.github/workflows/ci.yml');
      writeFileSync(
        ciPath,
        readFileSync(ciPath, 'utf8').replace(
          /mcr\.microsoft\.com\/playwright:v[0-9.]+-noble/,
          'mcr.microsoft.com/playwright:v1.60.0-noble',
        ),
        'utf8',
      );

      const proc = runNodeScript('scripts/check-screenplay-provider.mjs', [dir]);
      expect(proc.status).toBe(1);
      expect(proc.stderr).toContain('Playwright container version (1.60.0)');
    });

    // 6. Playwright container image missing @sha256: digest pin
    withTempDir('cal-provider-digest-', (dir) => {
      createTempRepoCopy(dir, { includeNodeModulesProvider: true });
      const ciPath = resolve(dir, '.github/workflows/ci.yml');
      writeFileSync(
        ciPath,
        readFileSync(ciPath, 'utf8').replace(/@sha256:[a-f0-9]{64}/, ''),
        'utf8',
      );

      const proc = runNodeScript('scripts/check-screenplay-provider.mjs', [dir]);
      expect(proc.status).toBe(1);
      expect(proc.stderr).toContain('@sha256: digest');
    });
  });
});

test.describe('scripts/generate-api-docs.mjs subprocess controls (CAL-C1)', () => {
  test('writes valid artefacts to a directory and exits non-zero when outDir is an existing regular file', () => {
    withTempDir('cal-gen-docs-', (dir) => {
      const outDir = resolve(dir, 'site');
      const okProc = runNodeScript('scripts/generate-api-docs.mjs', [outDir]);
      expect(okProc.status).toBe(0);
      expect(existsSync(resolve(outDir, 'index.html'))).toBe(true);
      expect(existsSync(resolve(outDir, 'openapi.json'))).toBe(true);
      expect(readFileSync(resolve(outDir, 'index.html'), 'utf8')).toContain('2 + 3 = 5');

      const regularFile = resolve(dir, 'not-a-directory');
      writeFileSync(regularFile, 'occupied', 'utf8');
      const failProc = runNodeScript('scripts/generate-api-docs.mjs', [regularFile]);
      expect(failProc.status).toBe(1);
      expect(failProc.stderr).toContain('api-docs: FAIL');
    });
  });
});

test.describe('scripts/check-dependency-audit.mjs & workflow governance controls (XPS-01 D6, R-08)', () => {
  test('fails closed on missing, empty, malformed, incomplete and vulnerable audit payloads', async () => {
    const mod = (await import(
      pathToFileURL(resolve(repoRoot, 'scripts/check-dependency-audit.mjs')).href
    )) as {
      evaluateAuditReports: (input: { prodReport: unknown; fullReport: unknown }) => {
        ok: boolean;
        failures: string[];
      };
      formatAuditSummary: (evaluation: unknown) => string;
    };

    const clean = makeCleanAuditReport();
    const okEval = mod.evaluateAuditReports({ prodReport: clean, fullReport: clean });
    expect(okEval.ok).toBe(true);
    expect(mod.formatAuditSummary(okEval)).toContain('Result: **PASS**');

    // Empty stdout
    expect(mod.evaluateAuditReports({ prodReport: '', fullReport: clean }).ok).toBe(false);
    // Malformed JSON
    expect(mod.evaluateAuditReports({ prodReport: '{bad', fullReport: clean }).ok).toBe(false);
    // Missing metadata.vulnerabilities
    expect(mod.evaluateAuditReports({ prodReport: '{"metadata":{}}', fullReport: clean }).ok).toBe(
      false,
    );
    // Synthetic prod low: 1
    const prodLow = mod.evaluateAuditReports({
      prodReport: makeCleanAuditReport({ low: 1, total: 1 }),
      fullReport: clean,
    });
    expect(prodLow.ok).toBe(false);
    expect(prodLow.failures.join('\n')).toContain('production dependency graph must have 0');
    // Synthetic dev high: 1
    const devHigh = mod.evaluateAuditReports({
      prodReport: clean,
      fullReport: makeCleanAuditReport({ high: 1, total: 1 }),
    });
    expect(devHigh.ok).toBe(false);
    expect(devHigh.failures.join('\n')).toContain('high/critical vulnerabilities must be 0');

    // Subprocess controls: missing file, bad payload, and clean pass with summary output
    withTempDir('cal-audit-neg-', (dir) => {
      const prodPath = resolve(dir, 'prod.json');
      const fullPath = resolve(dir, 'full.json');
      const summaryPath = resolve(dir, 'summary.md');

      // Missing report file
      const missingProc = runNodeScript('scripts/check-dependency-audit.mjs', [
        '--prod-report',
        prodPath,
        '--full-report',
        fullPath,
      ]);
      expect(missingProc.status).toBe(1);
      expect(missingProc.stderr).toContain('does not exist');

      // Vulnerable dev high report
      writeFileSync(prodPath, clean, 'utf8');
      writeFileSync(fullPath, makeCleanAuditReport({ high: 1, total: 1 }), 'utf8');
      const failProc = runNodeScript('scripts/check-dependency-audit.mjs', [
        '--prod-report',
        prodPath,
        '--full-report',
        fullPath,
        '--summary',
        summaryPath,
      ]);
      expect(failProc.status).toBe(1);
      expect(readFileSync(summaryPath, 'utf8')).toContain('Result: **FAIL**');

      // Clean reports pass
      writeFileSync(fullPath, clean, 'utf8');
      const passProc = runNodeScript('scripts/check-dependency-audit.mjs', [
        '--prod-report',
        prodPath,
        '--full-report',
        fullPath,
        '--summary',
        summaryPath,
      ]);
      expect(passProc.status).toBe(0);
      expect(readFileSync(summaryPath, 'utf8')).toContain('Result: **PASS**');
    });
  });

  test('workflow governance validator passes all live repository workflows and rejects bad workflows', () => {
    const workflowsDir = resolve(repoRoot, '.github/workflows');
    const workflowFiles = readdirSync(workflowsDir)
      .filter((name) => name.endsWith('.yml') || name.endsWith('.yaml'))
      .sort();

    expect(workflowFiles).toEqual(['ci.yml', 'dependency-audit.yml', 'pages.yml']);

    for (const filename of workflowFiles) {
      const content = readFileSync(resolve(workflowsDir, filename), 'utf8');
      expect(validateWorkflowGovernance(filename, content)).toEqual([]);
    }

    const badWorkflow = [
      'name: Dependency audit',
      'permissions:',
      '  contents: read',
      '  pages: write',
      'jobs:',
      '  audit:',
      '    runs-on: ubuntu-latest',
      '    steps:',
      '      - name: Checkout',
      '        uses: actions/checkout@v7',
    ].join('\n');

    const violations = validateWorkflowGovernance('dependency-audit.yml', badWorkflow);
    expect(violations.join('\n')).toContain('40-character commit SHA');
    expect(violations.join('\n')).toContain('persist-credentials: false');
    expect(violations.join('\n')).toContain('timeout-minutes');
    expect(violations.join('\n')).toContain('write permission');
  });
});
