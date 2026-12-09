"use client";
/** Step 4 — Games zone (?g=<game>). Each finished game logs `game_played`. */
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Gamepad2, Trophy } from "lucide-react";
import { useCourse } from "@/lib/progress";
import { useContent } from "@/lib/content-context";
import { StepNav, GAME_IDS } from "@/components/CourseShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { Slide } from "@/components/shell/Slide";
import { PhishOrLegitGame } from "@/components/games/PhishOrLegitGame";
import { SpotTheFlagsGame } from "@/components/games/SpotTheFlagsGame";

type GameId = (typeof GAME_IDS)[number];

export default function GamesPage() {
  const { token, progress, update, track } = useCourse();
  const { gamesPage } = useContent();
  const search = useSearchParams();
  const active: GameId = search.get("g") === GAME_IDS[1] ? GAME_IDS[1] : GAME_IDS[0];

  const games = [
    { id: GAME_IDS[0], emoji: "🃏", ...gamesPage.phishOrLegit },
    { id: GAME_IDS[1], emoji: "🚩", ...gamesPage.spotTheFlags },
  ];

  const finished = (id: GameId) => (score: number, total: number) => {
    const value = `${score}/${total}`;
    update((p) => ({ games: { ...p.games, [id]: value } }));
    track("game_played", `${id}:${value}`);
  };

  return (
    <div>
      <PageHeader eyebrow="Step 4 · Games" title={gamesPage.title} intro={gamesPage.intro} icon={Gamepad2} />

      <div role="tablist" aria-label="Games" className="stagger mt-6 grid gap-4 sm:grid-cols-2">
        {games.map((g) => {
          const best = progress.games[g.id];
          const selected = active === g.id;
          return (
            <Link
              key={g.id}
              href={`/t/${token}/games?g=${g.id}`}
              scroll={false}
              role="tab"
              id={`tab-${g.id}`}
              aria-selected={selected}
              aria-controls={`panel-${g.id}`}
              className={`card relative flex items-center gap-4 overflow-hidden p-5 text-left transition-all duration-300 ${
                selected ? "ring-2 ring-brand shadow-lg" : "card-hover"
              }`}
            >
              {selected && <span aria-hidden className="absolute inset-y-0 left-0 w-1.5 bg-brand" />}
              <span aria-hidden className={`grid h-14 w-14 place-items-center rounded-2xl text-3xl transition-colors ${selected ? "bg-brand text-white" : "bg-brand-soft"}`}>
                {g.emoji}
              </span>
              <span className="flex-1">
                <span className="block text-lg font-semibold">{g.title}</span>
                <span className="block text-sm text-ink-muted">{g.blurb}</span>
              </span>
              {best && (
                <span className="flex items-center gap-1 rounded-full bg-correct-soft px-2.5 py-1 text-xs font-semibold text-correct">
                  <Trophy size={13} aria-hidden /> {best}
                </span>
              )}
            </Link>
          );
        })}
      </div>

      <Slide index={GAME_IDS.indexOf(active)} id={active} className="mt-6">
        <section role="tabpanel" id={`panel-${active}`} aria-labelledby={`tab-${active}`} className="card p-5 sm:p-8">
          {active === GAME_IDS[0] ? (
            <PhishOrLegitGame onFinish={finished(GAME_IDS[0])} />
          ) : (
            <SpotTheFlagsGame onFinish={finished(GAME_IDS[1])} />
          )}
        </section>
      </Slide>

      <StepNav prev="/lessons" next="/quiz" nextLabel="Take the quiz" />
    </div>
  );
}
