/**
 * Fail-closed validator for npm lockfile dependency audits (CAL-26 / XPS-01 D6).
 *
 * Zero runtime dependencies. Validates both `--omit=dev` (production) and full
 * `npm audit --package-lock-only --json` payloads and rejects missing, empty,
 * malformed, or error payloads as well as any policy breach:
 *   - production (`--omit=dev`): 0 vulnerabilities permitted across all severities
 *   - full (prod + dev): 0 `high` or `critical` vulnerabilities permitted
 *
 * Usage:
 *   node scripts/check-dependency-audit.mjs --run [--summary <path>]
 *   node scripts/check-dependency-audit.mjs --prod-report <file> --full-report <file> [--summary <path>]
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SEVERITY_FIELDS = ['info', 'low', 'moderate', 'high', 'critical', 'total'];

function parseAuditPayload(raw, label) {
  let doc = raw;

  if (typeof raw === 'string') {
    if (raw.trim().length === 0) {
      return { counts: null, failures: [`${label}: audit output is empty`] };
    }
    try {
      doc = JSON.parse(raw);
    } catch (error) {
      return {
        counts: null,
        failures: [`${label}: malformed audit JSON (${error.message})`],
      };
    }
  }

  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    return {
      counts: null,
      failures: [`${label}: audit report must be a JSON object`],
    };
  }

  if (doc.error) {
    const detail =
      typeof doc.error === 'object'
        ? doc.error.summary || doc.error.code || JSON.stringify(doc.error)
        : String(doc.error);
    return {
      counts: null,
      failures: [`${label}: npm audit reported an error (${detail})`],
    };
  }

  const vulnerabilities = doc.metadata?.vulnerabilities;
  if (!vulnerabilities || typeof vulnerabilities !== 'object' || Array.isArray(vulnerabilities)) {
    return {
      counts: null,
      failures: [`${label}: missing metadata.vulnerabilities object`],
    };
  }

  const counts = {};
  for (const field of SEVERITY_FIELDS) {
    const value = vulnerabilities[field];
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
      return {
        counts: null,
        failures: [
          `${label}: metadata.vulnerabilities.${field} must be a non-negative integer`,
        ],
      };
    }
    counts[field] = value;
  }

  return { counts, failures: [] };
}

/**
 * Pure fail-closed evaluator for production and full npm audit JSON reports.
 *
 * @param {{ prodReport: unknown, fullReport: unknown }} reports
 */
export function evaluateAuditReports({ prodReport, fullReport }) {
  const failures = [];

  const prodParsed = parseAuditPayload(prodReport, 'prod');
  const fullParsed = parseAuditPayload(fullReport, 'full');
  failures.push(...prodParsed.failures, ...fullParsed.failures);

  if (prodParsed.counts) {
    const prodSum =
      prodParsed.counts.info +
      prodParsed.counts.low +
      prodParsed.counts.moderate +
      prodParsed.counts.high +
      prodParsed.counts.critical;
    if (prodParsed.counts.total > 0 || prodSum > 0) {
      failures.push(
        `prod: production dependency graph must have 0 vulnerabilities ` +
          `(found total=${prodParsed.counts.total}, ` +
          `critical=${prodParsed.counts.critical}, high=${prodParsed.counts.high}, ` +
          `moderate=${prodParsed.counts.moderate}, low=${prodParsed.counts.low}, ` +
          `info=${prodParsed.counts.info})`,
      );
    }
  }

  if (fullParsed.counts) {
    const blockingDev = fullParsed.counts.high + fullParsed.counts.critical;
    if (blockingDev > 0) {
      failures.push(
        `full: high/critical vulnerabilities must be 0 ` +
          `(found critical=${fullParsed.counts.critical}, high=${fullParsed.counts.high})`,
      );
    }
  }

  return {
    ok: failures.length === 0,
    failures,
    prod: prodParsed.counts,
    full: fullParsed.counts,
  };
}

/**
 * Formats an evaluation into a Markdown report suitable for `$GITHUB_STEP_SUMMARY`.
 *
 * @param {{ ok: boolean, failures: string[], prod: Record<string, number> | null, full: Record<string, number> | null }} evaluation
 */
