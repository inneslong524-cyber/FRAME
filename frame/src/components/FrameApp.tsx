"use client";

import { AnimatePresence, motion } from "framer-motion";
import { BarChart3, CircleHelp, Flame, Play, Timer, Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { AlbumPuzzle } from "@/data/puzzles";
import { useToday } from "@/hooks/useClock";
import { useArtwork } from "@/hooks/useArtwork";
import { useDominantColor } from "@/hooks/useDominantColor";
import { useTicker } from "@/hooks/useTicker";
import { checkGuess, compact } from "@/lib/fuzzy";
import {
  albumAnswers,
  crowdTotals,
  MAX_STAGES,
  otherNamesFor,
  pointsFor,
  percentileBeat,
  puzzleNumber,
  puzzlesForDate,
  REVEAL_SCALE,
  ROUND_MS,
  ROUND_SECONDS,
  ROUNDS,
  shareText,
  STAGES,
  type Mark,
} from "@/lib/game";
import { spring } from "@/lib/motion";
import { computeStats, load, save, totalTime, type DayRecord, type GuessEntry, type RoundRecord, type SaveData, type Stats } from "@/lib/storage";
import { AmbientGlow } from "./AmbientGlow";
import { ApertureMeter } from "./ApertureMeter";
import { CluePanel } from "./CluePanel";
import { Countdown } from "./Countdown";
import { GuessBar } from "./GuessBar";
import { HelpSheet } from "./HelpSheet";
import { Hints } from "./Hints";
import { Lens, type Celebration } from "./Lens";
import { RoundReveal } from "./RoundReveal";
import { RoundStepper } from "./RoundStepper";
import { StatsSheet } from "./StatsSheet";
import { Summary } from "./Summary";
import { Telemetry } from "./Telemetry";
import { Toast, type ToastMsg } from "./Toast";
import { hapticWin, isMuted, setMuted, sound, subscribeMuted } from "@/utils/sound";

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <motion.button
      whileTap={{ scale: 0.88 }}
      whileHover={{ scale: 1.06 }}
      transition={spring}
      onClick={onClick}
      aria-label={label}
      className="glass grid size-10 place-items-center rounded-full text-white/80"
    >
      {children}
    </motion.button>
  );
}

