import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type PointerEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { getOAuthUrl } from "@/lib/http";
import googleMark from "@/assets/google.svg";

type HeroSectionProps = {
  destination: string;
  signedIn: boolean;
};

function GitHubMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-current">
      <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.1c-3.1.67-3.75-1.32-3.75-1.32-.5-1.28-1.24-1.62-1.24-1.62-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15 1 1.7 2.61 1.21 3.25.93.1-.72.39-1.21.71-1.49-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.05 1.15a10.6 10.6 0 0 1 5.55 0c2.11-1.45 3.04-1.15 3.04-1.15.61 1.54.23 2.68.12 2.96.71.78 1.14 1.78 1.14 3.01 0 4.29-2.61 5.23-5.1 5.5.4.35.76 1.03.76 2.08v3.06c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z" />
    </svg>
  );
}

const gridCellColors = ["#58d98a", "#55b8ff", "#bd83ff", "#ffad5c", "#ff8cbf"];
const wormSegmentPalette = ["#55b8ff", "#58d98a", "#bd83ff", "#ffad5c", "#ff8cbf", "#67d6d2"];

function LandingWorm({
  pupilOffset,
  segmentColors,
}: {
  pupilOffset: { x: number; y: number };
  segmentColors: string[];
}) {
  return (
    <svg
      className="landing-grid-worm"
      viewBox="0 0 240 96"
      shapeRendering="crispEdges"
      aria-hidden="true"
      style={{
        "--worm-main": "#55b8ff",
        "--worm-shadow": "#2578c4",
        "--worm-highlight": "#a5dcff",
        "--worm-segment-1": segmentColors[0],
        "--worm-segment-2": segmentColors[1],
        "--worm-segment-3": segmentColors[2],
        "--worm-segment-4": segmentColors[3],
        "--worm-segment-5": segmentColors[4],
        "--worm-segment-6": segmentColors[5],
        "--worm-segment-7": segmentColors[6],
      } as CSSProperties}
    >
      <g className="landing-grid-worm__body">
        <path className="landing-grid-worm__shadow" d="M12 64h12V52h24V40h36v12h24v12h24V52h24V40h24v12h24v24h-24v8h-36V72h-24v12H84V72H60v12H36V72H12Z" />
        <g shapeRendering="crispEdges">
          <rect className="landing-grid-worm__segment landing-grid-worm__segment--1" x="12" y="56" width="24" height="16" />
          <rect className="landing-grid-worm__segment landing-grid-worm__segment--2" x="36" y="44" width="24" height="28" />
          <rect className="landing-grid-worm__segment landing-grid-worm__segment--3" x="60" y="32" width="24" height="40" />
          <rect className="landing-grid-worm__segment landing-grid-worm__segment--4" x="84" y="44" width="24" height="28" />
          <rect className="landing-grid-worm__segment landing-grid-worm__segment--5" x="108" y="56" width="24" height="16" />
          <rect className="landing-grid-worm__segment landing-grid-worm__segment--6" x="132" y="44" width="24" height="28" />
          <rect className="landing-grid-worm__segment landing-grid-worm__segment--7" x="156" y="32" width="24" height="40" />
        </g>
        <g className="landing-grid-worm__head">
          <path className="landing-grid-worm__shadow" d="M180 28h8V12h8v16h16V8h8v24h8v12h8v28h-8v8h-40v-8h-12V40h4Z" />
          <path className="landing-grid-worm__main" d="M180 28h8V12h8v16h16V8h8v24h8v12h8v20h-8v8h-40v-8h-12V40h4Z" />
          <path className="landing-grid-worm__highlight" d="M188 28h24v8h-24Z" />
          <path className="landing-grid-worm__shadow" d="M188 8h12v8h-12Zm20-4h12v8h-12Z" />
          <ellipse cx="196" cy="47" rx="9" ry="12" fill="#fff" />
          <ellipse cx="220" cy="47" rx="9" ry="12" fill="#fff" />
          <g className="landing-grid-worm__pupils" transform={`translate(${pupilOffset.x} ${pupilOffset.y})`}>
            <ellipse cx="197" cy="48" rx="5" ry="7" fill="#133b63" />
            <ellipse cx="221" cy="48" rx="5" ry="7" fill="#133b63" />
          </g>
          <path d="M204 56h12v4h-12Z" fill="#133b63" />
          <path d="M184 52h8v4h-8Zm40 0h8v4h-8Z" fill="#b3deff" />
        </g>
      </g>
    </svg>
  );
}

