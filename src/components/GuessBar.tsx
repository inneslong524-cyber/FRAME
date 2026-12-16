"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Clapperboard, Disc3, Search, ZoomOut } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";
import { catalog } from "@/data/catalog";
import { buildIndex, search } from "@/lib/fuzzy";
import { spring } from "@/lib/motion";

const index = buildIndex(catalog);

interface Props {
  onGuess: (title: string, typed: string) => void;
  onSkip: () => void;
  isLastStage: boolean;
  shakeKey: number;
}

export function GuessBar({ onGuess, onSkip, isLastStage, shakeKey }: Props) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const results = useMemo(() => search(index, query, 6), [query]);
  const showList = open && results.length > 0;

  const submit = (title?: string) => {
    const value = title ?? (showList ? results[active]?.title : undefined) ?? query;
    if (!value.trim()) {
      inputRef.current?.focus();
      return;
    }
    onGuess(value.trim(), query.trim());
    setQuery("");
    setOpen(false);
    setActive(0);
  };

  return (
    <div className="relative w-full">
      <AnimatePresence>
        {showList && (
          <motion.ul
            id={listId}
            role="listbox"
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={spring}
            className="glass-strong absolute inset-x-0 bottom-[calc(100%+10px)] z-30 origin-bottom overflow-hidden rounded-3xl p-1.5"
          >
            {results.map((r, i) => {
              const Icon = r.kind === "album" ? Disc3 : Clapperboard;
              return (
                <li key={`${r.title}-${r.year}`} role="option" aria-selected={i === active}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => submit(r.title)}
                    className="relative flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left"
                  >
                    {i === active && (
                      <motion.span layoutId="suggest-hl" className="absolute inset-0 rounded-2xl bg-white/10" transition={spring} />
                    )}
                    <Icon className="relative size-4 shrink-0 text-white/50" />
                    <span className="relative min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-medium text-white">{r.title}</span>
                      <span className="block truncate text-xs text-white/45">{r.creator}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>

      <motion.div
        key={shakeKey}
        animate={shakeKey ? { x: [0, -10, 9, -6, 4, 0] } : undefined}
        transition={{ duration: 0.42 }}
        className="flex items-center gap-2"
      >
        <label className="glass flex h-14 min-w-0 flex-1 items-center gap-2.5 rounded-full pl-4 pr-1.5 focus-within:ring-1 focus-within:ring-[#3B82F6]/70">
          <Search className="size-4 shrink-0 text-white/40" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
              setActive(0);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, results.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === "Enter") {
                e.preventDefault();
                submit();
              } else if (e.key === "Escape") {
                setOpen(false);
              }
            }}
            placeholder="Album or film title…"
            aria-label="Your guess"
            aria-autocomplete="list"
            aria-controls={listId}
            aria-expanded={showList}
            role="combobox"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-white placeholder:text-white/35 focus:outline-none"
          />
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            transition={spring}
            onClick={() => submit()}
            aria-label="Submit guess"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-[#3B82F6] text-white shadow-[0_8px_24px_-8px_#3B82F6] disabled:opacity-40"
            disabled={!query.trim()}
          >
            <ArrowUp className="size-5" strokeWidth={2.4} />
          </motion.button>
        </label>
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          transition={spring}
          onClick={onSkip}
          className="glass flex h-14 shrink-0 items-center gap-1.5 rounded-full px-4 text-[14px] font-medium text-white/85"
        >
          <ZoomOut className="size-4" />
          <span>{isLastStage ? "Give up" : "Skip"}</span>
        </motion.button>
      </motion.div>
    </div>
  );
}
