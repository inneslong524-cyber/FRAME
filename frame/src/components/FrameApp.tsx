"use client";

import { AnimatePresence, motion } from "framer-motion";
import { BarChart3, CircleHelp, Flame, Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { AlbumPuzzle } from "@/data/puzzles";
import { useToday } from "@/hooks/useClock";
import { useArtwork } from "@/hooks/useArtwork";
import { useDominantColor } from "@/hooks/useDominantColor";
import { useLeaderboard } from "@/hooks/useLeaderboard";
import { checkGuess, compact } from "@/lib/fuzzy";
import {
  albumAnswers,
  compareTo,
  MAX_STAGES,
  otherNamesFor,
  pointsFor,
  puzzleNumber,
  puzzlesForDate,
  REVEAL_SCALE,
  ROUNDS,
  shareText,
  STAGES,
  type Mark,
} from "@/lib/game";
import { spring } from "@/lib/motion";
import { computeStats, load, save, type DayRecord, type GuessEntry, type RoundRecord, type SaveData, type Stats } from "@/lib/storage";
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
        <h1 className="text-[22px] font-semibold tracking-[-0.04em]">Groovle</h1>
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

  const todaysSet = useMemo(() => (today ? puzzlesForDate(today) : null), [today]);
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
      {today && data && stats ? (
        todaysSet ? (
          <Run key={today} date={today} set={todaysSet} record={data.days[today]} stats={stats} onUpdate={update} />
        ) : (
          <OutOfCovers />
        )
      ) : (
        <Skeleton />
      )}
      {stats && <StatsSheet open={sheet === "stats"} onClose={() => setSheet(null)} stats={stats} />}
      <HelpSheet open={sheet === "help"} onClose={() => setSheet(null)} />
    </div>
  );
}

const newRound = (p: AlbumPuzzle): RoundRecord => ({ puzzleId: p.id, marks: [], guesses: [], status: "playing", score: 0, solvedStage: null });

function freshDay(set: AlbumPuzzle[]): DayRecord {
  return { puzzleIds: set.map((p) => p.id), rounds: [newRound(set[0])], active: 0, status: "playing", total: 0 };
}

/** Shown instead of repeating a cover once every album in puzzles.ts has been used. */
function OutOfCovers() {
  return (
    <section className="glass mx-auto mt-10 w-full max-w-[480px] rounded-[32px] p-8 text-center">
      <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-white/45">Fresh crates incoming</p>
      <h2 className="mt-2 text-2xl font-semibold tracking-tight">New covers are on the way</h2>
      <p className="mt-2 text-[14px] text-white/55">Groovle never repeats an album, and today&apos;s batch hasn&apos;t dropped yet. Check back soon.</p>
      <div className="mt-5 inline-flex flex-col items-center rounded-full bg-white/[0.06] px-5 py-2 ring-1 ring-white/10">
        <span className="text-[10px] uppercase tracking-[0.1em] text-white/40">Next check</span>
        <Countdown className="text-[15px] font-semibold" />
      </div>
    </section>
  );
}

function Run({
  date,
  set,
  record,
  stats,
  onUpdate,
}: {
  date: string;
  set: AlbumPuzzle[];
  record?: DayRecord;
  stats: Stats;
  onUpdate: (date: string, r: DayRecord) => void;
}) {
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

  // Real leaderboard: the finished run is posted once, then today's distribution is read back.
  const board = useLeaderboard({
    date,
    enabled: day.status === "done",
    stages: day.rounds.map((r) => r.solvedStage),
    submitted: !!day.submitted,
    onSubmitted: () => onUpdate(date, { ...day, submitted: true }),
  });
  const comparison = useMemo(() => (board.status === "ready" ? compareTo(board.results, day.total) : null), [board, day.total]);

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

  const commitRound = (mark: Mark, entry: GuessEntry) => {
    const marks = [...round.marks, mark];
    const guesses = [...round.guesses, entry];
    let next: RoundRecord = { ...round, marks, guesses };
    if (mark === "hit") {
      const s = round.marks.length;
      next = { ...next, status: "won", score: pointsFor(s), solvedStage: s, matchedBy: "album" };
    } else if (marks.length >= MAX_STAGES) {
      next = { ...next, status: "lost", score: 0, solvedStage: null };
    }
    finishRound(next);
  };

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
    const text = shareText({ dateKey: date, rounds: day.rounds, total: day.total, place: comparison });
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
              <Summary set={set} rounds={day.rounds} total={day.total} board={board} comparison={comparison} onShare={onShare} />
            </motion.div>
          ) : (
            <motion.div key={`round-${day.active}`} className="flex flex-1 flex-col gap-4" exit={{ opacity: 0, scale: 0.97, filter: "blur(10px)" }} transition={spring}>
              <ApertureMeter
                stage={stage}
                marks={round.marks}
                finished={roundOver}
                score={round.score}
              />
              <div className="relative">
                <motion.div
                  initial={{ opacity: 0, scale: 1.04, filter: "blur(12px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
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
