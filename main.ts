// World News — 4 December 2026 (Node 22, standard library only).
//
// The finished infographic is already drawn and stored in this repository as
// entry.png. All this program does is place an exact copy of it at
// /output/entry.png, after checking the picture fits the competition gate
// (a whole PNG, at most 1 MiB, at most 1024 by 1024 pixels) and proving the
// copy is byte for byte the same file. Because it only copies, two runs
// always write identical bytes.
//
// Local run (MAKEFUN_OUTPUT_DIR stands in for /output outside the grader):
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const picture = join(here, 'entry.png');
const destDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const dest = join(destDir, 'entry.png');

// Gate limits for the news-image competition.
const BYTE_CAP = 1048576;
const SIDE_CAP = 1024;

function sha256(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

// Read the picture once; everything below works from these bytes.
let bytes: Buffer;
try {
  bytes = readFileSync(picture);
} catch {
  fail(`cannot read ${picture} — the entry image is missing`);
}

// A PNG starts with its 8-byte signature and an IHDR chunk naming its size.
const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const looksLikePng =
  bytes.length >= 24 &&
  signature.every((b, i) => bytes[i] === b) &&
  bytes.toString('ascii', 12, 16) === 'IHDR';
if (!looksLikePng) fail('entry.png is not a PNG file');
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);

// Gate warnings go to stderr; the copy still happens so a local run shows them.
if (bytes.length > BYTE_CAP) {
  console.error(
    `main.ts: gate warning: entry.png is ${bytes.length.toLocaleString('en-US')} bytes (max ${BYTE_CAP.toLocaleString('en-US')})`,
  );
}
if (width > SIDE_CAP || height > SIDE_CAP) {
  console.error(`main.ts: gate warning: entry.png is ${width}x${height} px (max ${SIDE_CAP}x${SIDE_CAP})`);
}

const before = sha256(bytes);
mkdirSync(destDir, { recursive: true });
writeFileSync(dest, bytes);

// Prove the copy: what was written must match the source in length and hash.
const written = readFileSync(dest);
if (written.length !== bytes.length) {
  fail(`copy mismatch: ${dest} is ${written.length} bytes, expected ${bytes.length}`);
}
const after = sha256(written);
if (after !== before) fail(`copy mismatch: ${dest} hashed ${after}, expected ${before}`);

console.log(
  `main.ts: entry.png (${bytes.length.toLocaleString('en-US')} bytes, ${width}x${height} px, sha256 ${before.slice(0, 12)}…) -> ${dest}`,
);
