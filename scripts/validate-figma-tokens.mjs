#!/usr/bin/env node
/**
 * Keeps src/constants/colors.ts aligned with design/figma-tokens.json.
 * Run before publishing Figma variables or after a designer updates tokens.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tokensPath = join(root, 'design/figma-tokens.json');
const colorsPath = join(root, 'src/constants/colors.ts');

const tokens = JSON.parse(readFileSync(tokensPath, 'utf8'));
const colorsSource = readFileSync(colorsPath, 'utf8');

const colorEntries = Object.fromEntries(
  [...colorsSource.matchAll(/^\s+(\w+):\s+'(#[0-9A-Fa-f]{6})',/gm)].map(([, key, value]) => [
    key,
    value.toUpperCase(),
  ]),
);

function figmaPathToCamel(path) {
  const segments = path.replace(/^color\//, '').split('/');
  return segments
    .map((segment, index) =>
      index === 0
        ? segment.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
        : segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-([a-z])/g, (_, c) => c.toUpperCase()),
    )
    .join('')
    .replace(/^tab/, (m) => m);
}

const mismatches = [];
const missingInCode = [];
for (const [figmaPath, def] of Object.entries(tokens.variables)) {
  const camelKey = figmaPathToCamel(figmaPath);
  const figmaValue = def.value.toUpperCase();

  if (!(camelKey in colorEntries)) {
    missingInCode.push({ figmaPath, camelKey, figmaValue });
    continue;
  }

  if (colorEntries[camelKey] !== figmaValue) {
    mismatches.push({
      figmaPath,
      camelKey,
      figma: figmaValue,
      code: colorEntries[camelKey],
    });
  }
}

const mappedCamelKeys = new Set(Object.keys(tokens.variables).map(figmaPathToCamel));
const orphanCodeKeys = Object.keys(colorEntries).filter((key) => !mappedCamelKeys.has(key));

let failed = false;

if (mismatches.length) {
  failed = true;
  console.error('Token value mismatches (Figma vs code):\n');
  for (const row of mismatches) {
    console.error(`  ${row.figmaPath} (${row.camelKey})`);
    console.error(`    figma: ${row.figma}`);
    console.error(`    code:  ${row.code}\n`);
  }
}

if (missingInCode.length) {
  failed = true;
  console.error('Variables in figma-tokens.json with no colors.ts key:\n');
  for (const row of missingInCode) {
    console.error(`  ${row.figmaPath} → expected colors.${row.camelKey}`);
  }
  console.error('');
}

if (orphanCodeKeys.length) {
  failed = true;
  console.error('colors.ts keys missing from figma-tokens.json:\n');
  for (const key of orphanCodeKeys) {
    console.error(`  ${key}: ${colorEntries[key]}`);
  }
  console.error('');
}

if (failed) {
  process.exit(1);
}

console.log(
  `✓ ${Object.keys(tokens.variables).length} Figma variables match src/constants/colors.ts`,
);
console.log(`  collection: ${tokens.collection} (${tokens.modes.join(', ')})`);
console.log(`  components documented: ${tokens.components.map((c) => c.name).join(', ')}`);