function Header({ number, onHelp, onStats }: { number?: number; onHelp: () => void; onStats: () => void }) {
  return (
    <header className="flex items-center justify-between">
      <div className="flex items-baseline gap-2">
        <h1 className="text-[22px] font-semibold tracking-[-0.04em]">FRAME</h1>
        <span className="hidden text-[13px] text-white/45 sm:inline">Daily Album Cover Challenge</span>
        <AnimatePresence>
          {number !== undefined && (
            <motion.span initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={spring} className="text-sm tabular-nums text-white/40">
              #{number}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <nav className="flex gap-2">
        <MuteButton />
        <IconButton label="How to play" onClick={onHelp}>
          <CircleHelp className="size-[18px]" />
        </IconButton>
        <IconButton label="Stats and streaks" onClick={onStats}>
          <BarChart3 className="size-[18px]" />
        </IconButton>
      </nav>
    </header>
  );
}

function MuteButton() {
  const muted = useSyncExternalStore(subscribeMuted, isMuted, () => false);
  return (
    <IconButton label={muted ? "Unmute sounds" : "Mute sounds"} onClick={() => setMuted(!muted)}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={muted ? "off" : "on"}
          initial={{ opacity: 0, scale: 0.6, rotate: -20 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          exit={{ opacity: 0, scale: 0.6, rotate: 20 }}
          transition={spring}
          className="grid place-items-center"
        >
          {muted ? <VolumeX className="size-[18px]" /> : <Volume2 className="size-[18px]" />}
        </motion.span>
      </AnimatePresence>
    </IconButton>
  );
}

/** Server + hydration render: same skeleton everywhere, so markup always matches. */
function Skeleton() {
  return (
    <div className="flex flex-1 flex-col gap-5 lg:mx-auto lg:w-full lg:max-w-[560px]">
      <div className="glass h-[52px] rounded-full" />
      <div className="shimmer mx-auto aspect-square w-full max-w-[var(--lens-h)] rounded-[28px] ring-1 ring-white/10" />
    </div>
  );
}

export default function FrameApp() {
  const today = useToday();
  const [sheet, setSheet] = useState<"stats" | "help" | null>(null);
  const [data, setData] = useState<SaveData | null>(null);

  // Load persisted progress once we're on the client (after hydration).
  useEffect(() => {
    if (today && data === null) {
      const loaded = load();
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time localStorage hydration
      setData(loaded);
      if (!Object.keys(loaded.days).length && !localStorage.getItem("frame:seen-help")) {
        localStorage.setItem("frame:seen-help", "1");
        setSheet("help");
      }
    }
  }, [today, data]);

  const stats = useMemo(() => (data && today ? computeStats(data, today) : null), [data, today]);

  const update = useCallback((date: string, record: DayRecord) => {
    setData((prev) => {
      const next = { days: { ...(prev?.days ?? {}), [date]: record } };
      save(next);
      return next;
    });
  }, []);

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-[560px] flex-col gap-5 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:px-6 sm:pt-8 lg:max-w-[1320px] lg:px-10">
      <Header number={today ? puzzleNumber(today) : undefined} onHelp={() => setSheet("help")} onStats={() => setSheet("stats")} />
      {today && data && stats ? <Run key={today} date={today} record={data.days[today]} stats={stats} onUpdate={update} /> : <Skeleton />}
      {stats && <StatsSheet open={sheet === "stats"} onClose={() => setSheet(null)} stats={stats} />}
      <HelpSheet open={sheet === "help"} onClose={() => setSheet(null)} />
    </div>
  );
}

const newRound = (p: AlbumPuzzle): RoundRecord => ({ puzzleId: p.id, marks: [], guesses: [], status: "playing", score: 0, solvedStage: null });

function freshDay(set: AlbumPuzzle[]): DayRecord {
  return { puzzleIds: set.map((p) => p.id), rounds: [newRound(set[0])], active: 0, status: "playing", total: 0 };
}

function Run({ date, record, stats, onUpdate }: { date: string; record?: DayRecord; stats: Stats; onUpdate: (date: string, r: DayRecord) => void }) {
  const set = useMemo(() => puzzlesForDate(date), [date]);
  const day: DayRecord =
    record && record.puzzleIds?.length === ROUNDS && record.puzzleIds.every((id, i) => id === set[i].id) ? record : freshDay(set);

  // true only when the final round ended in this session, so its reveal shows before the summary
  const [finalReveal, setFinalReveal] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  // one-shot win effects for the round just solved in this session (not replayed on reload)
  const [celebration, setCelebration] = useState<(Celebration & { round: number }) | null>(null);
  const [toast, setToast] = useState<ToastMsg | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showSummary = day.status === "done" && !finalReveal;
  const round = day.rounds[day.active];
  const puzzle = set[day.active];
  const roundOver = round.status !== "playing";
  const stage = roundOver ? MAX_STAGES : round.marks.length;
  const scale = showSummary ? REVEAL_SCALE : roundOver ? REVEAL_SCALE : STAGES[stage].scale;
  const art = useArtwork(puzzle);
  const glow = useDominantColor(puzzle, art.sources[0]);

  // ── 30-second round clock ────────────────────────────────────────────
  // Wall-clock based (startedAt is saved), so reloading doesn't buy extra time. The clock
  // is stopped during the reveal and only starts once the next cover has loaded.
  const startedAt = round.startedAt;
  const clockRunning = !roundOver && !showSummary && startedAt !== undefined;
  const now = useTicker(clockRunning);
  const elapsed = clockRunning ? Math.min(ROUND_MS, Math.max(0, (now ?? startedAt) - startedAt)) : 0;
  const remaining = clockRunning ? ROUND_MS - elapsed : startedAt === undefined ? ROUND_MS : 0;
  // Round 1 waits for a Start tap, so the clock never runs while someone reads the rules.
  const needsStart = !roundOver && !showSummary && startedAt === undefined && day.active === 0 && round.guesses.length === 0;

  const startClock = useCallback(() => {
    const r = day.rounds[day.active];
    if (r.status !== "playing" || r.startedAt !== undefined) return;
    onUpdate(date, { ...day, rounds: day.rounds.map((x, i) => (i === day.active ? { ...x, startedAt: Date.now() } : x)) });
  }, [day, date, onUpdate]);

  useEffect(() => {
    if (roundOver || showSummary || startedAt !== undefined || needsStart) return;
    // short grace period after the cover appears; don't wait forever on a slow artwork lookup
    const t = setTimeout(startClock, art.pending ? 2500 : 700);
    return () => clearTimeout(t);
  }, [roundOver, showSummary, startedAt, needsStart, art.pending, startClock]);

  const lastTick = useRef<number | null>(null);
  const secsLeft = Math.ceil(remaining / 1000);
  useEffect(() => {
    if (!clockRunning || now === null) return;
    if (secsLeft >= 1 && secsLeft <= 5 && lastTick.current !== secsLeft) sound.timerTick();
    lastTick.current = secsLeft;
  }, [clockRunning, now, secsLeft]);

  const crowd = useMemo(() => (showSummary ? crowdTotals(date, set) : null), [showSummary, date, set]);
  const beat = crowd ? percentileBeat(crowd.sample, day.total) : 0;

  const showToast = (text: string, kind: ToastMsg["kind"]) => {
    setToast({ id: Date.now(), text, kind });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  };
  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  const finishRound = (next: RoundRecord) => {
    const rounds = day.rounds.map((r, i) => (i === day.active ? next : r));
    const total = rounds.reduce((a, r) => a + r.score, 0);
    const finished = next.status !== "playing" && day.active === ROUNDS - 1;
    if (finished) setFinalReveal(true);
    onUpdate(date, { ...day, rounds, total, status: finished ? "done" : "playing" });
  };

  const clockTime = () => {
    const t = Date.now();
    const start = round.startedAt ?? t; // a guess before tapping Start counts from now
    return { startedAt: start, timeMs: Math.min(ROUND_MS, t - start) };
  };

  const commitRound = (mark: Mark, entry: GuessEntry) => {
    const marks = [...round.marks, mark];
    const guesses = [...round.guesses, entry];
    const clock = clockTime();
    let next: RoundRecord = { ...round, marks, guesses, startedAt: clock.startedAt };
    if (mark === "hit") {
      const s = round.marks.length;
      next = { ...next, status: "won", score: pointsFor(s), solvedStage: s, matchedBy: "album", timeMs: clock.timeMs };
    } else if (marks.length >= MAX_STAGES) {
      next = { ...next, status: "lost", score: 0, solvedStage: null, timeMs: clock.timeMs };
    }
    finishRound(next);
  };

  // Out of time: the round ends with 0 points and the full cover is revealed.
  const timeUp = remaining <= 0 && clockRunning;
  useEffect(() => {
    if (!timeUp) return;
    sound.wrong();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the clock is an external timer; hitting zero ends the round
    finishRound({
      ...round,
      guesses: [...round.guesses, { text: "", result: "timeout" }],
      status: "lost",
      score: 0,
      solvedStage: null,
      timeMs: ROUND_MS,
      timedOut: true,
    });
    showToast("Time's up!", "close");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fire once when the clock hits zero
  }, [timeUp]);


  const onGuess = (title: string, typed: string) => {
    if (roundOver) return;
    const albums = albumAnswers(puzzle);
    const others = otherNamesFor(puzzle);
    const res = checkGuess(title, albums, others);
    if (!res.correct) {
      setShakeKey((k) => k + 1);
      sound.wrong();
      if (round.marks.length < MAX_STAGES - 1) setTimeout(() => sound.shutter(), 140);
      commitRound("wrong", { text: title, result: "wrong" });
      return;
    }
    // If they picked the autocorrected suggestion for a misspelling, still tell them it was forgiven.
    if (!res.fuzzy && typed && typed !== title && !compact(title).startsWith(compact(typed)) && checkGuess(typed, albums, others).fuzzy) {
      res.fuzzy = true;
    }
    const stageNow = round.marks.length;
    const pts = pointsFor(stageNow);
    sound.win(stageNow);
    hapticWin();
    setCelebration({ key: Date.now(), stage: stageNow, points: pts, round: day.active });
    if (res.fuzzy) showToast(`Spelling corrected → ${puzzle.album}`, "close");
    commitRound("hit", { text: res.fuzzy && typed ? typed : title, result: "hit", matched: res.fuzzy ? puzzle.album : undefined });
  };

  const onNext = useCallback(() => {
    if (day.active >= ROUNDS - 1) {
      setFinalReveal(false);
      return;
    }
    if (day.rounds[day.active].status === "playing") return;
    const nextIdx = day.active + 1;
    onUpdate(date, { ...day, active: nextIdx, rounds: [...day.rounds.slice(0, nextIdx), newRound(set[nextIdx])] });
  }, [day, date, onUpdate, set]);

  const onShare = async () => {
    const text = shareText({ dateKey: date, rounds: day.rounds, total: day.total, beat, timeMs: totalTime(day.rounds) });
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    showToast("Copied to clipboard", "copied");
  };

  const wrongGuesses = round.guesses.filter((g) => g.result === "wrong");

  return (
    <div className="flex flex-1 flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,300px)_minmax(0,560px)_minmax(0,300px)] lg:items-start lg:justify-center lg:gap-8 xl:gap-12">
      <AmbientGlow color={glow} stage={showSummary ? 5 : stage} />
      <Toast toast={toast} />

      {/* Left: live run telemetry (desktop) */}
      <motion.aside
        className="hidden lg:block lg:sticky lg:top-8"
        initial={{ opacity: 0, x: -24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={spring}
      >
        <Telemetry
          set={set}
          rounds={day.rounds}
          active={day.active}
          total={day.total}
          streak={stats.currentStreak}
          best={stats.best}
          scale={scale}
          done={day.status === "done"}
        />
      </motion.aside>

      {/* Centre stage */}
      <main className="flex flex-1 flex-col gap-4">
        <RoundStepper rounds={day.rounds} active={day.active} done={showSummary} total={day.total} />

        <AnimatePresence mode="wait" initial={false}>
          {showSummary ? (
            <motion.div key="summary" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={spring}>
              <Summary set={set} rounds={day.rounds} total={day.total} buckets={crowd!.buckets} beat={beat} onShare={onShare} />
            </motion.div>
          ) : (
            <motion.div key={`round-${day.active}`} className="flex flex-1 flex-col gap-4" exit={{ opacity: 0, scale: 0.97, filter: "blur(10px)" }} transition={spring}>
              <ApertureMeter
                stage={stage}
                marks={round.marks}
                finished={roundOver}
                score={round.score}
                clock={{ remaining, running: clockRunning, timeMs: round.timeMs, timedOut: round.timedOut }}
              />
              <div className="relative">
                <motion.div
                  initial={{ opacity: 0, scale: 1.04, filter: "blur(12px)" }}
                  animate={{ opacity: 1, scale: 1, filter: needsStart ? "blur(26px)" : "blur(0px)" }}
                  transition={spring}
                >
                  <Lens
                    puzzle={puzzle}
                    art={art}
                    scale={scale}
                    revealed={roundOver}
                    won={round.status === "won"}
                    celebration={celebration?.round === day.active ? celebration : null}
                  />
                </motion.div>
                <AnimatePresence>
                  {needsStart && (
                    <motion.div
                      key="start"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0, scale: 0.94 }}
                      transition={spring}
                      className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 text-center"
                    >
                      <motion.button
                        whileTap={{ scale: 0.94 }}
                        whileHover={{ scale: 1.04 }}
                        transition={spring}
                        onClick={startClock}
                        autoFocus
                        className="flex h-14 items-center gap-2 rounded-full bg-white px-8 text-[15px] font-semibold text-black shadow-[0_12px_40px_-10px_rgba(255,255,255,0.5)]"
                      >
                        <Play className="size-4 fill-black" />
                        Start
                      </motion.button>
                      <p className="flex items-center gap-1.5 text-[13px] font-medium text-white/80 [text-shadow:0_1px_8px_rgba(0,0,0,0.6)]">
                        <Timer className="size-3.5" />
                        {ROUND_SECONDS} seconds per cover · 5 rounds, easy to hard
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <AnimatePresence mode="popLayout" initial={false}>
                {roundOver ? (
                  <RoundReveal key="reveal" puzzle={puzzle} round={round} link={art.link} isLast={day.active === ROUNDS - 1} onNext={onNext} />
                ) : (
                  <motion.div key="play" layout exit={{ opacity: 0, y: 20, filter: "blur(6px)" }} transition={spring} className="mt-auto flex flex-col gap-3">
                    <div className="lg:hidden">
                      <Hints puzzle={puzzle} stage={stage} />
                    </div>
                    {wrongGuesses.length > 0 && (
                      <div className="flex flex-wrap justify-center gap-1.5 lg:hidden">
                        {wrongGuesses.map((g, i) => (
                          <motion.span
                            key={`${g.text}-${i}`}
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={spring}
                            className="rounded-full bg-rose-500/10 px-2.5 py-1 text-xs text-rose-300/80 line-through decoration-rose-400/60"
                          >
                            {g.text}
                          </motion.span>
                        ))}
                      </div>
                    )}
                    <GuessBar
                      onGuess={onGuess}
                      onSkip={() => {
                        if (stage < MAX_STAGES - 1) sound.shutter();
                        else sound.wrong();
                        commitRound("skip", { text: "", result: "skip" });
                      }} isLastStage={stage === MAX_STAGES - 1} shakeKey={shakeKey} />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Right: clues + guess log (desktop) */}
      <motion.aside
        className="hidden lg:block lg:sticky lg:top-8"
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={spring}
      >
        {showSummary ? (
          <div className="flex flex-col gap-4">
            <section className="glass rounded-[28px] p-5">
              <h3 className="mb-3 text-[11px] font-medium uppercase tracking-[0.12em] text-white/45">Next drop</h3>
              <Countdown className="text-[40px] font-semibold leading-none tracking-[-0.04em]" />
              <p className="mt-2 text-[13px] text-white/45">Five new covers drop at midnight UTC.</p>
            </section>
            <section className="glass flex items-center gap-3 rounded-[28px] p-5">
              <Flame className="size-5 text-orange-400" />
              <div>
                <div className="text-[15px] font-semibold">{stats.currentStreak}-day streak</div>
                <div className="text-[12px] text-white/45">Come back tomorrow to keep it alive.</div>
              </div>
            </section>
          </div>
        ) : (
          <CluePanel puzzle={puzzle} stage={stage} guesses={round.guesses} />
        )}
      </motion.aside>
    </div>
  );
}
