function courseCode(title) {
  const value = String(title || "").toLowerCase();
  const stacks = [
    ["JS", "javascript"],
    ["PY", "python"],
    ["TS", "typescript"],
    ["SQL", "sql"],
  ];
  const match = stacks.find(([, keyword]) => value.includes(keyword));
  if (match) return match[0];

  return (
    String(title || "Course")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0].toUpperCase())
      .join("") || "KC"
  );
}

export default function CourseArtwork({ course, className = "" }) {
  const code = courseCode(course.title);

  return (
    <div
      className={`relative isolate flex h-full min-h-0 w-full items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_55%_48%,rgba(0,132,255,0.42),transparent_58%),linear-gradient(145deg,#082d66_0%,#041a3a_48%,#031127_100%)] ${className}`}
      role="img"
      aria-label={`${course.title} course artwork`}
    >
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 520 340"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <ellipse
          cx="267"
          cy="174"
          rx="214"
          ry="93"
          transform="rotate(-13 267 174)"
          stroke="#168cff"
          strokeWidth="3"
          opacity="0.9"
        />
        <ellipse
          cx="286"
          cy="190"
          rx="203"
          ry="83"
          transform="rotate(12 286 190)"
          stroke="#ff8a00"
          strokeWidth="2"
          opacity="0.75"
        />
      </svg>

      <div
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_55%_55%,transparent_26%,rgba(3,14,32,0.42)_82%)]"
        aria-hidden="true"
      />

      <div className="absolute bottom-[9%] left-[8%] right-[8%] z-[1] h-5 skew-x-[-18deg] rounded-b-2xl border border-[#78d7ff]/80 bg-gradient-to-b from-[#d7efff] via-[#7899bd] to-[#1d3151] shadow-[0_10px_28px_rgba(0,119,255,0.45)]" />

      <div className="relative z-[2] flex aspect-[1.65] w-[84%] max-w-[390px] -translate-y-3 -rotate-[3deg] flex-col overflow-hidden rounded-[18px] border-[3px] border-[#43c8ff] bg-[#061a37] p-2.5 shadow-[0_0_32px_rgba(0,142,255,0.55)] sm:p-3">
        <div className="flex h-5 shrink-0 items-center gap-1.5 border-b border-white/10 px-1">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5e58]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#ffc42e]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#24d46a]" />
          <span className="ml-auto h-1.5 w-12 rounded-full bg-[#28456d]" />
        </div>

        <div className="relative min-h-0 flex-1 overflow-hidden">
          {course.thumbnailUrl ? (
            <img
              src={course.thumbnailUrl}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          ) : (
            <div className="overflow-hidden px-2 py-2 font-mono text-[8px] leading-[1.7] text-[#d9e8ff] sm:px-4 sm:text-[11px]">
              <p>
                <span className="text-[#d886ff]">const</span>{" "}
                <span className="text-[#67ccff]">course</span> = {"{"}
              </p>
              <p className="pl-4">
                <span className="text-[#c6e879]">title</span>: "
                {String(course.title || "New course").slice(0, 26)}",
              </p>
              <p className="pl-4">
                <span className="text-[#c6e879]">status</span>: "
                <span className="text-[#ffc857]">learning</span>"
              </p>
              <p>{"};"}</p>
              <p className="mt-1">
                <span className="text-[#d886ff]">start</span>(course);
              </p>
            </div>
          )}
        </div>
      </div>

      <span className="absolute bottom-[9%] left-[11%] z-[3] flex h-[68px] w-[68px] -rotate-6 items-center justify-center rounded-2xl border border-[#fff4bd]/70 bg-gradient-to-br from-[#ffe978] via-[#ffd23f] to-[#efa400] font-display text-2xl font-extrabold tracking-tight text-[#071d3c] shadow-[0_12px_18px_rgba(0,0,0,0.5)] sm:h-[82px] sm:w-[82px]">
        {code}
      </span>
    </div>
  );
}
