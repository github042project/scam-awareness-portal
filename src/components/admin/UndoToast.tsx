"use client";
/** A short-lived "Deleted — Undo" toast, auto-dismissing after ~6 seconds. */
import { useEffect } from "react";
import { Undo2 } from "lucide-react";

export function UndoToast({ message, onUndo, onDismiss }: { message: string; onUndo: () => void; onDismiss: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 6000);
    return () => clearTimeout(t);
  }, [onDismiss]);

  return (
    <div role="status" className="fixed inset-x-0 bottom-6 z-40 flex justify-center px-4">
      <div className="flex items-center gap-3 rounded-lg border border-line bg-ink px-4 py-2.5 text-[13px] text-white shadow-lg">
        <span>{message}</span>
        <button type="button" onClick={onUndo} className="inline-flex items-center gap-1.5 font-semibold text-white underline-offset-2 hover:underline">
          <Undo2 size={14} aria-hidden /> Undo
        </button>
      </div>
    </div>
  );
}
