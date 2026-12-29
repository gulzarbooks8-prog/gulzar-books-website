"use client";

import { useMemo, useState } from "react";
import { MapPin } from "lucide-react";
import { QUETTA_LOCALITIES, type QuettaLocality } from "@/lib/quetta-locations";

export function QuettaAddressAutocomplete({
  value,
  onChange,
  onSelectLocality,
  placeholder = "House #, Street / Lane #, or start typing any Quetta area...",
  required = true,
  inputClassName = "w-full pl-9 pr-3.5 py-2.5 clay-input text-sm bg-white",
}: {
  value: string;
  onChange: (val: string) => void;
  onSelectLocality?: (loc: QuettaLocality) => void;
  placeholder?: string;
  required?: boolean;
  inputClassName?: string;
}) {
  const [focused, setFocused] = useState(false);

  const suggestions = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return QUETTA_LOCALITIES;
    return QUETTA_LOCALITIES.filter(
      (loc) =>
        loc.name.toLowerCase().includes(q) ||
        loc.zone.toLowerCase().includes(q) ||
        loc.postalCode.includes(q)
    );
  }, [value]);

  return (
    <div className="relative">
      <MapPin className="w-4 h-4 text-zinc-400 absolute left-3 top-3 pointer-events-none" />
      <input
        type="text"
        required={required}
        value={value}
        onFocus={() => setFocused(true)}
        onBlur={() => setTimeout(() => setFocused(false), 180)}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={inputClassName}
        autoComplete="off"
      />

      {focused && suggestions.length > 0 && (
        <div className="absolute z-40 left-0 right-0 mt-1.5 rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden max-h-72 overflow-y-auto">
          <div className="sticky top-0 px-3 py-1.5 bg-slate-50 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-zinc-500 flex items-center justify-between">
            <span>Quetta Locations Directory</span>
            <span>{suggestions.length} of {QUETTA_LOCALITIES.length} areas</span>
          </div>
          {suggestions.map((loc) => (
            <button
              key={loc.name}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                const current = value.trim();
                const hasComma = current.includes(",");
                const prefix = hasComma ? current.split(",")[0].trim() : "";
                const nextVal = prefix
                  ? `${prefix}, ${loc.name}`
                  : current.length > 0 &&
                      current.length <= 24 &&
                      !loc.name.toLowerCase().includes(current.toLowerCase())
                    ? `${current}, ${loc.name}`
                    : loc.name;
                onChange(nextVal);
                onSelectLocality?.(loc);
                setFocused(false);
              }}
              className="w-full px-3.5 py-2 text-left hover:bg-sky-50 flex items-center justify-between gap-2 transition-colors border-b border-slate-50 last:border-b-0"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-zinc-900 truncate">{loc.name}</div>
                <div className="text-[10px] text-zinc-500">
                  {loc.zone} · Quetta, Balochistan, Pakistan
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-sky-50 text-[#0A66A6] font-mono text-[11px] font-bold shrink-0">
                {loc.postalCode}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
