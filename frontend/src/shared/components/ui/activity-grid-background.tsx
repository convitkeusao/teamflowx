import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import "./activity-grid-background.css";

const trailTones = ["blue", "green", "purple", "amber", "red"] as const;
type TrailTone = (typeof trailTones)[number];

type TrailCell = { id: number; x: number; y: number; tone: TrailTone };

export default function ActivityGridBackground({
  className = "",
  trackPointerOnParent = false,
  showTopline = true,
}: {
  className?: string;
  trackPointerOnParent?: boolean;
  showTopline?: boolean;
}) {
  const [trailCells, setTrailCells] = useState<TrailCell[]>([]);
  const backgroundRef = useRef<HTMLDivElement>(null);
  const nextTrailIdRef = useRef(0);
  const lastCellPositionRef = useRef("");

  const addTrailCell = useCallback((clientX: number, clientY: number) => {
    const background = backgroundRef.current;
    if (!background) return;

    const bounds = background.getBoundingClientRect();
    const cellSize = 12;
    const x = Math.floor((clientX - bounds.left) / cellSize) * cellSize;
    const y = Math.floor((clientY - bounds.top) / cellSize) * cellSize;
    const position = `${x}:${y}`;

    if (lastCellPositionRef.current === position) return;

    lastCellPositionRef.current = position;
    const tone = trailTones[Math.floor(Math.random() * trailTones.length)] ?? "blue";
    const cell = { id: nextTrailIdRef.current++, x, y, tone };
    setTrailCells((currentCells) => [...currentCells.slice(-15), cell]);
  }, []);

  const clearTrailPosition = useCallback(() => {
    lastCellPositionRef.current = "";
  }, []);

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") return;
    addTrailCell(event.clientX, event.clientY);
  };

  useEffect(() => {
    if (!trackPointerOnParent) return;
    const parent = backgroundRef.current?.parentElement;
    if (!parent) return;

    const handleParentPointerMove = (event: globalThis.PointerEvent) => {
      if (event.pointerType !== "touch") addTrailCell(event.clientX, event.clientY);
    };
    parent.addEventListener("pointermove", handleParentPointerMove);
    parent.addEventListener("pointerleave", clearTrailPosition);
    return () => {
      parent.removeEventListener("pointermove", handleParentPointerMove);
      parent.removeEventListener("pointerleave", clearTrailPosition);
    };
  }, [addTrailCell, clearTrailPosition, trackPointerOnParent]);

  return (
    <div
      ref={backgroundRef}
      className={["activity-grid-background", "activity-grid-surface", className].filter(Boolean).join(" ")}
      aria-hidden="true"
      onPointerMove={trackPointerOnParent ? undefined : handlePointerMove}
      onPointerLeave={trackPointerOnParent ? undefined : clearTrailPosition}
    >
      {showTopline && <div className="activity-grid-background__topline" />}
      {trailCells.map(({ id, x, y, tone }) => (
        <span
          key={id}
          className={`activity-grid-background__trail-cell activity-grid-background__trail-cell--${tone}`}
          style={{ left: x, top: y }}
        />
      ))}
    </div>
  );
}
