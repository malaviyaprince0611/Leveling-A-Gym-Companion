import { createWriteStream } from "node:fs";
import { mkdir, rename, rm, stat } from "node:fs/promises";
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

try {
  const existing = await stat(target).catch(() => null);
  if (existing && existing.size >= minimumBytes && existing.size <= maximumBytes) {
    console.log(`Bundled Qwen model already present (${(existing.size / 1024 / 1024).toFixed(0)} MB).`);
    process.exit(0);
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
  const reportProgress = new Transform({
    transform(chunk, _encoding, callback) {
      downloaded += chunk.length;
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
  await rename(temporary, target);
  console.log(`\nQwen is ready for the Android APK (${(downloaded / 1024 / 1024).toFixed(0)} MB).`);
} catch (error) {
  await rm(temporary, { force: true });
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
