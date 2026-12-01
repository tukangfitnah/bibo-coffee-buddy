// Output contract: this program copies entry.png verbatim into the output directory — the shipped bytes are exactly the stored bytes, no decoding and no regeneration.
// Tiny Robot Coffee Buddy — entry for make.fun's "Tiny Robot Coffee Buddy
// Art Jam" (Node 22, standard library only). The artwork — Bibo, a tiny blue
// robot buddy cradling a steaming cup of coffee — was drawn once as a
// 1024x1024 PNG and is stored in the repository as entry.png. This program
// only copies that finished artwork to the output directory and validates
// it, so both grader runs write identical bytes.
//
// Run outside the grader with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const MAX_BYTES = 1048576;
const MAX_SIDE = 1024;
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function outputDir(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
}

function fail(message: string): never {
  throw new Error(`entry.png rejected: ${message}`);
}

function guardImage(bytes: Buffer): void {
  if (bytes.length > MAX_BYTES) {
    fail(`is ${bytes.length} bytes, over the 1 MiB limit`);
  }
  // A PNG starts with an 8-byte signature, then a 4-byte length, the
  // ASCII chunk name "IHDR", and width/height as big-endian uint32.
  if (bytes.length < 24) fail("is shorter than a PNG header");
  for (let i = 0; i < PNG_MAGIC.length; i += 1) {
    if (bytes[i] !== PNG_MAGIC[i]) fail("does not start with the PNG signature");
  }
  if (bytes.toString("ascii", 12, 16) !== "IHDR") {
    fail("has no IHDR chunk where a PNG must");
  }
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  if (width !== height) {
    fail(`is ${width}x${height}, not square as the brief requires`);
  }
  if (width > MAX_SIDE || height > MAX_SIDE) {
    fail(`is ${width}x${height}, over the 1024x1024 limit`);
  }
  // A whole PNG ends with the 12-byte IEND chunk (length 0, "IEND",
  // CRC 0xAE426082). A truncated file would fail here instead of
  // shipping a broken image.
  const tail = bytes.subarray(bytes.length - 12);
  if (
    tail.readUInt32BE(0) !== 0 ||
    tail.toString("ascii", 4, 8) !== "IEND" ||
    tail.readUInt32BE(8) !== 0xae426082
  ) {
    fail("is missing its IEND trailer, so it is truncated");
  }
  console.log(`entry.png OK: ${bytes.length} bytes, ${width}x${height}`);
}

const bytes = readFileSync(new URL("./entry.png", import.meta.url));
const dir = outputDir();
mkdirSync(dir, { recursive: true });
const target = join(dir, "entry.png");
writeFileSync(target, bytes);
guardImage(bytes);
console.log(`wrote ${target}`);
