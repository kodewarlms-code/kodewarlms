import { useState } from "react";

function isGifThumbnail(url) {
  if (!url) return false;

  try {
    return new URL(url, "https://course-artwork.invalid")
      .pathname.toLowerCase()
      .endsWith(".gif");
  } catch {
    return false;
  }
}

function CourseThumbnail({ course, priority }) {
  const [imageFailed, setImageFailed] = useState(false);
  const thumbnailUrl = course.thumbnailUrl;

  return thumbnailUrl && !isGifThumbnail(thumbnailUrl) && !imageFailed ? (
    <img
      src={thumbnailUrl}
      alt=""
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      onError={() => setImageFailed(true)}
      className="absolute inset-0 h-full w-full object-cover"
    />
  ) : (
    <div
      className="absolute inset-0 bg-[radial-gradient(ellipse_at_55%_48%,rgba(0,132,255,0.42),transparent_58%),linear-gradient(145deg,#082d66_0%,#041a3a_48%,#031127_100%)]"
      aria-hidden="true"
    />
  );
}

export default function CourseArtwork({
  course,
  className = "",
  priority = false,
}) {
  return (
    <div
      className={`relative h-full min-h-0 w-full overflow-hidden bg-[#061a37] ${className}`}
      role="img"
      aria-label={`${course.title} course thumbnail`}
    >
      <CourseThumbnail
        key={`${course.id ?? course.title}:${course.thumbnailUrl || ""}`}
        course={course}
        priority={priority}
      />
    </div>
  );
}
