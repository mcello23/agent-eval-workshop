import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripVTControlCharacters } from 'node:util';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

class InfraError extends Error {}

const LABS = {
  '01': { slug: '01-tool-call-assertions', marker: '[LAB01_TRAJECTORY]', reason: 'trajectory' },
  '02': { slug: '02-llm-as-judge', marker: '[LAB02_JUDGE_BIAS]', reason: 'judge-bias' },
  '03': { slug: '03-rag-hallucination', marker: '[LAB03_HALLUCINATION]', reason: 'hallucination' },
  '04': { slug: '04-reliability-cost-latency', marker: '[LAB04_PASS_HAT_K]', reason: 'pass-hat-k' },
  '05': { slug: '05-observability-sinks', marker: '[LAB05_TRACE_SINKS]', reason: 'trace-sinks' },
  '06': { slug: '06-ci-eval-gates', marker: '[LAB06_REGRESSION_GATE]', reason: 'regression-gate' },
};

function toolBin(pkgName, binKey = pkgName) {
  const pkgJsonPath = path.join(ROOT, 'node_modules', pkgName, 'package.json');
  if (!fs.existsSync(pkgJsonPath)) {
    throw new InfraError(`Missing dependency "${pkgName}". Run npm install first.`);
  }
  const { bin } = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
  const rel = typeof bin === 'string' ? bin : bin[binKey];
  return path.join(ROOT, 'node_modules', pkgName, rel);
}

function runNodeBin(binPath, args, quiet = false) {
  const res = spawnSync(process.execPath, [binPath, ...args], {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: quiet ? 'pipe' : 'inherit',
  });
  if (res.error || res.status === null) {
    throw new InfraError(`Tool failed to execute: ${res.error ?? res.signal}`);
  }
  return res;
}

function checkSingleLab(id, { useSolutions = false, expectFail = false } = {}) {
  const meta = LABS[id];
  if (!meta) {
    throw new InfraError(`Unknown lab "${id}". Expected 01..06 or all.`);
  }

  const baseFolder = useSolutions ? 'solutions' : 'labs';
  const testFile = `${baseFolder}/${meta.slug}/lab${id}.test.ts`;
  const vitestBin = toolBin('vitest', 'vitest');

  const res = runNodeBin(vitestBin, ['run', testFile, '--reporter=verbose'], expectFail);

  if (expectFail) {
    const combined = stripVTControlCharacters(`${res.stdout ?? ''}\n${res.stderr ?? ''}`);
    if (res.status === 0) {
      console.error(`❌ Starter lab ${meta.slug} passed unexpectedly (it must start broken!).`);
      return 2;
    }
    if (!combined.includes(meta.marker)) {
      console.error(
        `❌ Starter lab ${meta.slug} failed without expected marker ${meta.marker}:\n${combined}`,
      );
      return 2;
    }
    console.log(`✅ Confirmed broken lab ${meta.slug} fails as intended (${meta.reason}).`);
    return 0;
  }

  if (res.status === 0) {
    console.log(`✅ Lab ${id} (${meta.slug}) passed!`);
    return 0;
  }
  console.error(`❌ Lab ${id} (${meta.slug}) failed.`);
  return 1;
}

function main() {
  const args = process.argv.slice(2);
  const target = args.find((a) => !a.startsWith('--')) ?? 'all';
  const useSolutions = args.includes('--solution');
  const expectFail = args.includes('--expect-fail');

  const tscBin = toolBin('typescript', 'tsc');
  const tsconfig = useSolutions ? 'tsconfig.solutions.json' : 'tsconfig.json';
  const tc = runNodeBin(tscBin, ['-p', tsconfig, '--noEmit'], expectFail);
  if (tc.status !== 0) {
    if (expectFail) {
      throw new InfraError(
        `Starter labs failed TypeScript compilation:\n${tc.stdout ?? ''}${tc.stderr ?? ''}`,
      );
    }
    console.error('❌ TypeScript typecheck failed.');
    process.exit(1);
  }

  const ids = target === 'all' ? Object.keys(LABS) : [target.padStart(2, '0')];
  let exitCode = 0;
  for (const id of ids) {
    const code = checkSingleLab(id, { useSolutions, expectFail });
    if (code === 2) process.exit(2);
    if (code !== 0) exitCode = 1;
  }
  process.exit(exitCode);
}

try {
  main();
} catch (err) {
  if (err instanceof InfraError) {
    console.error(`Infrastructure error: ${err.message}`);
    process.exit(2);
  }
  console.error(err);
  process.exit(2);
}
