const WEB_MODEL_ID = "onnx-community/Qwen3-0.6B-ONNX";
const WEB_MODEL_DTYPE = "q4f16";
const WEB_MODEL_CACHE_KEY = "web_qwen_model_ready_v1";
const MAX_NEW_TOKENS = 192;

type ProgressUpdate = (percent: number) => void;

async function createWebGenerator(onProgress?: ProgressUpdate) {
  if (!window.isSecureContext) {
    throw new Error("Qwen in a browser needs HTTPS (or localhost) and WebGPU. This local network preview uses HTTP; the built-in offline coach still works.");
  }
  const gpu = (navigator as Navigator & { gpu?: { requestAdapter: () => Promise<unknown> } }).gpu;
  if (!gpu) throw new Error("Qwen on the web needs a browser with WebGPU. Try a current Chrome or Edge browser.");
  const adapter = await gpu.requestAdapter();
  if (!adapter) throw new Error("This browser could not start a WebGPU adapter. The offline coach is still available.");

  const { env, pipeline } = await import("@huggingface/transformers");
  env.useBrowserCache = true;
  env.useWasmCache = true;
  return pipeline("text-generation", WEB_MODEL_ID, {
    device: "webgpu",
    dtype: WEB_MODEL_DTYPE,
    progress_callback: info => {
      if (info.status === "progress_total") onProgress?.(Math.round(info.progress));
      else if (info.status === "progress") onProgress?.(Math.round(info.progress));
    },
  });
}

type WebGenerator = Awaited<ReturnType<typeof createWebGenerator>>;
let generator: WebGenerator | null = null;
let generatorPromise: Promise<WebGenerator> | null = null;

const getGenerator = async (onProgress?: ProgressUpdate) => {
  if (generator) return generator;
  if (!generatorPromise) {
    generatorPromise = createWebGenerator(onProgress).then(loaded => {
      generator = loaded;
      localStorage.setItem(WEB_MODEL_CACHE_KEY, "true");
      return loaded;
    }).catch(error => {
      generatorPromise = null;
      throw error;
    });
  }
  return generatorPromise;
};

export const isWebQwenReady = () => localStorage.getItem(WEB_MODEL_CACHE_KEY) === "true";

/** Downloads the quantized ONNX weights into the browser cache and initializes WebGPU. */
export const prepareWebQwen = async (onProgress?: ProgressUpdate) => {
  await getGenerator(onProgress);
  return `web:${WEB_MODEL_ID}:${WEB_MODEL_DTYPE}`;
};

/** Generates locally in the browser; only model files are fetched, never the user's prompt. */
export const replyWithWebQwen = async (prompt: string) => {
  const model = await getGenerator();
  const output = await model([{ role: "user", content: `${prompt}\n/no_think` }], {
    max_new_tokens: MAX_NEW_TOKENS,
    do_sample: true,
    temperature: 0.25,
    top_p: 0.8,
    top_k: 20,
  });
  const generated = output[0]?.generated_text;
  const latest = typeof generated === "string" ? generated : generated?.at(-1);
  const content = typeof latest === "string" ? latest : latest?.content;
  const answer = typeof content === "string"
    ? content
    : Array.isArray(content)
      ? content.map(part => typeof part === "string" ? part : "text" in part && typeof part.text === "string" ? part.text : "").join("")
      : "";
  if (!answer?.trim()) throw new Error("Qwen returned an empty answer.");
  return answer.trim();
};

export const forgetWebQwen = () => {
  generator?.dispose?.();
  generator = null;
  generatorPromise = null;
  localStorage.removeItem(WEB_MODEL_CACHE_KEY);
};

export const WEB_QWEN_DOWNLOAD_MB = 570;
