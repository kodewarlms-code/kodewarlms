import { Search } from "lucide-react";

export default function SearchField({
  value,
  onChange,
  placeholder,
  label,
}) {
  return (
    <label className="relative block w-full sm:max-w-sm">
      <span className="sr-only">{label}</span>
      <Search
        size={16}
        aria-hidden="true"
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8b9cb5]"
      />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-lg border border-[#d6e0ed] bg-white pl-10 pr-3 text-sm text-[#0b1c3a] outline-none transition placeholder:text-[#94a3b8] focus:border-[#9cc8f7] focus:ring-2 focus:ring-[#248ff2]/10"
      />
    </label>
  );
}
