"use client";
/** Step 4 — Games zone (?g=<game>). Each finished game logs `game_played`. */
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Flag, Layers, Trophy } from "lucide-react";
import { useCourse } from "@/lib/progress";
import { useContent } from "@/lib/content-context";
import { STEP_ICONS, StepNav, GAME_IDS } from "@/components/CourseShell";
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
    { id: GAME_IDS[0], icon: Layers, ...gamesPage.phishOrLegit },
    { id: GAME_IDS[1], icon: Flag, ...gamesPage.spotTheFlags },
  ];

  const finished = (id: GameId) => (score: number, total: number) => {
    const value = `${score}/${total}`;
    update((p) => ({ games: { ...p.games, [id]: value } }));
    track("game_played", `${id}:${value}`);
  };

  return (
    <div>
      <PageHeader eyebrow="Step 4 · Games" title={gamesPage.title} intro={gamesPage.intro} icon={STEP_ICONS.games} />

      <div role="tablist" aria-label="Games" className="mt-4 grid gap-3 sm:grid-cols-2">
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
              className={`card relative flex items-center gap-3 overflow-hidden px-4 py-3 text-left ${
                selected ? "!border-brand/50 bg-brand-soft/40" : "card-hover"
              }`}
            >
              {selected && <span aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-brand" />}
              <span aria-hidden className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-surface text-lg">
                <g.icon size={16} strokeWidth={1.75} className={selected ? "text-brand-dark" : "text-ink-muted"} />
              </span>
              <span className="flex-1">
                <span className="block text-[14px] font-semibold">{g.title}</span>
                <span className="block text-[12px] text-ink-muted">{g.blurb}</span>
              </span>
              {best && (
                <span className="flex items-center gap-1 rounded-md border border-correct/25 bg-correct-soft px-1.5 py-0.5 text-[11px] font-medium text-correct">
                  <Trophy size={11} aria-hidden /> {best}
                </span>
              )}
            </Link>
          );
        })}
      </div>

      <Slide index={GAME_IDS.indexOf(active)} id={active} className="mt-3">
        <section role="tabpanel" id={`panel-${active}`} aria-labelledby={`tab-${active}`} className="card p-4 sm:p-5">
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
