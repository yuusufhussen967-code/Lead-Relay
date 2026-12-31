"use client";

import { useState } from "react";
import { faqs } from "@/lib/site";

export function FAQ() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="mx-auto mt-12 max-w-3xl divide-y divide-line overflow-hidden rounded-xl2 border border-line bg-white">
      {faqs.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.q}>
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : i)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left hover:bg-wash sm:px-6"
            >
              <span className="text-[0.9375rem] font-semibold text-ink">
                {item.q}
              </span>
              <span
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border transition-colors ${
                  isOpen
                    ? "border-brand-600 bg-brand-600 text-white"
                    : "border-line text-ink-soft"
                }`}
                aria-hidden="true"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4">
                  <path
                    d={isOpen ? "M6 12h12" : "M12 6v12M6 12h12"}
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </button>
            {isOpen && (
              <p className="px-5 pb-5 text-sm leading-relaxed text-ink-soft sm:px-6 sm:pr-16">
                {item.a}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
