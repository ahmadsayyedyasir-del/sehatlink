// The sentence model: loaded once for the whole process, CPU only, from .models/.
// Used by the server and by the model scripts. Only scripts/model-download.ts goes online.
import path from "node:path";
import type { FeatureExtractionPipeline } from "@huggingface/transformers";

export const EMBEDDING_MODEL = "Xenova/paraphrase-multilingual-MiniLM-L12-v2";
export const EMBEDDING_DTYPE = "q8";

export async function loadExtractor(download = false): Promise<FeatureExtractionPipeline> {
  const { env, pipeline } = await import("@huggingface/transformers");
  env.cacheDir = path.join(process.cwd(), ".models");
  env.allowRemoteModels = download;
  return pipeline("feature-extraction", EMBEDDING_MODEL, { dtype: EMBEDDING_DTYPE, device: "cpu" });
}

// Kept on globalThis, so a reload in development does not load a second copy.
const store = globalThis as { sehatlinkExtractor?: Promise<FeatureExtractionPipeline> };

function extractor() {
  store.sehatlinkExtractor ??= loadExtractor().catch((error: unknown) => {
    // Try again on the next request.
    store.sehatlinkExtractor = undefined;
    throw error;
  });
  return store.sehatlinkExtractor;
}

/** One vector of length 1 for a text. */
export async function embed(text: string): Promise<Float64Array> {
  const run = await extractor();
  const output = await run(text, { pooling: "mean", normalize: true });
  return Float64Array.from(output.data as Float32Array);
}
