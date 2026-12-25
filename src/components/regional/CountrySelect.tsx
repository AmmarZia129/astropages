"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Loader2, Search } from "lucide-react";
import { countryByCode, flagEmoji, searchCountries } from "@/lib/regional/countries";
import { inputCls } from "@/components/ui/ui";

/* Searchable country dropdown: flag + name + code, search by name or code.
   Keyboard: arrows + enter + escape. Works mobile and desktop. */
export default function CountrySelect({ value, onChange, loading, id }: {
  value: string | null; onChange: (code: string) => void; loading?: boolean; id?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const results = useMemo(() => searchCountries(q).slice(0, 60), [q]);
  const selected = countryByCode(value);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);
  useEffect(() => { setHi(0); }, [q, open]);
  useEffect(() => {
    listRef.current?.children[hi]?.scrollIntoView({ block: "nearest" });
  }, [hi]);

  const pick = (code: string) => { onChange(code); setOpen(false); setQ(""); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setHi((h) => Math.min(h + 1, results.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
    else if (e.key === "Enter" && open && results[hi]) { e.preventDefault(); pick(results[hi].code); }
    else if (e.key === "Escape") setOpen(false);
  };

  return (
    <div ref={boxRef} className="relative">
      <button type="button" id={id} aria-haspopup="listbox" aria-expanded={open}
        aria-label={selected ? `Country: ${selected.name}` : "Select your country"}
        onClick={() => setOpen((o) => !o)} onKeyDown={onKey}
        className={`${inputCls} flex items-center gap-2.5 text-left`}>
        {loading
          ? <Loader2 size={16} className="animate-spin text-muted2 shrink-0" />
          : <span aria-hidden="true" className="text-lg leading-none shrink-0">{flagEmoji(selected?.code)}</span>}
        <span className={`flex-1 truncate ${selected ? "" : "text-muted-foreground"}`}>
          {loading ? "Detecting your country…" : selected ? `${selected.name} (${selected.code})` : "Select your country"}
        </span>
        <ChevronDown size={16} className="text-muted2 shrink-0" />
      </button>
      {open && (
        <div className="absolute z-50 mt-2 w-full rounded-2xl border border-border bg-card shadow-card2 overflow-hidden">
          <div className="flex items-center gap-2 border-b border-border px-3.5">
            <Search size={15} className="text-muted2 shrink-0" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey}
              placeholder="Search country or code (e.g. Pakistan or PK)"
              aria-label="Search countries"
              className="w-full py-3 bg-transparent outline-none text-sm text-mist placeholder:text-muted-foreground" />
          </div>
          <ul ref={listRef} role="listbox" aria-label="Countries" className="max-h-64 overflow-y-auto p-1.5">
            {results.map((c, i) => (
              <li key={c.code} role="option" aria-selected={c.code === value}>
                <button type="button" onClick={() => pick(c.code)} onMouseEnter={() => setHi(i)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-left ${i === hi ? "bg-muted" : ""}`}>
                  <span aria-hidden="true" className="text-lg leading-none">{flagEmoji(c.code)}</span>
                  <span className="flex-1 truncate text-mist">{c.name}</span>
                  <span className="text-xs font-semibold text-muted2">{c.code}</span>
                  {c.code === value && <Check size={15} className="text-accent shrink-0" />}
                </button>
              </li>
            ))}
            {!results.length && (
              <li className="px-3 py-4 text-sm text-muted2">No country matches “{q}”.</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
