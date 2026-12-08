"use client";
/** Step 5 — Games zone. Each finished game logs `game_played` with its score. */
import { useState } from "react";
import { useCourse } from "@/lib/progress";
import { StepNav } from "@/components/CourseShell";
import { PhishOrLegitGame } from "@/components/games/PhishOrLegitGame";
import { SpotTheFlagsGame } from "@/components/games/SpotTheFlagsGame";

const GAMES = [
  { id: "phish-or-legit", title: "Phish or Legit?", emoji: "🃏", blurb: "Swipe through inbox cards against the clock." },
  { id: "spot-the-flags", title: "Spot the Red Flags", emoji: "🚩", blurb: "Tap every suspicious detail in a fake email." },
] as const;
type GameId = (typeof GAMES)[number]["id"];

export default function GamesPage() {
  const { progress, update, track } = useCourse();
  const [active, setActive] = useState<GameId>("phish-or-legit");

  const finished = (id: GameId) => (score: number, total: number) => {
    const value = `${score}/${total}`;
    update((p) => ({ games: { ...p.games, [id]: value } }));
    track("game_played", `${id}:${value}`);
  };

  return (
    <div>
      <span className="chip">Step 5 · Games</span>
      <h1 className="mt-3 text-2xl font-bold sm:text-3xl">Games zone 🎮</h1>
      <p className="mt-2 text-ink-muted">Practice makes phish-proof. Play both — replay as often as you like.</p>

      <div role="tablist" aria-label="Games" className="mt-6 grid gap-3 sm:grid-cols-2">
        {GAMES.map((g) => {
          const best = progress.games[g.id];
          const selected = active === g.id;
          return (
            <button
              key={g.id}
              role="tab"
              id={`tab-${g.id}`}
              aria-selected={selected}
              aria-controls={`panel-${g.id}`}
              onClick={() => setActive(g.id)}
              className={`card flex items-center gap-4 p-4 text-left transition-colors ${selected ? "border-2 border-brand" : "hover:bg-canvas"}`}
            >
              <span aria-hidden className="grid h-12 w-12 place-items-center rounded-xl bg-brand-soft text-2xl">{g.emoji}</span>
              <span className="flex-1">
                <span className="block font-semibold">{g.title}</span>
                <span className="block text-sm text-ink-muted">{g.blurb}</span>
              </span>
              {best && <span className="rounded-full bg-correct-soft px-2.5 py-1 text-xs font-semibold text-correct">✓ {best}</span>}
            </button>
          );
        })}
      </div>

      <section role="tabpanel" id={`panel-${active}`} aria-labelledby={`tab-${active}`} className="card mt-6 p-5 sm:p-8">
        {active === "phish-or-legit" ? (
          <PhishOrLegitGame key="pol" onFinish={finished("phish-or-legit")} />
        ) : (
          <SpotTheFlagsGame key="stf" onFinish={finished("spot-the-flags")} />
        )}
      </section>

      <StepNav prev="/lessons" next="/quiz" nextLabel="Take the quiz" />
    </div>
  );
}