export function formatAuditSummary(evaluation) {
  const fmtRow = (label, counts) => {
    if (!counts) {
      return `| ${label} | ERROR | ERROR | ERROR | ERROR | ERROR | ERROR |`;
    }
    return `| ${label} | ${counts.critical} | ${counts.high} | ${counts.moderate} | ${counts.low} | ${counts.info} | ${counts.total} |`;
  };

  const lines = [
    '## Dependency audit summary',
    '',
    'Policy: production (`--omit=dev`) requires `0` vulnerabilities across all severities; full lockfile requires `0` `high` or `critical` vulnerabilities.',
    '',
    '| Scope | Critical | High | Moderate | Low | Info | Total |',
    '|---|---:|---:|---:|---:|---:|---:|',
    fmtRow('Production (`--omit=dev`)', evaluation.prod),
    fmtRow('Full lockfile (prod + dev)', evaluation.full),
    '',
  ];

  if (evaluation.ok) {
    lines.push('Result: **PASS** (0 policy breaches).', '');
  } else {
    lines.push('Result: **FAIL**', '', '### Policy breaches', '');
    for (const failure of evaluation.failures) {
      lines.push(`- ${failure}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

function runNpmAudit(cwd, auditArgs) {
  const npmExecPath = process.env.npm_execpath;
  const bundledNpmCli = join(dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js');

  let command;
  let args;
  if (npmExecPath && existsSync(npmExecPath)) {
    command = process.execPath;
    args = [npmExecPath, ...auditArgs];
  } else if (existsSync(bundledNpmCli)) {
    command = process.execPath;
    args = [bundledNpmCli, ...auditArgs];
  } else {
    command = 'npm';
    args = auditArgs;
  }

  const result = spawnSync(command, args, {
    cwd,
    encoding: 'utf8',
    shell: false,
    env: { ...process.env, SCARF_ANALYTICS: 'false' },
  });

  if (result.error) {
    return JSON.stringify({ error: { summary: result.error.message } });
  }

  return result.stdout ?? '';
}

function readReportFile(filePath, label) {
  if (!existsSync(filePath)) {
    return {
      ok: false,
      error: `${label}: report file does not exist (${filePath})`,
    };
  }
  try {
    return { ok: true, content: readFileSync(filePath, 'utf8') };
  } catch (error) {
    return {
      ok: false,
      error: `${label}: could not read report file (${error.message})`,
    };
  }
}

function parseCliArgs(argv) {
  const options = {
    run: false,
    prodReportPath: undefined,
    fullReportPath: undefined,
    summaryPath: undefined,
    cwd: resolve(dirname(fileURLToPath(import.meta.url)), '..'),
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--run') {
      options.run = true;
    } else if (arg === '--prod-report' && argv[index + 1]) {
      options.prodReportPath = resolve(argv[++index]);
    } else if (arg === '--full-report' && argv[index + 1]) {
      options.fullReportPath = resolve(argv[++index]);
    } else if (arg === '--summary' && argv[index + 1]) {
      options.summaryPath = resolve(argv[++index]);
    } else if (arg === '--cwd' && argv[index + 1]) {
      options.cwd = resolve(argv[++index]);
    } else {
      throw new Error(`Unknown or incomplete argument: ${arg}`);
    }
  }

  return options;
}

function main(argv = process.argv.slice(2)) {
  const options = parseCliArgs(argv);
  const ioFailures = [];

  let prodReport;
  let fullReport;

  if (options.run) {
    prodReport = runNpmAudit(options.cwd, ['audit', '--package-lock-only', '--omit=dev', '--json']);
    fullReport = runNpmAudit(options.cwd, ['audit', '--package-lock-only', '--json']);
  } else {
    if (!options.prodReportPath || !options.fullReportPath) {
      throw new Error(
        'Provide either --run or both --prod-report <file> and --full-report <file>.',
      );
    }
    const prodFile = readReportFile(options.prodReportPath, 'prod');
    const fullFile = readReportFile(options.fullReportPath, 'full');
    if (prodFile.ok) prodReport = prodFile.content;
    else ioFailures.push(prodFile.error);
    if (fullFile.ok) fullReport = fullFile.content;
    else ioFailures.push(fullFile.error);
  }

  const evaluation =
    ioFailures.length > 0
      ? {
          ok: false,
          failures: ioFailures,
          prod: null,
          full: null,
        }
      : evaluateAuditReports({ prodReport, fullReport });

  const summary = formatAuditSummary(evaluation);
  if (options.summaryPath) {
    mkdirSync(dirname(options.summaryPath), { recursive: true });
    writeFileSync(options.summaryPath, summary, 'utf8');
  }

  if (!evaluation.ok) {
    console.error('check-dependency-audit: FAIL');
    for (const failure of evaluation.failures) {
      console.error(`  - ${failure}`);
    }
    process.exit(1);
  }

  console.log(
    `check-dependency-audit: PASS ` +
      `(prod total=${evaluation.prod.total}; full total=${evaluation.full.total}, ` +
      `critical=${evaluation.full.critical}, high=${evaluation.full.high})`,
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(`check-dependency-audit: FAIL\n  - ${error.message}`);
    process.exit(1);
  }
}
