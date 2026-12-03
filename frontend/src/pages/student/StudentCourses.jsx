import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Clock,
  GraduationCap,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout.jsx";
import StudentPageTitle from "../../components/layout/StudentPageTitle.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { getNavigation } from "../../config/navigation.js";
import CourseArtwork from "../../components/course/CourseArtwork.jsx";
import SearchField from "../../components/ui/SearchField.jsx";
import {
  enrollInCourseRequest,
  getCourseCatalogueRequest,
  getMyCoursesRequest,
} from "../../services/courses.js";

function formatDuration(minutes) {
  if (!minutes) return "";
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (!hours) return `${remainingMinutes} min`;
  return remainingMinutes
    ? `${hours} hr ${remainingMinutes} min`
    : `${hours} hr`;
}

function EnrolledCourseCard({
  course,
  onOpen,
  catalogueMode = false,
  isEnrolled = true,
  onEnroll,
  actionLoading = false,
  priority = false,
}) {
  const progress = Math.min(
    100,
    Math.max(0, Number(course.progressPercent) || 0)
  );
  const isComplete = Boolean(course.isComplete) || progress >= 100;
  const duration = formatDuration(course.durationMinutes);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-[#d8e6f8] bg-white shadow-[0_12px_28px_rgba(15,42,80,0.12)] transition duration-200 hover:-translate-y-1 hover:border-[#9bb7da] hover:shadow-[0_18px_36px_rgba(15,42,80,0.16)]">
      <div className="relative aspect-[16/10] shrink-0 overflow-hidden bg-[#061a37]">
        <CourseArtwork course={course} priority={priority} />

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#061a37]/70 via-transparent to-[#061a37]/20" />
        <span className="absolute left-3 top-3 inline-flex items-center rounded-full border border-white/70 bg-white/95 px-3 py-1 text-[11px] font-semibold text-[#1b2b45] shadow-sm">
          {course.category || "Course"}
        </span>
        <span
          className={`absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold shadow-sm ${
            catalogueMode
              ? isEnrolled
                ? "border-[#a7ddc0] bg-[#ecfdf3] text-[#137044]"
                : "border-[#c9d8ee] bg-white/95 text-[#526782]"
              : isComplete
                ? "border-[#a7ddc0] bg-[#ecfdf3] text-[#137044]"
                : "border-[#f1d28d] bg-[#fff8e6] text-[#956000]"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              catalogueMode
                ? isEnrolled
                  ? "bg-[#16a878]"
                  : "bg-[#7b8da8]"
                : isComplete
                  ? "bg-[#16a878]"
                  : "bg-[#ed9e19]"
            }`}
            aria-hidden="true"
          />
          {catalogueMode
            ? isEnrolled
              ? "Already enrolled"
              : "Available"
            : isComplete
              ? "Completed"
              : progress > 0
                ? "In progress"
                : "Not started"}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h2 className="line-clamp-1 font-display text-lg font-bold leading-6 tracking-tight text-[#0b1c3a]">
          {course.title}
        </h2>
        <p className="mt-1.5 line-clamp-2 text-sm leading-6 text-[#526782]">
          {course.description || "Continue learning at your own pace."}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-[#526782]">
          <span className="inline-flex items-center gap-1.5">
            <BookOpen size={14} aria-hidden="true" />
            {course.lessonCount || 0} lessons
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock size={14} aria-hidden="true" />
            {duration || "Self-paced"}
          </span>
        </div>

        <div className="mt-auto pt-5">
          {!catalogueMode ? (
            <>
              <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                <span className="text-[#526782]">Progress</span>
                <span className="font-bold text-[#0b1c3a]">
                  {Math.round(progress)}%
                </span>
              </div>
              <div
                className="h-2 overflow-hidden rounded-full bg-[#e2e8f0]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress)}
                aria-label="Course progress"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#2563eb] to-[#18a874] transition-[width] duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </>
          ) : null}
          <button
            type="button"
            onClick={() =>
              catalogueMode && !isEnrolled ? onEnroll?.(course) : onOpen(course)
            }
            disabled={actionLoading}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563eb] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_6px_16px_rgba(37,99,235,0.2)] transition hover:bg-[#1d4ed8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#216fe4] disabled:cursor-wait disabled:opacity-70"
          >
            {actionLoading
              ? "Enrolling..."
              : catalogueMode
                ? isEnrolled
                  ? "Open course"
                  : "Enroll in course"
                : "Continue learning"}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}

export default function StudentCourses({ catalogueOnly = false }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [catalogue, setCatalogue] = useState([]);
  const [myCourses, setMyCourses] = useState([]);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [enrollingCourseId, setEnrollingCourseId] = useState(null);
  const [query, setQuery] = useState("");

  const loadCourses = useCallback(async () => {
    setStatus("loading");
    setError("");

    try {
      if (catalogueOnly) {
        const response = await getCourseCatalogueRequest();
        setCatalogue(response.data.courses);
      } else {
        const response = await getMyCoursesRequest();
        setMyCourses(response.data.courses);
      }
      setStatus("success");
    } catch (requestError) {
      setError(requestError.message || "Could not load courses.");
      setStatus("error");
    }
  }, [catalogueOnly]);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const visibleCatalogue = useMemo(
    () =>
      catalogue
        .filter((course) =>
          [course.title, course.description, course.category, course.level]
            .filter(Boolean)
            .some((value) =>
              String(value).toLowerCase().includes(query.trim().toLowerCase())
            )
        ),
    [catalogue, query]
  );
  const visibleMyCourses = useMemo(
    () =>
      myCourses.filter((course) =>
        [course.title, course.description, course.category, course.level]
          .filter(Boolean)
          .some((value) =>
            String(value).toLowerCase().includes(query.trim().toLowerCase())
          )
      ),
    [myCourses, query]
  );

  async function handleEnroll(course) {
    setEnrollingCourseId(course.id);

    try {
      await enrollInCourseRequest(course.id);
      toast({
        tone: "success",
        title: "You're enrolled",
        description: `${course.title} is now in your courses.`,
      });
      await loadCourses();
    } catch (requestError) {
      toast({
        tone: "danger",
        title: "Could not enrol",
        description: requestError.message || "Please try again.",
      });
    } finally {
      setEnrollingCourseId(null);
    }
  }

  return (
    <DashboardLayout
      title={catalogueOnly ? "All Courses" : "My Courses"}
      subtitle="Your Kodewar learning workspace"
      navItems={getNavigation(user.role)}
      variant="light"
      showHome
      showRole
      mainClassName="mx-auto w-full max-w-none p-0"
    >
      <div className="min-h-[calc(100vh-4rem)] bg-[#f3f7fd]">
        <div className="mx-auto w-full max-w-[1400px] space-y-8 px-4 py-6 sm:px-8 lg:px-[60px] lg:py-8">
          <header>
            <p className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.2em] text-[#f07600]">
              <span className="h-0.5 w-8 bg-[#ff9700]" aria-hidden="true" />
              Student workspace
            </p>
            <StudentPageTitle
              title={catalogueOnly ? "All Courses" : "My Courses"}
              accent="Courses"
              className="mt-2"
            />
            <p className="mt-1 max-w-[460px] text-sm leading-6 text-[#243957]">
              {catalogueOnly
                ? "Browse courses and continue your learning."
                : "Continue learning in courses you have enrolled in."}
            </p>
          </header>

          <SearchField
            value={query}
            onChange={setQuery}
            label={catalogueOnly ? "Search all courses" : "Search my courses"}
            placeholder={
              catalogueOnly ? "Search all courses..." : "Search my courses..."
            }
          />

          {status === "loading" ? (
            <div
              className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
              aria-label="Loading courses"
            >
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className="overflow-hidden rounded-xl border border-[#d8e6f8] bg-white/65"
                >
                  <Skeleton className="aspect-[16/10] rounded-none bg-white/65" />
                  <div className="space-y-3 p-5">
                    <Skeleton className="h-5 w-3/4 bg-white/65" />
                    <Skeleton className="h-4 w-full bg-white/65" />
                    <Skeleton className="h-4 w-2/3 bg-white/65" />
                    <Skeleton className="h-10 w-full bg-white/65" />
                  </div>
                </div>
              ))}
            </div>
          ) : status === "error" ? (
            <div
              role="alert"
              className="rounded-xl border border-rose-300 bg-white/75 p-5 text-sm text-rose-700 shadow-lg"
            >
              <p>{error}</p>
              <button
                type="button"
                className="mt-3 font-semibold underline underline-offset-4"
                onClick={loadCourses}
              >
                Try again
              </button>
            </div>
          ) : (
            <div className="space-y-10">
              {!catalogueOnly ? <section aria-labelledby="enrolled-courses-heading">
                <div className="mb-4">
                  <h2
                    id="enrolled-courses-heading"
                    className="student-page-heading font-display text-[21px] font-bold tracking-tight text-[#101f3c]"
                  >
                    My learning
                  </h2>
                  <span className="mt-1 block text-sm font-semibold text-[#1263e8]">
                    {myCourses.length} enrolled{" "}
                    {myCourses.length === 1 ? "course" : "courses"}
                  </span>
                </div>

                {visibleMyCourses.length ? (
                  <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {visibleMyCourses.map((course, index) => (
                      <EnrolledCourseCard
                        key={course.id}
                        course={course}
                        priority={index === 0}
                        onOpen={(selectedCourse) =>
                          navigate(`/student/courses/${selectedCourse.id}`)
                        }
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon={GraduationCap}
                    title={
                      myCourses.length
                        ? "No courses match your search"
                        : "You haven't enrolled in a course yet"
                    }
                    description={
                      myCourses.length
                        ? "Try another search term."
                        : "Choose a published course from All Courses to get started."
                    }
                    className="py-8"
                    light
                  />
                )}
              </section> : null}

              {catalogueOnly ? <section aria-labelledby="course-catalogue-heading">
                <div className="mb-4">
                  <h2
                    id="course-catalogue-heading"
                    className="student-page-heading font-display text-[21px] font-bold tracking-tight text-[#101f3c]"
                  >
                    All Courses
                  </h2>
                  <p className="mt-1 text-xs text-[#344a6a]">
                    Published courses available to students
                  </p>
                </div>

                {visibleCatalogue.length ? (
                  <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {visibleCatalogue.map((course, index) => (
                      <EnrolledCourseCard
                        key={course.id}
                        course={course}
                        priority={index === 0}
                        catalogueMode
                        isEnrolled={Boolean(course.isEnrolled)}
                        actionLoading={enrollingCourseId === course.id}
                        onOpen={(selectedCourse) =>
                          navigate(`/student/courses/${selectedCourse.id}`)
                        }
                        onEnroll={handleEnroll}
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon={BookOpen}
                    title={query ? "No courses match your search" : "No courses available yet"}
                    description={
                      query
                        ? "Try another search term."
                        : "Published courses will appear here when they are available."
                    }
                    className="py-8 [&>span]:!border-[#bad4fa] [&>span]:!bg-[#eaf3ff] [&>span]:!text-[#2475df] [&>h3]:!text-[#0b1c3a] [&>p]:!text-[#344a6a]"
                    light
                  />
                )}
              </section> : null}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
