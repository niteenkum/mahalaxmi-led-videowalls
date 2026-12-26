"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Building2, Check, ChevronDown, Plus, Search, X } from "lucide-react";
import type { CrmClient } from "@/lib/crmStore";

interface ClientSelectProps {
  clients: CrmClient[];
  /** Selected client id ("" for none). */
  value: string;
  onChange: (client: CrmClient | null) => void;
  /** Shows a "+ New Client" action at the bottom of the list. */
  onCreateNew?: (prefillName: string) => void;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

const digits = (s: string) => s.replace(/\D/g, "");

/**
 * Searchable client picker. Every option shows the client's name together with
 * phone and company, so two clients with the same name can be told apart.
 */
export default function ClientSelect({
  clients,
  value,
  onChange,
  onCreateNew,
  required,
  disabled,
  placeholder = "Select Client *",
  className = "",
}: ClientSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const validityRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  useEffect(() => {
    validityRef.current?.setCustomValidity(
      required && !value ? "Please select a client from the list" : ""
    );
  }, [required, value]);

  const selected = useMemo(
    () => clients.find((c) => c.id === value) ?? null,
    [clients, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return clients;
    const qDigits = digits(q);
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.company.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (qDigits.length >= 3 && digits(c.phone).includes(qDigits))
    );
  }, [clients, query]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  useEffect(() => {
    if (open) requestAnimationFrame(() => searchRef.current?.focus());
  }, [open]);

  const setMenu = (next: boolean) => {
    setOpen(next);
    setQuery("");
    setHighlight(0);
  };

  useEffect(() => {
    const el = listRef.current?.children[highlight] as HTMLElement | undefined;
    el?.scrollIntoView({ block: "nearest" });
  }, [highlight]);

  const pick = (c: CrmClient) => {
    onChange(c);
    setMenu(false);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => Math.min(h + 1, Math.max(filtered.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const c = filtered[highlight];
      if (c) pick(c);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setMenu(false);
    }
  };

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      {/* Native required check so the form can't submit without a client */}
      <input
        ref={validityRef}
        tabIndex={-1}
        aria-hidden
        value={value}
        onChange={() => {}}
        className="absolute inset-x-0 bottom-0 h-px w-full opacity-0 pointer-events-none"
      />

      <button
        type="button"
        disabled={disabled}
        onClick={() => setMenu(!open)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        className="w-full flex items-center gap-2 rounded-lg border border-t-border bg-t-surface px-3 py-2 text-left text-xs hover:border-t-accent focus:outline-none focus:border-t-accent disabled:opacity-60 cursor-pointer"
      >
        <Building2 className="h-3.5 w-3.5 shrink-0 text-t-muted" />
        {selected ? (
          <span className="flex-1 min-w-0">
            <span className="block font-semibold text-t-text truncate">{selected.name}</span>
            <span className="block text-[11px] text-t-muted truncate font-mono">
              {selected.phone}
              {selected.company ? ` • ${selected.company}` : ""}
            </span>
          </span>
        ) : (
          <span className="flex-1 text-t-muted py-0.5">{placeholder}</span>
        )}
        {selected && !required && (
          <span
            role="button"
            tabIndex={0}
            onClick={(e) => {
              e.stopPropagation();
              onChange(null);
            }}
            className="p-0.5 rounded text-t-muted hover:text-t-text"
            title="Clear"
          >
            <X className="h-3.5 w-3.5" />
          </span>
        )}
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-t-muted" />
      </button>

      {open && (
        <div className="absolute z-[70] mt-1 w-full min-w-[260px] rounded-xl border border-t-border bg-t-card shadow-2xl overflow-hidden">
          <div className="flex items-center gap-2 border-b border-t-border px-3 py-2">
            <Search className="h-3.5 w-3.5 text-t-muted" />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setHighlight(0);
              }}
              onKeyDown={onKeyDown}
              placeholder="Search name, phone, company, city…"
              className="flex-1 bg-transparent text-xs outline-none placeholder:text-t-muted"
            />
          </div>

          <ul id={listId} ref={listRef} role="listbox" className="max-h-64 overflow-y-auto py-1">
            {filtered.map((c, i) => {
              const isSel = c.id === value;
              return (
                <li
                  key={c.id}
                  role="option"
                  aria-selected={isSel}
                  onMouseEnter={() => setHighlight(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(c)}
                  className={`flex items-center gap-2 px-3 py-2 text-xs cursor-pointer ${
                    i === highlight ? "bg-t-surface" : ""
                  }`}
                >
                  <span className="flex-1 min-w-0">
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-t-text truncate">{c.name}</span>
                      <span className="font-mono text-[11px] text-t-text shrink-0">{c.phone}</span>
                    </span>
                    <span className="block text-[11px] text-t-muted truncate">
                      {[c.company || "Individual", c.city].filter(Boolean).join(" • ")}
                    </span>
                  </span>
                  {isSel && <Check className="h-3.5 w-3.5 text-t-accent shrink-0" />}
                </li>
              );
            })}
            {filtered.length === 0 && (
              <li className="px-3 py-4 text-center text-[11px] text-t-muted">
                {clients.length === 0
                  ? "No clients yet. Add one first."
                  : `No client matches "${query}"`}
              </li>
            )}
          </ul>

          {onCreateNew && (
            <button
              type="button"
              onClick={() => {
                const name = digits(query).length >= 3 ? "" : query.trim();
                setMenu(false);
                onCreateNew(name);
              }}
              className="w-full flex items-center gap-1.5 border-t border-t-border px-3 py-2.5 text-xs font-semibold text-t-accent hover:bg-t-surface cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              New Client{query.trim() && digits(query).length < 3 ? ` "${query.trim()}"` : ""}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
