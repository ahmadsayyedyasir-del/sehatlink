// Fetches the sentence model into .models/ once. After this the app works offline.
// The one large file comes in small pieces that are retried and kept, so a poor network
// can be interrupted and this command run again.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { EMBEDDING_MODEL, loadExtractor } from "../lib/triage/embed";

const REVISION = "2c4055b12046f11709e9df2c122e59ffbdc2f900";
const FILE = "onnx/model_quantized.onnx";
const SIZE = 118308126;
const SHA256 = "66fc00f5f29afcaff34092e1bdd20008ca3918265a82fb9695a551e510cc4ebc";
const PIECE = 1024 * 1024;
const AT_ONCE = 8;
const ATTEMPTS = 10;

const target = path.join(".models", EMBEDDING_MODEL, FILE);
const parts = path.join(".models", ".parts");
const wait = (seconds: number) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

async function retry(label: string, run: () => Promise<void>) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await run();
    } catch (error) {
      if (attempt === ATTEMPTS) throw new Error(`${label} failed ${ATTEMPTS} times`, { cause: error });
      await wait(Math.min(attempt * 2, 15));
    }
  }
}

async function piece(index: number): Promise<void> {
  const from = index * PIECE;
  const to = Math.min(from + PIECE, SIZE) - 1;
  const file = path.join(parts, String(index));
  if (existsSync(file) && statSync(file).size === to - from + 1) return;

  await retry(`Piece ${index}`, async () => {
    const response = await fetch(`https://huggingface.co/${EMBEDDING_MODEL}/resolve/${REVISION}/${FILE}`, {
      headers: { range: `bytes=${from}-${to}` },
      signal: AbortSignal.timeout(180_000),
    });
    const bytes = Buffer.from(await response.arrayBuffer());
    if (response.status !== 206 || bytes.length !== to - from + 1) throw new Error(`Status ${response.status}`);
    writeFileSync(file, bytes);
  });
}

async function largeFile(): Promise<void> {
  if (existsSync(target) && statSync(target).size === SIZE) return;
  mkdirSync(parts, { recursive: true });
  mkdirSync(path.dirname(target), { recursive: true });

  const count = Math.ceil(SIZE / PIECE);
  let next = 0;
  let done = 0;
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      while (next < count) {
        await piece(next++);
        if (++done % 10 === 0 || done === count) console.log(`${done} of ${count} MB`);
      }
    }),
  );

  const whole = Buffer.concat(Array.from({ length: count }, (_, i) => readFileSync(path.join(parts, String(i)))));
  if (createHash("sha256").update(whole).digest("hex") !== SHA256) {
    rmSync(parts, { recursive: true });
    throw new Error("The downloaded model is damaged. Run this again.");
  }
  writeFileSync(`${target}.new`, whole);
  renameSync(`${target}.new`, target);
  rmSync(parts, { recursive: true });
}

async function main() {
  try {
    console.log(`Downloading ${EMBEDDING_MODEL}`);
    await largeFile();
    // The library fetches its few small files itself.
    await retry("The tokenizer", async () => {
      const run = await loadExtractor(true);
      await run("test", { pooling: "mean", normalize: true });
    });
    console.log("The model is in .models/ and loads.");
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    console.error("Check the network and run this again. Finished pieces are kept.");
    process.exitCode = 1;
  }
}

void main();
