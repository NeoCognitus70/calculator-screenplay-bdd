/**
 * Responsibility: guard Calculator's approved immutable Screenplay-provider
 * source across the dependency manifest, lockfile, installed node_modules,
 * all CI/Pages/audit workflows, Playwright CI container parity, and ADRs.
 *
 * Decision record: docs/adr/0002-consume-screenplay-provider-via-pinned-release.md
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const APPROVED_PROVIDER = Object.freeze({
  name: 'hand-baked-screenplay-pattern',
  version: '0.3.0',
  tarballUrl:
    'https://github.com/NeoCognitus70/hand-baked-screenplay-pattern/releases/download/v0.3.0/hand-baked-screenplay-pattern-0.3.0.tgz',
  sha256: 'ac5bd1f6d9bddf95c9a42f99f05f093c7875b1835ecd3ae0d5ca2385e810c36d',
  integrity:
    'sha512-paEH0LQFxnc4AtwiYeWd+oyvHYsikPq0jXr5NcL28VP6OfA1b4XoMs7/qti/3UpSucp71ZP7sTzzxi8evXI91w==',
});

/**
 * Validates Calculator's immutable Screenplay provider pin and Playwright
 * container version parity against `package-lock.json`.
 *
 * @param {string} repoRoot
 */
export function checkScreenplayProvider(repoRoot) {
  const providerName = APPROVED_PROVIDER.name;
  const readText = (relPath) => readFileSync(resolve(repoRoot, relPath), 'utf8');
  const readJson = (relPath) => JSON.parse(readText(relPath));
  const failures = [];
  const check = (condition, message) => {
    if (!condition) failures.push(message);
  };

  const manifest = readJson('package.json');
  const lockfile = readJson('package-lock.json');
  const rootLock = lockfile.packages?.[''];
  const providerLock = lockfile.packages?.[`node_modules/${providerName}`];
  const providerEntries = Object.keys(lockfile.packages ?? {}).filter(
    (key) => key === `node_modules/${providerName}` || key.endsWith(`/node_modules/${providerName}`),
  );

  check(
    manifest.dependencies?.[providerName] === APPROVED_PROVIDER.tarballUrl,
    `package.json must pin ${providerName} to ${APPROVED_PROVIDER.tarballUrl}`,
  );
  check(
    rootLock?.dependencies?.[providerName] === APPROVED_PROVIDER.tarballUrl,
    'package-lock.json root dependency must match the approved tarball URL',
  );
  check(providerEntries.length === 1, 'package-lock.json must resolve exactly one provider package');
  check(
    providerLock?.version === APPROVED_PROVIDER.version,
    `locked provider version must be ${APPROVED_PROVIDER.version}`,
  );
  check(
    providerLock?.resolved === APPROVED_PROVIDER.tarballUrl,
    'locked provider URL must match the approved release',
  );
  check(
    providerLock?.integrity === APPROVED_PROVIDER.integrity,
    'locked provider integrity must match the approved asset',
  );
  check(
    !Object.keys(lockfile.packages ?? {}).some((key) => key.includes(`../${providerName}`)),
    'package-lock.json must not contain a sibling provider entry',
  );

  // Verify installed node_modules provider version when node_modules is present.
  const nodeModulesDir = resolve(repoRoot, 'node_modules');
  if (existsSync(nodeModulesDir)) {
    const installedPkgPath = resolve(nodeModulesDir, providerName, 'package.json');
    if (!existsSync(installedPkgPath)) {
      failures.push(`installed ${providerName}/package.json is missing under node_modules`);
    } else {
      const installedPkg = JSON.parse(readFileSync(installedPkgPath, 'utf8'));
      check(
        installedPkg.version === APPROVED_PROVIDER.version,
        `installed node_modules/${providerName} version must be ${APPROVED_PROVIDER.version}; found ${installedPkg.version ?? 'unknown'}`,
      );
    }
  }

  const scriptText = Object.values(manifest.scripts ?? {}).join('\n');
  check(!scriptText.includes('preflight-screenplay'), 'the retired sibling preflight must not return');
  check(!scriptText.includes('prepare:screenplay'), 'the retired sibling build step must not return');
  check(
    manifest.scripts?.verify?.includes('npm run check:screenplay-provider'),
    'npm run verify must execute the provider-pin guard',
  );
  check(
    !existsSync(resolve(repoRoot, 'scripts/preflight-screenplay.mjs')),
    'scripts/preflight-screenplay.mjs must remain retired',
  );

  // Scan ALL workflow YAML files dynamically (including dependency-audit.yml).
  const workflowsDir = resolve(repoRoot, '.github/workflows');
  const workflowFiles = existsSync(workflowsDir)
    ? readdirSync(workflowsDir)
        .filter((name) => name.endsWith('.yml') || name.endsWith('.yaml'))
        .sort()
    : [];
  check(
    workflowFiles.includes('ci.yml') && workflowFiles.includes('pages.yml'),
    '.github/workflows must contain ci.yml and pages.yml',
  );

  for (const filename of workflowFiles) {
    const workflow = `.github/workflows/${filename}`;
    const contents = readText(workflow);
    check(
      !contents.includes('repository: NeoCognitus70/hand-baked-screenplay-pattern'),
      `${workflow} must not check out a mutable provider repository`,
    );
    check(
      !contents.includes('npm run prepare:screenplay'),
      `${workflow} must not build a sibling provider`,
    );
  }

  // R-08: Playwright CI container tag must match locked @playwright/test version.
  const lockedPlaywrightVersion = lockfile.packages?.['node_modules/@playwright/test']?.version;
  check(
    typeof lockedPlaywrightVersion === 'string' && lockedPlaywrightVersion.length > 0,
    'package-lock.json must lock node_modules/@playwright/test version',
  );
  if (workflowFiles.includes('ci.yml') && lockedPlaywrightVersion) {
    const ciContents = readText('.github/workflows/ci.yml');
    const imageMatch = ciContents.match(
      /image:\s*mcr\.microsoft\.com\/playwright:v([0-9]+\.[0-9]+\.[0-9]+)-noble(?:@sha256:([a-f0-9]{64}))?/,
    );
    check(
      Boolean(imageMatch),
      '.github/workflows/ci.yml must specify mcr.microsoft.com/playwright:v<version>-noble container image',
    );
    if (imageMatch) {
      check(
        imageMatch[1] === lockedPlaywrightVersion,
        `.github/workflows/ci.yml Playwright container version (${imageMatch[1]}) must match locked @playwright/test (${lockedPlaywrightVersion})`,
      );
      check(
        Boolean(imageMatch[2]),
        '.github/workflows/ci.yml Playwright container image must be pinned to a 64-character @sha256: digest',
      );
    }
  }

  const supersededDecision = readText('docs/adr/0001-consume-screenplay-library-via-sibling-checkout.md');
  const currentDecision = readText('docs/adr/0002-consume-screenplay-provider-via-pinned-release.md');
  check(
    supersededDecision.includes('**Status:** Superseded by [ADR 0002]'),
    'ADR 0001 must remain explicitly superseded by ADR 0002',
  );
  for (const evidence of [
    APPROVED_PROVIDER.version,
    APPROVED_PROVIDER.tarballUrl,
    APPROVED_PROVIDER.sha256,
    APPROVED_PROVIDER.integrity,
  ]) {
    check(currentDecision.includes(evidence), `ADR 0002 must record approved evidence: ${evidence}`);
  }

  const readme = readText('README.md');
  check(readme.includes(APPROVED_PROVIDER.tarballUrl), 'README must document the approved provider tarball URL');
  check(readme.includes(APPROVED_PROVIDER.sha256), 'README must document the published provider SHA-256');
  check(!readme.includes(`file:../${providerName}`), 'README must not describe the retired sibling dependency');

  return {
    ok: failures.length === 0,
    failures,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const defaultRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const repoRoot = process.argv[2] ? resolve(process.argv[2]) : defaultRoot;
  try {
    const result = checkScreenplayProvider(repoRoot);
    if (!result.ok) {
      console.error('check-screenplay-provider: FAILED');
      for (const failure of result.failures) console.error(`- ${failure}`);
      process.exit(1);
    }

    console.log(
      `check-screenplay-provider: PASS — ${APPROVED_PROVIDER.name} ${APPROVED_PROVIDER.version} is locked to the approved immutable release`,
    );
  } catch (error) {
    console.error(`check-screenplay-provider: FAILED\n- ${error.message}`);
    process.exit(1);
  }
}
