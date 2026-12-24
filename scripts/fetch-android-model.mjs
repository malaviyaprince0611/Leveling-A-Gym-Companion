import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, rename, rm, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const modelUrl = "https://huggingface.co/litert-community/Qwen3-0.6B-int4/resolve/main/qwen3_0.6b_nothink_q4_block32_ekv1280.litertlm";
const target = resolve(root, "android/app/src/main/assets/models/qwen3_0.6b_nothink_q4_block32_ekv1280.litertlm");
const temporary = `${target}.download`;
const minimumBytes = 300 * 1024 * 1024;
const maximumBytes = 400 * 1024 * 1024;
// SHA-256 of the reviewed LiteRT model artifact. Update only when the model
// release is deliberately reviewed and the artifact is intentionally changed.
const expectedSha256 = "2df6821ec12702dafd33915e7a1a1adc7c4b053f3672fd9555dfaf3a114c4139";

const sha256File = file => new Promise((resolveHash, reject) => {
  const hash = createHash("sha256");
  const input = createReadStream(file);
  input.on("data", chunk => hash.update(chunk));
  input.on("error", reject);
  input.on("end", () => resolveHash(hash.digest("hex")));
});

try {
  const existing = await stat(target).catch(() => null);
  if (existing && existing.size >= minimumBytes && existing.size <= maximumBytes) {
    const existingHash = await sha256File(target);
    if (existingHash === expectedSha256) {
      console.log(`Bundled Qwen model verified (${(existing.size / 1024 / 1024).toFixed(0)} MB, SHA-256 matched).`);
      process.exit(0);
    }
    console.warn("The existing Qwen model did not match the reviewed SHA-256; downloading a verified replacement before updating it.");
  }

  await mkdir(dirname(target), { recursive: true });
  console.log("Fetching the Qwen model for this Android build (~347 MB). The file is ignored by Git.");
  const response = await fetch(modelUrl, { redirect: "follow" });
  if (!response.ok || !response.body) throw new Error(`Model download failed (${response.status} ${response.statusText}).`);
  const expectedBytes = Number(response.headers.get("content-length")) || 0;
  if (expectedBytes && (expectedBytes < minimumBytes || expectedBytes > maximumBytes)) {
    throw new Error(`Unexpected model size from the host (${expectedBytes} bytes).`);
  }

  let downloaded = 0;
  let lastReport = 0;
  const modelHash = createHash("sha256");
  const reportProgress = new Transform({
    transform(chunk, _encoding, callback) {
      downloaded += chunk.length;
      modelHash.update(chunk);
      const now = Date.now();
      if (now - lastReport > 3000) {
        const percent = expectedBytes ? ` ${Math.min(100, Math.round(downloaded / expectedBytes * 100))}%` : "";
        process.stdout.write(`Downloaded ${(downloaded / 1024 / 1024).toFixed(0)} MB${percent}\r`);
        lastReport = now;
      }
      callback(null, chunk);
    },
  });
  await pipeline(Readable.fromWeb(response.body), reportProgress, createWriteStream(temporary));
  if (downloaded < minimumBytes || downloaded > maximumBytes || (expectedBytes && downloaded !== expectedBytes)) {
    throw new Error(`The model download was incomplete or had an unexpected size (${downloaded} bytes).`);
  }
  if (modelHash.digest("hex") !== expectedSha256) {
    throw new Error("The model download did not match the reviewed SHA-256; refusing to install it.");
  }
  await rename(temporary, target);
  console.log(`\nQwen is ready for the Android APK (${(downloaded / 1024 / 1024).toFixed(0)} MB).`);
} catch (error) {
  await rm(temporary, { force: true });
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
