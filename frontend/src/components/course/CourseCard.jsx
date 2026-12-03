import { BookOpen, Clock, PlayCircle, PlusCircle, Signal } from "lucide-react";
import { Card } from "../ui/Card.jsx";
import Badge from "../ui/Badge.jsx";
import ProgressBar from "../ui/ProgressBar.jsx";
import Button from "../ui/Button.jsx";
import CourseArtwork from "./CourseArtwork.jsx";
import { cn } from "../../utils/cn.js";

const statusTones = {
  "In progress": "brand",
  Completed: "success",
  "Not started": "neutral",
  Available: "neutral",
};

/**
 * Course card shared by the course catalogue and design-system preview.
 */
export default function CourseCard({
  course,
  onContinue,
  onEnroll,
  isEnrolled = true,
  showProgress = true,
  actionDisabled = false,
  actionLoading = false,
  showEnrollmentStatus = false,
  light = false,
}) {
  const {
    title,
    description,
    category = "Course",
    level = "Beginner",
    lessonCount = 0,
    duration = "",
    progress = 0,
    status = "Not started",
  } = course;

  return (
    <Card
      className={cn(
        "group flex h-full flex-col overflow-hidden transition duration-200",
        light
          ? "border-[#d8e6f8] bg-none bg-white/95 shadow-[0_12px_28px_rgba(15,42,80,0.12)] hover:-translate-y-1 hover:border-[#9bb7da] hover:shadow-[0_18px_36px_rgba(15,42,80,0.16)]"
          : "hover:border-ink-600"
      )}
    >
      <div
        className={cn(
          "relative h-40 overflow-hidden p-4",
          light && "bg-[#061a37]"
        )}
      >
        <CourseArtwork course={course} className="absolute inset-0" />

        <div className="relative z-[4] flex w-full items-center justify-between gap-2">
          <Badge tone="brand" light={light}>{category}</Badge>
          <Badge
            tone={statusTones[isEnrolled ? status : "Available"] || "neutral"}
            dot
            light={light}
          >
            {isEnrolled
              ? showEnrollmentStatus
                ? "Already enrolled"
                : status
              : "Available"}
          </Badge>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3
          className={cn(
            "line-clamp-1 font-display text-base font-semibold text-white",
            light && "font-semibold text-[#0b1c3a]"
          )}
        >
          {title}
        </h3>
        <p
          className={cn(
            "mt-1.5 line-clamp-2 text-xs leading-5 text-mist-500",
            light && "text-[#637590]"
          )}
        >
          {description}
        </p>

        <div
          className={cn(
            "mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-mist-500",
            light && "text-[#637590]"
          )}
        >
          <span className="inline-flex items-center gap-1.5">
            <BookOpen size={13} aria-hidden="true" />
            {lessonCount} lessons
          </span>
          {duration ? (
            <span className="inline-flex items-center gap-1.5">
              <Clock size={13} aria-hidden="true" />
              {duration}
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1.5">
            <Signal size={13} aria-hidden="true" />
            {level}
          </span>
        </div>

        {showProgress ? (
          <ProgressBar
            value={progress}
            label="Course progress"
            className="mt-5"
            light={light}
          />
        ) : null}

        <div className="mt-auto pt-5">
          <Button
            variant={isEnrolled ? "secondary" : "primary"}
            fullWidth
            loading={actionLoading}
            icon={isEnrolled ? PlayCircle : PlusCircle}
            disabled={actionDisabled}
            light={light}
            onClick={() =>
              isEnrolled ? onContinue?.(course) : onEnroll?.(course)
            }
          >
            {isEnrolled
              ? showEnrollmentStatus
                ? "Open course"
                : progress > 0
                  ? "Continue learning"
                  : "Open course"
              : "Enrol in course"}
          </Button>
        </div>
      </div>
    </Card>
  );
}
