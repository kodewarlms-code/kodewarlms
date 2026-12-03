import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, rmdir, stat, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import ffmpegPath from "ffmpeg-static";
import { fileTypeFromFile } from "file-type";
import { extractLastGifFrame } from "../services/imageProcessing.service.js";

function runFfmpeg(args, { captureOutput = false } = {}) {
  return new Promise((resolve, reject) => {
    const process = spawn(ffmpegPath, args, {
      windowsHide: true,
      stdio: ["ignore", captureOutput ? "pipe" : "ignore", "pipe"],
    });
    const output = [];
    let stderr = "";

    if (captureOutput) {
      process.stdout.on("data", (chunk) => output.push(chunk));
    }
    process.stderr.setEncoding("utf8");
    process.stderr.on("data", (chunk) => {
      stderr += chunk;
    });

    process.once("error", reject);
    process.once("close", (exitCode) => {
      if (exitCode === 0) {
        resolve(captureOutput ? Buffer.concat(output) : undefined);
      } else {
        reject(new Error(`FFmpeg exited with ${exitCode}: ${stderr}`));
      }
    });
  });
}

test("extracts the last GIF frame as a static PNG", async (context) => {
  const workDir = await mkdtemp(path.join(tmpdir(), "kodewar-image-test-"));
  const gifPath = path.join(workDir, "animated.gif");
  let pngPath;

  context.after(async () => {
    await Promise.all(
      [gifPath, pngPath]
        .filter(Boolean)
        .map((filePath) => unlink(filePath).catch(() => {}))
    );
    await rmdir(workDir).catch(() => {});
  });

  await runFfmpeg([
    "-hide_banner",
    "-loglevel",
    "error",
    "-f",
    "lavfi",
    "-i",
    "color=c=red:s=32x32:r=1:d=1",
    "-f",
    "lavfi",
    "-i",
    "color=c=blue:s=32x32:r=1:d=1",
    "-filter_complex",
    "[0:v][1:v]concat=n=2:v=1:a=0,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse",
    "-loop",
    "0",
    "-y",
    gifPath,
  ]);

  const image = await extractLastGifFrame(gifPath);
  pngPath = image.path;

  assert.ok(image.size > 0);
  assert.equal((await fileTypeFromFile(pngPath))?.mime, "image/png");

  const pixel = await runFfmpeg(
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-i",
      pngPath,
      "-vf",
      "scale=1:1,format=rgb24",
      "-frames:v",
      "1",
      "-f",
      "rawvideo",
      "pipe:1",
    ],
    { captureOutput: true }
  );
  assert.ok(pixel[2] > pixel[0], "the extracted frame should be blue");
});
