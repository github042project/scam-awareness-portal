"use client";
/**
 * Thin dnd-kit wrapper used by the Content editor's reorderable card lists.
 * Pointer drag + full keyboard dragging (focus the handle, Space to lift,
 * arrows to move, Space to drop). Item ids are positional ("0", "1", …) which
 * matches the editor's index-based state; onReorder reports from/to indices.
 */
import type { ReactNode } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { restrictToParentElement, restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";

export function SortableList({ ids, onReorder, children }: { ids: string[]; onReorder: (from: number, to: number) => void; children: ReactNode }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from !== -1 && to !== -1) onReorder(from, to);
  };
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd} modifiers={[restrictToVerticalAxis, restrictToParentElement]}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

/** Wraps one row; hands back a drag handle to place in the card header. */
export function SortableItem({ id, children }: { id: string; children: (p: { handle: ReactNode; isDragging: boolean }) => ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style = { transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 20 : undefined };
  const handle = (
    <button
      ref={setActivatorNodeRef}
      type="button"
      className="grid h-7 w-5 shrink-0 cursor-grab touch-none place-items-center rounded text-ink-muted/50 transition-colors hover:text-ink active:cursor-grabbing"
      aria-label="Drag to reorder"
      {...attributes}
      {...listeners}
    >
      <GripVertical size={15} aria-hidden />
    </button>
  );
  return (
    <div ref={setNodeRef} style={style} className={isDragging ? "opacity-80 shadow-lg" : ""}>
      {children({ handle, isDragging })}
    </div>
  );
}
