#!/usr/bin/env node
/**
 * Security gate S-1: fails if anything that looks like a privileged Supabase credential
 * appears in code that is shipped to customers (browser bundles, the Android app).
 * Checks: service-role JWTs (decoded), new-style secret keys (sb_secret_), and the
 * service-role variable name itself. Run after `pnpm build` (and after `cap sync`).
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const SHIPPED_DIRS = [
  'apps/storefront/.next/static',
  'apps/admin/.next/static',
  'apps/mobile/dist',
  'apps/mobile/android/app/src/main/assets/public',
];
const TEXT_EXT = /\.(js|mjs|cjs|css|html|json|map|txt)$/i;
const JWT = /eyJ[A-Za-z0-9_-]{8,}\.(eyJ[A-Za-z0-9_-]{8,})\.[A-Za-z0-9_-]{8,}/g;
const FORBIDDEN = [/sb_secret_[A-Za-z0-9_-]{10,}/, /SUPABASE_SERVICE_ROLE_KEY/];

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* walk(path);
    else if (TEXT_EXT.test(name)) yield path;
  }
}

function jwtRole(payloadPart) {
  try {
    return JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8')).role ?? null;
  } catch {
    return null;
  }
}

const findings = [];
let scanned = 0;
for (const rel of SHIPPED_DIRS) {
  const dir = join(ROOT, rel);
  if (!existsSync(dir)) continue;
  for (const file of walk(dir)) {
    scanned++;
    const text = readFileSync(file, 'utf8');
    for (const pattern of FORBIDDEN) {
      if (pattern.test(text)) findings.push(`${relative(ROOT, file)}: matches ${pattern}`);
    }
    for (const m of text.matchAll(JWT)) {
      if (jwtRole(m[1]) === 'service_role')
        findings.push(`${relative(ROOT, file)}: service_role JWT`);
    }
  }
}

if (scanned === 0) {
  console.error('check-bundles: no build output found. Run `pnpm build` first.');
  process.exit(2);
}
if (findings.length > 0) {
  console.error(
    `check-bundles: PRIVILEGED CREDENTIAL MATERIAL FOUND in shipped code:\n  ${findings.join('\n  ')}`,
  );
  process.exit(1);
}
console.warn(`check-bundles: OK — ${scanned} shipped files scanned, no privileged credentials.`);