function InteractiveGrid() {
  const [glowingCells, setGlowingCells] = useState<
    Array<{ id: number; key: string; left: number; top: number; color: string }>
  >([]);
  const nextCellId = useRef(0);
  const lastCellKey = useRef("");
  const pendingFrame = useRef<number | null>(null);
  const pointerPosition = useRef<{ x: number; y: number } | null>(null);
  const [wormSegmentColors, setWormSegmentColors] = useState([
    "#55b8ff",
    "#58d98a",
    "#bd83ff",
    "#ffad5c",
    "#ff8cbf",
    "#67d6d2",
    "#55b8ff",
  ]);

  useEffect(() => () => {
    if (pendingFrame.current !== null) cancelAnimationFrame(pendingFrame.current);
  }, []);

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;

    pointerPosition.current = { x: event.clientX, y: event.clientY };
    const grid = event.currentTarget;
    if (pendingFrame.current !== null) return;

    pendingFrame.current = requestAnimationFrame(() => {
      pendingFrame.current = null;
      const pointer = pointerPosition.current;
      if (!pointer) return;

      const bounds = grid.getBoundingClientRect();
      const localX = pointer.x - bounds.left;
      const localY = pointer.y - bounds.top;
      const column = Math.floor(localX / 12);
      const row = Math.floor((localY - 4) / 12);
      if (row < 0) return;

      const key = `${column}:${row}`;
      if (key === lastCellKey.current) return;
      lastCellKey.current = key;
      setWormSegmentColors(() =>
        Array.from({ length: 7 }, () =>
          wormSegmentPalette[Math.floor(Math.random() * wormSegmentPalette.length)],
        ),
      );

      const id = nextCellId.current++;
      setGlowingCells((current) => [
        ...current
          .filter((cell) => cell.key !== key)
          .slice(-11),
        {
          id,
          key,
          left: column * 12,
          top: row * 12,
          color: gridCellColors[(column * 7 + row * 11) % gridCellColors.length],
        },
      ]);
    });
  };

  const handlePointerLeave = () => {
    pointerPosition.current = null;
    lastCellKey.current = "";
    if (pendingFrame.current !== null) {
      cancelAnimationFrame(pendingFrame.current);
      pendingFrame.current = null;
    }
  };

  return (
    <div
      className="landing-grid-art activity-grid-surface"
      aria-hidden="true"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div className="landing-grid-art__rule" />
      <LandingWorm
        pupilOffset={{ x: 0, y: 0 }}
        segmentColors={wormSegmentColors}
      />
      <div className="landing-grid-art__painted-cells">
        {glowingCells.map((cell) => (
          <span
            key={cell.id}
            style={{ left: cell.left, top: cell.top, backgroundColor: cell.color }}
            onAnimationEnd={() => {
              setGlowingCells((current) => current.filter(({ id }) => id !== cell.id));
            }}
          />
        ))}
      </div>
      <div className="landing-grid-art__rule landing-grid-art__rule--bottom" />
    </div>
  );
}

export default function HeroSection({
  destination,
  signedIn,
}: HeroSectionProps) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");

  const handleEmailSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const address = email.trim();
    navigate({
      pathname: destination,
      search: address ? new URLSearchParams({ email: address }).toString() : "",
    });
  };

  return (
    <section
      aria-labelledby="hero-heading"
      className="landing-hero-section relative flex flex-col items-center px-5 sm:px-8"
    >
      <div className="landing-hero-content mx-auto w-full max-w-5xl text-center">
        <h1
          id="hero-heading"
          className="landing-enter mx-auto text-[clamp(2rem,5vw,3.75rem)] leading-[1.08] font-normal tracking-[-0.04em]"
        >
          Plan together.
          <br />
          Build together.
        </h1>
        {signedIn ? (
          <div className="landing-enter landing-enter--delayed mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to={destination} className="landing-primary-button h-11 gap-2 px-5 text-sm font-semibold">
              Mở workspace
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="landing-enter landing-enter--delayed mx-auto mt-8 flex max-w-2xl flex-col justify-center gap-3 sm:flex-row">
            <form
              onSubmit={handleEmailSubmit}
              className="landing-email-group flex min-w-0 flex-1 items-center gap-2 border p-1"
            >
              <label className="sr-only" htmlFor="landing-login-email">Email</label>
              <input
                id="landing-login-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="Nhập email của bạn"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="landing-email-input h-11 min-w-0 flex-1 px-3 text-sm outline-none"
              />
              <button
                type="submit"
                className="landing-primary-button h-11 shrink-0 px-3 text-sm font-semibold sm:px-5"
              >
                Đăng nhập
              </button>
            </form>
            <div className="grid shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3">
              <button
                type="button"
                className="landing-secondary-button h-11 sm:h-[3.375rem] gap-2 px-3 text-sm font-semibold sm:px-5"
                onClick={() => window.location.assign(getOAuthUrl("github"))}
              >
                <GitHubMark />
                GitHub
              </button>
              <span className="text-sm text-muted-foreground">hoặc</span>
              <button
                type="button"
                className="landing-secondary-button h-11 sm:h-[3.375rem] gap-2 px-3 text-sm font-semibold sm:px-5"
                onClick={() => window.location.assign(getOAuthUrl("google"))}
              >
                <img src={googleMark} alt="" width={18} height={18} className="shrink-0" />
                Google
              </button>
            </div>
          </div>
        )}
      </div>
      <InteractiveGrid />
    </section>
  );
}
