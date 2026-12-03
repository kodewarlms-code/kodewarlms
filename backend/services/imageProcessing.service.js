import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { stat, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import ffmpegPath from "ffmpeg-static";
import { ApiError } from "../utils/ApiError.js";

const processingTimeoutMs = 30_000;

function runFfmpeg(inputPath, outputPath) {
  return new Promise((resolve, reject) => {
    if (!ffmpegPath) {
      reject(
        new ApiError(503, "Image processing is unavailable on this server.")
      );
      return;
    }

    const process = spawn(
      ffmpegPath,
      [
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-i",
        inputPath,
        "-vf",
        "reverse",
        "-frames:v",
        "1",
        outputPath,
      ],
      { windowsHide: true, stdio: ["ignore", "ignore", "pipe"] }
    );
    let stderr = "";
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      process.kill("SIGKILL");
    }, processingTimeoutMs);

    process.stderr.setEncoding("utf8");
    process.stderr.on("data", (chunk) => {
      stderr = `${stderr}${chunk}`.slice(-2000);
    });

    process.once("error", (error) => {
      clearTimeout(timeout);
      console.error("[IMAGE PROCESSING START ERROR]", error.message);
      reject(new ApiError(503, "Could not start image processing."));
    });

    process.once("close", (exitCode) => {
      clearTimeout(timeout);
      if (timedOut) {
        reject(new ApiError(504, "GIF thumbnail processing took too long."));
        return;
      }

      if (exitCode === 0) {
        resolve();
        return;
      }

      console.error("[IMAGE PROCESSING ERROR]", {
        exitCode,
        stderr: stderr.trim(),
      });
      reject(
        new ApiError(422, "Could not create a static image from this GIF.")
      );
    });
  });
}

export async function extractLastGifFrame(inputPath) {
  const outputPath = path.join(tmpdir(), `${randomUUID()}.png`);

  try {
    await runFfmpeg(inputPath, outputPath);
    const output = await stat(outputPath);

    if (output.size === 0) {
      throw new ApiError(422, "GIF conversion produced an empty image.");
    }

    return { path: outputPath, size: output.size };
  } catch (error) {
    try {
      await unlink(outputPath);
    } catch (cleanupError) {
      if (cleanupError.code !== "ENOENT") {
        console.error("[IMAGE PROCESSING CLEANUP]", cleanupError);
      }
    }
    throw error;
  }
}

export async function extractLastGifFrameFromBuffer(buffer) {
  const inputPath = path.join(tmpdir(), `${randomUUID()}.gif`);

  await writeFile(inputPath, buffer);
  try {
    return await extractLastGifFrame(inputPath);
  } finally {
    try {
      await unlink(inputPath);
    } catch (error) {
      if (error.code !== "ENOENT") {
        console.error("[GIF INPUT CLEANUP]", error);
      }
    }
  }
}
