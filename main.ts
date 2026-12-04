// Entry program for the make.fun competition "u-clever-harbor-75-sorry-about-the-api-bill-cccf54ac".
// Reads entry.txt (one line), enforces the competition gate, and writes it
// byte-identical to $MAKEFUN_OUTPUT_DIR/entry.txt (default /output/entry.txt).
// Node 22+, standard library only. Deterministic: no network, no randomness.

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_CHARS = 140;
const MAX_WORDS = 20; // 0 = no word cap for this competition

const here = dirname(fileURLToPath(import.meta.url));
const entryPath = join(here, "entry.txt");

function fail(message: string): never {
  console.error(`gate failed: ${message}`);
  process.exit(1);
}

// Improvement A: create the output directory if missing, then verify it
// actually exists and is a directory before writing anything into it.
function ensureOutputDir(outDir: string): void {
  mkdirSync(outDir, { recursive: true });
  if (!existsSync(outDir)) {
    fail(`output directory ${outDir} does not exist after creation attempt`);
  }
  let st;
  try {
    st = statSync(outDir);
  } catch {
    fail(`cannot stat output directory ${outDir}`);
  }
  if (!st.isDirectory()) {
    fail(`output path ${outDir} exists but is not a directory`);
  }
}

// Improvement B: the whole competition gate lives in one function that runs
// before any output work, so a bad entry fails fast with a clear message and
// nothing is created or written. Includes a UTF-8 round-trip check: decoding
// the bytes and re-encoding must reproduce the exact same bytes.
function validateEntry(text: string, bytes: Buffer): void {
  if (!Buffer.from(new TextEncoder().encode(text)).equals(bytes)) {
    fail("entry.txt does not round-trip through UTF-8 decode/encode");
  }
  if (text.length === 0) fail("entry.txt is empty");
  if (text.length > MAX_CHARS) {
    fail(`entry is ${text.length} characters, over the ${MAX_CHARS} cap`);
  }
  if (text.trim().length === 0) fail("entry is only white space");
  if (text.includes("\n") || text.includes("\r")) {
    fail("entry must be a single line with no newline");
  }
  if (text !== text.trim()) fail("entry has leading or trailing white space");
  if (MAX_WORDS > 0) {
    const words = text.split(/\s+/).filter(Boolean).length;
    if (words > MAX_WORDS) {
      fail(`entry is ${words} words, over the ${MAX_WORDS}-word cap`);
    }
  }
}

const bytes = readFileSync(entryPath);
let text: string;
try {
  text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
} catch {
  fail("entry.txt is not valid UTF-8");
}

// Gate validated up front, before any output directory or file is touched.
validateEntry(text, bytes);

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const outPath = join(outDir, "entry.txt");
ensureOutputDir(outDir);
writeFileSync(outPath, bytes);

const written = readFileSync(outPath);
if (!written.equals(bytes)) {
  fail("output does not match entry.txt byte for byte");
}

console.log(`ok: wrote ${bytes.length} bytes to ${outPath}`);
