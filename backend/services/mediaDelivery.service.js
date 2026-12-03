import { unlink } from "node:fs/promises";
import { replaceCourseThumbnailUrl } from "../models/course.model.js";
import {
  createB2DownloadUrl,
  downloadB2Object,
  uploadMediaToB2,
} from "./b2Storage.service.js";
import { extractLastGifFrameFromBuffer } from "./imageProcessing.service.js";

const convertedGifThumbnails = new Map();

function isStoredGifThumbnail(url) {
  try {
    const parsed = new URL(url);
    return (
      /^f\d{3}\.backblazeb2\.com$/i.test(parsed.hostname) &&
      parsed.pathname.toLowerCase().endsWith(".gif")
    );
  } catch {
    return false;
  }
}

async function getStaticGifThumbnailUrl(url) {
  let conversion = convertedGifThumbnails.get(url);
  if (!conversion) {
    conversion = (async () => {
      const source = await downloadB2Object(url);
      const staticImage = await extractLastGifFrameFromBuffer(source);

      try {
        const uploaded = await uploadMediaToB2(staticImage.path, {
          kind: "image",
          contentType: "image/png",
          extension: "png",
          size: staticImage.size,
        });
        return uploaded.url;
      } finally {
        try {
          await unlink(staticImage.path);
        } catch (error) {
          if (error.code !== "ENOENT") {
            console.error("[GIF THUMBNAIL CLEANUP]", error);
          }
        }
      }
    })();
    convertedGifThumbnails.set(url, conversion);
  }

  try {
    return await conversion;
  } catch (error) {
    convertedGifThumbnails.delete(url);
    throw error;
  }
}

async function normalizeCourseThumbnail(course) {
  let thumbnailUrl = course.thumbnailUrl;
  if (isStoredGifThumbnail(thumbnailUrl)) {
    thumbnailUrl = await getStaticGifThumbnailUrl(thumbnailUrl);
    if (course.id != null) {
      await replaceCourseThumbnailUrl(
        course.id,
        course.thumbnailUrl,
        thumbnailUrl
      );
    }
  }

  return thumbnailUrl;
}

export async function signCourseThumbnail(course) {
  if (!course?.thumbnailUrl) return course;

  const thumbnailUrl = await normalizeCourseThumbnail(course);
  return {
    ...course,
    thumbnailUrl: await createB2DownloadUrl(thumbnailUrl),
  };
}

export async function signCourseThumbnails(courses) {
  return Promise.all(courses.map(signCourseThumbnail));
}

export async function addCourseThumbnailPreview(course) {
  if (!course) return course;
  const thumbnailUrl = await normalizeCourseThumbnail(course);

  return {
    ...course,
    thumbnailUrl,
    thumbnailPreviewUrl: await createB2DownloadUrl(thumbnailUrl),
  };
}

export async function signLessonVideo(lesson) {
  if (
    lesson?.isUnlocked !== true ||
    lesson.videoProvider !== "backblaze" ||
    !lesson.videoUrl
  ) {
    return lesson;
  }

  return {
    ...lesson,
    videoUrl: await createB2DownloadUrl(lesson.videoUrl),
  };
}

export async function signModuleVideos(modules) {
  return Promise.all(
    modules.map(async (module) => ({
      ...module,
      lessons: await Promise.all(module.lessons.map(signLessonVideo)),
    }))
  );
}
