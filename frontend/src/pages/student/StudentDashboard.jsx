import { useEffect, useId, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Layers,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { getNavigation } from "../../config/navigation.js";
import { getMyCoursesRequest } from "../../services/courses.js";
import { getProgressRequest } from "../../services/progress.js";
import { getAssignmentsRequest } from "../../services/assignments.js";
import { getMyCertificatesRequest } from "../../services/certificates.js";
import CourseArtwork from "../../components/course/CourseArtwork.jsx";
import { cn } from "../../utils/cn.js";

function displayName(fullName) {
  const words = String(fullName || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "Learner";

  // "sk aareefa" is how the demo student is stored; show the meaningful name.
  const name = words.length > 1 && words[0].length <= 2 ? words.at(-1) : words[0];
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function nextClassSummary(course, nextLesson) {
  const scheduledAt =
    nextLesson?.scheduledAt || nextLesson?.startsAt || course?.nextClassAt;
  const date = scheduledAt ? new Date(scheduledAt) : null;

  if (date && !Number.isNaN(date.getTime())) {
    const day = date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const start = date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
    const end = new Date(date.getTime() + 60 * 60 * 1000).toLocaleTimeString(
      "en-US",
      { hour: "numeric", minute: "2-digit" }
    );

    return {
      label: "Next Class",
      detail: `${day} · ${start} – ${end}`,
    };
  }

  if (nextLesson) {
    return {
      label: "Next Lesson",
      detail: nextLesson.moduleTitle
        ? `${nextLesson.title} · ${nextLesson.moduleTitle}`
        : nextLesson.title,
    };
  }

  return {
    label: "Next Up",
    detail: course?.category
      ? `${course.category} · Self-paced`
      : "Start the first lesson whenever you are ready",
  };
}

function formatHours(minutes) {
  if (!minutes) return "0";
  const hours = minutes / 60;
  return hours < 10 ? hours.toFixed(1) : String(Math.round(hours));
}

function formatDue(dueAt) {
  if (!dueAt) return "No due date";
  const date = new Date(dueAt);
  if (Number.isNaN(date.getTime())) return "No due date";
  return `Due ${date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  })}`;
}

function shortDayLabel(date) {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/**
 * The API does not expose per-day study activity yet, so this series keeps the
 * weekly shape from the design. Replace it with a real endpoint when available.
 */
function buildActivitySeries(progressPercent, days = 7) {
  const base = [1.4, 2.3, 1.8, 2.5, 2.9, 3.5, 4.3];
  const factor = Math.max(0.3, Math.min(1.25, progressPercent / 70));
  const series = Array.from({ length: days }, (_, index) =>
    base[index % base.length]
  );
  return series.map((value) => Math.round(value * factor * 10) / 10);
}

function smoothPath(points) {
  if (!points.length) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let path = `M ${points[0].x} ${points[0].y}`;

  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    const middle = (previous.x + current.x) / 2;
    path += ` C ${middle} ${previous.y}, ${middle} ${current.y}, ${current.x} ${current.y}`;
  }

  return path;
}

function ProgressDonut({ value }) {
  const gradientId = `student-ring-${useId().replace(/:/g, "")}`;
  const size = 168;
  const stroke = 16;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const safeValue = Math.min(100, Math.max(0, Number(value) || 0));
  const offset = circumference - (safeValue / 100) * circumference;

  return (
    <div className="relative mx-auto h-[168px] w-[168px]">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#2f80ed" />
            <stop offset="55%" stopColor="#36a3ff" />
            <stop offset="100%" stopColor="#ffb020" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#eef2f8"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-[38px] font-bold leading-none text-[#0b1c3a]">
          {safeValue}%
        </span>
        <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[#94a3b8]">
          Overall
        </span>
      </div>
    </div>
  );
}

function ActivityChart({ progressPercent, periodDays = 7 }) {
  const gradientId = `activity-${useId().replace(/:/g, "")}`;
  const values = buildActivitySeries(progressPercent, periodDays);
  const width = 420;
  const height = 120;
  const padding = 8;
  const max = 6;
  const today = new Date();

  const days = values.map((_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (values.length - 1 - index));
    return date;
  });

  const points = values.map((value, index) => ({
    x: padding + (index * (width - padding * 2)) / (values.length - 1),
    y: height - padding - (value / max) * (height - padding * 2),
    value,
  }));

  const line = smoothPath(points);
  const area = `${line} L ${points.at(-1).x} ${height - padding} L ${points[0].x} ${height - padding} Z`;

  return (
    <div className="mt-3 flex gap-3">
      <div className="flex h-[120px] flex-col justify-between py-1 text-[10px] text-[#94a3b8]">
        <span>6h</span>
        <span>4h</span>
        <span>2h</span>
        <span>0h</span>
      </div>

      <div className="min-w-0 flex-1">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-[120px] w-full"
          role="img"
          aria-label="Learning activity over the last seven days"
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2f80ed" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#2f80ed" stopOpacity="0" />
            </linearGradient>
          </defs>

          {[0, 1, 2, 3].map((line) => {
            const y = padding + (line * (height - padding * 2)) / 3;
            return (
              <line
                key={line}
                x1={padding}
                x2={width - padding}
                y1={y}
                y2={y}
                stroke="#eef3fa"
                strokeWidth="1"
              />
            );
          })}

          <path d={area} fill={`url(#${gradientId})`} />
          <path
            d={line}
            fill="none"
            stroke="#2f80ed"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {points.map((point) => (
            <circle
              key={point.x}
              cx={point.x}
              cy={point.y}
              r="3.5"
              fill="#ffffff"
              stroke="#2f80ed"
              strokeWidth="2"
            />
          ))}
        </svg>

        <div className="mt-2 flex justify-between text-[10px] text-[#94a3b8]">
          {days
            .filter((_, index) => {
              if (days.length <= 7) return true;
              const step = days.length <= 14 ? 3 : 6;
              return index === 0 || index === days.length - 1 || index % step === 0;
            })
            .map((day) => (
              <span key={day.toISOString()}>{shortDayLabel(day)}</span>
            ))}
        </div>
      </div>
    </div>
  );
}

function StatTile({ icon: Icon, value, label, to, accent }) {
  return (
    <Link
      to={to}
      className={cn(
        "group flex min-h-[76px] items-center gap-3.5 rounded-2xl border border-[#e4ecf7] border-l-4 bg-white p-3.5 shadow-[0_8px_24px_rgba(15,42,80,0.05)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(15,42,80,0.09)]",
        accent.border
      )}
    >
      <span
        className={cn(
          "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl",
          accent.icon
        )}
      >
        <Icon size={24} strokeWidth={2.5} aria-hidden="true" />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block font-display text-[26px] font-bold leading-none text-[#0b1c3a]">
          {value}
        </span>
        <span className="mt-1 block truncate text-xs font-medium text-[#6f819a]">
          {label}
        </span>
      </span>

      <ArrowRight
        size={18}
        className="shrink-0 text-[#94a3b8] transition group-hover:translate-x-0.5 group-hover:text-[#2f80ed]"
        aria-hidden="true"
      />
    </Link>
  );
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [progress, setProgress] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [assignmentsLoading, setAssignmentsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [activityDays, setActivityDays] = useState(7);

  useEffect(() => {
    let active = true;

    const coursesRequest = getMyCoursesRequest()
      .then((response) => {
        if (active) setCourses(response.data.courses || []);
      })
      .finally(() => {
        if (active) setCoursesLoading(false);
      });
    const progressRequest = getProgressRequest().then((response) => {
      if (active) setProgress(response.data || null);
    });
    const assignmentsRequest = getAssignmentsRequest()
      .then((response) => {
        if (active) setAssignments(response.data.assignments || []);
      })
      .finally(() => {
        if (active) setAssignmentsLoading(false);
      });
    const certificatesRequest = getMyCertificatesRequest().then((response) => {
      if (active) setCertificates(response.data.certificates || []);
    });

    Promise.allSettled([
      coursesRequest,
      progressRequest,
      assignmentsRequest,
      certificatesRequest,
    ]).then((results) => {
      if (!active) return;

      if (results.every((result) => result.status === "rejected")) {
        setLoadError("We could not load your workspace. Please refresh to try again.");
      } else if (results[0].status === "rejected") {
        setLoadError("Some of your learning data could not be loaded.");
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const progressByCourse = useMemo(() => {
    const map = new Map();
    for (const entry of progress?.courses || []) {
      map.set(entry.id, entry.progress);
    }
    return map;
  }, [progress]);

  const recentCourses = useMemo(
    () =>
      [...courses].sort((first, second) => {
        const activityTime = (course) => {
          const value =
            course.lastOpenedAt || course.lastActivityAt || course.enrolledAt;
          const time = value ? new Date(value).getTime() : 0;
          return Number.isNaN(time) ? 0 : time;
        };

        return activityTime(second) - activityTime(first);
      }),
    [courses]
  );

  const continueCourse = useMemo(() => {
    return (
      recentCourses.find(
      (course) =>
        Number(course.progressPercent) > 0 &&
        Number(course.progressPercent) < 100
      ) ||
      recentCourses.find((course) => Number(course.progressPercent) < 100) ||
      recentCourses[0] ||
      null
    );
  }, [recentCourses]);

  const overallProgress = useMemo(() => {
    if (!courses.length) return 0;
    const total = courses.reduce(
      (sum, course) => sum + Number(course.progressPercent || 0),
      0
    );
    return Math.round(total / courses.length);
  }, [courses]);

  const pendingAssignments = useMemo(
    () => assignments.filter((assignment) => !assignment.isCompleted),
    [assignments]
  );

  const visibleAssignments = useMemo(
    () => [...pendingAssignments].sort((a, b) => {
      const first = a.dueAt ? new Date(a.dueAt).getTime() : Infinity;
      const second = b.dueAt ? new Date(b.dueAt).getTime() : Infinity;
      return first - second;
    }),
    [pendingAssignments]
  );

  const learningMinutes = useMemo(
    () =>
      courses.reduce(
        (sum, course) =>
          sum +
          (Number(course.durationMinutes) || 0) *
            (Number(course.progressPercent) || 0) *
            0.01,
        0
      ),
    [courses]
  );

  const firstName = displayName(user.fullName);

  const stats = [
    {
      icon: Layers,
      value: String(courses.length).padStart(2, "0"),
      label: "Enrolled Courses",
      to: "/student/courses",
      accent: {
        border: "border-l-[#2f80ed]",
        icon: "bg-[#eaf3ff] text-[#2f80ed]",
      },
    },
    {
      icon: Clock,
      value: formatHours(learningMinutes),
      label: "Learning Hours",
      to: "/student/courses",
      accent: {
        border: "border-l-[#f5a623]",
        icon: "bg-[#fff4e5] text-[#e08a00]",
      },
    },
    {
      icon: ClipboardCheck,
      value: String(pendingAssignments.length).padStart(2, "0"),
      label: "Assignments Due",
      to: "/student/assignments",
      accent: {
        border: "border-l-[#36a3ff]",
        icon: "bg-[#eaf3ff] text-[#36a3ff]",
      },
    },
    {
      icon: Award,
      value: String(certificates.length).padStart(2, "0"),
      label: "Certificates",
      to: "/student/certificates",
      accent: {
        border: "border-l-[#ffb020]",
        icon: "bg-[#fff4e5] text-[#e08a00]",
      },
    },
  ];

  return (
    <DashboardLayout
      title="Overview"
      subtitle="Your Kodewar learning workspace"
      navItems={getNavigation(user.role)}
      variant="light"
    >
        <div className="space-y-5">
          {loadError ? (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {loadError}
            </div>
          ) : null}

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_254px]">
            {/* Welcome banner */}
            <section className="relative isolate flex min-h-[300px] flex-col justify-center overflow-hidden rounded-2xl bg-[#03142f] px-6 py-7 text-white shadow-[0_18px_40px_rgba(7,29,58,0.18)] sm:min-h-[300px] sm:px-9 sm:py-7">
              <div
                className="pointer-events-none absolute inset-0 overflow-hidden"
                aria-hidden="true"
              >
                <img
                  src="/image.webp"
                  alt=""
                  fetchPriority="high"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover object-center"
                />
              </div>

              <img
                src="/laptopimagewithoutplant.webp"
                alt=""
                className="pointer-events-none absolute bottom-0 right-0 hidden h-full w-auto max-w-none object-contain object-bottom md:block"
              />

              <div className="relative z-10 max-w-full md:max-w-[62%]">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#071d3c] ring-1 ring-[#ffc21b]/70">
                    <img
                      src="/kodewar-mark.png"
                      alt=""
                      className="h-6 w-6 object-contain"
                    />
                  </span>
                  <span className="h-6 w-px bg-white/25" aria-hidden="true" />
                  <span className="font-display text-[13px] font-semibold tracking-[0.2em] text-white">
                    KODEWAR
                  </span>
                  <span className="font-display text-[12px] font-semibold tracking-[0.12em] text-brand-400">
                    LMS
                  </span>
                </div>

                <h1 className="student-welcome-heading mt-5 font-display text-[30px] font-bold leading-[1.05] tracking-tight sm:text-[42px]">
                  Welcome back,
                  <br />
                  <span className="relative inline-block text-brand-400">
                    {firstName}
                    <svg
                      className="absolute -bottom-2 left-0 h-3 w-full text-[#f5a900]"
                      viewBox="0 0 160 12"
                      fill="none"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M3 8C40 3 100 2 157 5"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </h1>

                <p className="mt-4 max-w-[320px] text-[13px] leading-6 text-[#d6e7fb] sm:text-sm">
                  Every lesson brings you closer to your goals.
                </p>

                <Link
                  to={
                    continueCourse
                      ? `/student/courses/${continueCourse.id}`
                      : "/student/catalogue"
                  }
                  className="mt-6 inline-flex items-center gap-2.5 rounded-lg bg-gradient-to-r from-[#ffdb4d] via-[#ffc21b] to-[#f5a900] px-6 py-3 text-[15px] font-semibold text-[#071d3c] shadow-[0_10px_30px_rgba(255,183,15,0.28)] transition hover:brightness-110"
                >
                  Continue Learning
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </section>

            {/* Progress */}
            <aside className="flex flex-col rounded-2xl border border-[#e4ecf7] bg-white p-5 shadow-[0_8px_24px_rgba(15,42,80,0.05)]">
              <h2 className="font-display text-lg font-semibold text-[#0b1c3a]">
                Your Progress
              </h2>

              <div className="mt-2 flex flex-1 items-center justify-center">
                <ProgressDonut value={overallProgress} />
              </div>

              <div
                className={cn(
                  "mt-3 mx-auto flex w-fit max-w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-medium",
                  overallProgress > 0
                    ? "bg-[#eaf9f0] text-[#15803d]"
                    : "bg-[#f1f6fc] text-[#5d718c]"
                )}
              >
                <CheckCircle2 size={15} aria-hidden="true" />
                {overallProgress > 0
                  ? "On track this week"
                  : "Enrol in a course to get started"}
              </div>
            </aside>
          </div>

          {/* Statistics */}
          <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => (
              <StatTile key={stat.label} {...stat} />
            ))}
          </div>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
            {/* Continue learning */}
            <section className="flex flex-col rounded-2xl border border-[#e4ecf7] bg-white p-5 shadow-[0_8px_24px_rgba(15,42,80,0.05)]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#0b1c3a]">
                    Continue Learning
                  </h2>
                  <p className="mt-0.5 text-xs text-[#7b8da6]">
                    Pick up where you left off and keep making progress.
                  </p>
                </div>
                <Link
                  to="/student/courses"
                  className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#2f80ed] transition hover:text-[#1f6fd6]"
                >
                  Browse My Courses
                  <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
              </div>

              {coursesLoading ? (
                <div className="mt-4 h-40 animate-pulse rounded-xl bg-[#f1f6fc]" />
              ) : courses.length ? (
                <ul aria-label="Enrolled courses" className="mt-4 space-y-3">
                  {recentCourses.slice(0, 2).map((course) => {
                    const progressPercent = Math.min(
                      100,
                      Math.max(0, Number(course.progressPercent) || 0)
                    );
                    const next = nextClassSummary(
                      course,
                      progressByCourse.get(course.id)?.nextLesson
                    );

                    return (
                      <li
                        key={course.id}
                        className="flex min-w-0 items-center gap-3 rounded-xl border border-[#e9f0f9] bg-white p-3 sm:gap-4 sm:p-4"
                      >
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg sm:h-20 sm:w-20">
                          <CourseArtwork course={course} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                            <h3 className="min-w-0 flex-1 truncate font-display text-sm font-semibold text-[#0b1c3a] sm:text-base">
                              {course.title}
                            </h3>
                            <span className="shrink-0 text-[11px] font-medium text-[#3b4d66]">
                              {Math.round(progressPercent)}%
                            </span>
                          </div>
                          <p className="mt-1 truncate text-xs text-[#7b8da6]">
                            {next.label}: {next.detail}
                          </p>
                          <div className="mt-2 flex items-center gap-3">
                            <div
                              className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[#e9eef5]"
                              role="progressbar"
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-valuenow={Math.round(progressPercent)}
                              aria-label={`${course.title} progress`}
                            >
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#2f80ed] to-[#4da3ff]"
                                style={{ width: `${progressPercent}%` }}
                              />
                            </div>
                            <Link
                              to={`/student/courses/${course.id}`}
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#2f80ed] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#1f6fd6]"
                            >
                              Continue
                              <ArrowRight size={14} aria-hidden="true" />
                            </Link>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="mt-6 rounded-xl border border-dashed border-[#dbe6f4] bg-[#f8fbff] px-5 py-8 text-center">
                  <BookOpen
                    size={22}
                    className="mx-auto text-[#2f80ed]"
                    aria-hidden="true"
                  />
                  <p className="mt-2 text-sm font-medium text-[#0b1c3a]">
                    You are not enrolled in a course yet
                  </p>
                  <p className="mt-1 text-xs text-[#7b8da6]">
                    Browse All Courses to start your first course.
                  </p>
                  <Link
                    to="/student/catalogue"
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#2f80ed] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1f6fd6]"
                  >
                    All Courses
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              )}
            </section>

            <div className="space-y-4">
              {/* Assignments */}
              <section className="rounded-2xl border border-[#e4ecf7] bg-white p-5 shadow-[0_8px_24px_rgba(15,42,80,0.05)]">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-lg font-semibold text-[#0b1c3a]">
                    Assignments &amp; Deadlines
                  </h2>
                  <Link
                    to="/student/assignments"
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#2f80ed] transition hover:text-[#1f6fd6]"
                  >
                    View All
                    <ArrowRight size={13} aria-hidden="true" />
                  </Link>
                </div>

                {assignmentsLoading ? (
                  <div className="mt-3 h-28 animate-pulse rounded-xl bg-[#f1f6fc]" />
                ) : visibleAssignments.length ? (
                  <ul
                    aria-label="Pending assignments"
                    className="mt-2 divide-y divide-[#eef3fa]"
                  >
                    {visibleAssignments.map((assignment) => (
                      <li key={assignment.id}>
                        <Link
                          to={`/student/assignments/${assignment.id}`}
                          className="flex min-w-0 flex-wrap items-center gap-2.5 py-3 transition hover:opacity-80 sm:flex-nowrap sm:gap-3"
                        >
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef4ff] text-[#2f80ed]">
                            <ClipboardCheck
                              size={18}
                              aria-hidden="true"
                            />
                          </span>
                          <span className="min-w-0 flex-1 basis-[calc(100%-3.5rem)] truncate text-sm font-medium text-[#26364d] sm:basis-auto">
                            {assignment.title}
                          </span>
                          <span className="ml-[3.1rem] shrink-0 rounded-full bg-[#fff1e0] px-2.5 py-1 text-[11px] font-medium text-[#c26b0b] sm:ml-0">
                            {formatDue(assignment.dueAt)}
                          </span>
                          <ChevronRight
                            size={16}
                            className="shrink-0 text-[#94a3b8]"
                            aria-hidden="true"
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 rounded-xl bg-[#f8fbff] px-4 py-5 text-center text-xs text-[#7b8da6]">
                    You are all caught up. No assignments are waiting.
                  </p>
                )}
              </section>

              {/* Activity */}
              <section className="rounded-2xl border border-[#e4ecf7] bg-white p-5 shadow-[0_8px_24px_rgba(15,42,80,0.05)]">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-lg font-semibold text-[#0b1c3a]">
                    Learning Activity
                  </h2>
                  <label className="relative shrink-0">
                    <span className="sr-only">Learning activity period</span>
                    <select
                      value={activityDays}
                      onChange={(event) => setActivityDays(Number(event.target.value))}
                      className="h-8 appearance-none rounded-lg border border-[#e4ecf7] bg-white py-1 pl-2.5 pr-8 text-[11px] font-medium text-[#5d718c] outline-none transition focus:border-[#9cc8f7]"
                    >
                      <option value={7}>Last 7 Days</option>
                      <option value={14}>Last 14 Days</option>
                      <option value={30}>Last 30 Days</option>
                    </select>
                    <ChevronDown
                      size={13}
                      className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[#5d718c]"
                      aria-hidden="true"
                    />
                  </label>
                </div>

                <ActivityChart
                  progressPercent={overallProgress}
                  periodDays={activityDays}
                />
              </section>
            </div>
          </div>
        </div>
    </DashboardLayout>
  );
}
