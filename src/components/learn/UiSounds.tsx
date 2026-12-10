"use client";
/**
 * UiSounds — plays the soft hover / click sounds for every interactive
 * element on learner pages (one listener on the document, nothing per
 * button). Add data-no-sound to an element to keep it silent.
 *
 * SoundToggle — the speaker button in the top bar that turns sounds off/on.
 */
import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { playClick, playHover, setSoundEnabled, soundEnabled, unlockAudio } from "@/lib/ui-sound";

const SEL = 'button, a[href], [role="button"], [role="radio"], summary';

const target = (e: Event) => {
  const el = (e.target as Element | null)?.closest?.(SEL) as HTMLElement | null;
  if (!el || el.closest("[data-no-sound]")) return null;
  if (el.matches(":disabled") || el.getAttribute("aria-disabled") === "true") return null;
  return el;
};

export function UiSounds() {
  useEffect(() => {
    let current: HTMLElement | null = null;
    let lastHover = 0;
    const over = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = target(e);
      if (el === current) return;
      current = el;
      const now = performance.now();
      if (el && now - lastHover > 70) {
        lastHover = now;
        playHover();
      }
    };
    const down = (e: PointerEvent) => {
      if (e.button === 0 && target(e)) playClick();
      else unlockAudio();
    };
    const key = (e: KeyboardEvent) => {
      unlockAudio();
      if ((e.key === "Enter" || e.key === " ") && !e.repeat && document.activeElement?.matches(SEL)) {
        const el = document.activeElement as HTMLElement;
        if (!el.matches(":disabled") && !el.closest("[data-no-sound]")) playClick();
      }
    };
    document.addEventListener("pointerover", over, { passive: true });
    document.addEventListener("pointerdown", down, { passive: true });
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerover", over);
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, []);
  return null;
}

export function SoundToggle() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const sync = () => setOn(soundEnabled());
    sync();
    window.addEventListener("pa-sound", sync);
    return () => window.removeEventListener("pa-sound", sync);
  }, []);
  const Icon = on ? Volume2 : VolumeX;
  return (
    <button
      type="button"
      onClick={() => setSoundEnabled(!on)}
      aria-pressed={on}
      aria-label={on ? "Turn sounds off" : "Turn sounds on"}
      title={on ? "Sounds on" : "Sounds off"}
      className="grid h-8 w-8 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
    >
      <Icon size={16} aria-hidden />
    </button>
  );
}
