"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const CSS = `
.loader-spin {
  animation: loader-spin 700ms linear infinite;
}
@keyframes loader-spin { to { rotate: 360deg; } }

.loader-hop-x { animation: loader-hop-x 1.5s infinite; }
.loader-hop-y { animation: loader-hop-y 1.5s infinite; }
@keyframes loader-hop-x {
  0% { translate: 0 0; animation-timing-function: cubic-bezier(0.77, 0, 0.175, 1); }
  20%, 33.3% { translate: 14px 0; animation-timing-function: cubic-bezier(0.77, 0, 0.175, 1); }
  53.3%, 66.7% { translate: 28px 0; animation-timing-function: cubic-bezier(0.77, 0, 0.175, 1); }
  86.7%, 100% { translate: 0 0; }
}
@keyframes loader-hop-y {
  0%, 66.7% { translate: 0 0; animation-timing-function: cubic-bezier(0.23, 1, 0.32, 1); }
  76.7% { translate: 0 -9px; animation-timing-function: cubic-bezier(0.55, 0, 1, 0.45); }
  86.7%, 100% { translate: 0 0; }
}

.loader-worm { animation: loader-worm 1.4s infinite; }
@keyframes loader-worm {
  0% { clip-path: inset(0 100% 0 0 round 999px); animation-timing-function: cubic-bezier(0.23, 1, 0.32, 1); }
  45% { clip-path: inset(0 30% 0 0 round 999px); animation-timing-function: cubic-bezier(0.77, 0, 0.175, 1); }
  100% { clip-path: inset(0 0 0 100% round 999px); }
}

.loader-bone { position: relative; overflow: hidden; }
.loader-bone::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent, color-mix(in oklab, var(--foreground) 8%, transparent), transparent);
  translate: -100% 0;
  animation: loader-shimmer 1.6s cubic-bezier(0.45, 0, 0.55, 1) infinite;
}
@keyframes loader-shimmer { 70%, 100% { translate: 100% 0; } }

@keyframes loader-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}
@media (prefers-reduced-motion: reduce) {
  .loader-spin { animation: loader-pulse 1.6s ease-in-out infinite; }
  .loader-hop-y { animation: none; }
  .loader-hop-x { animation: loader-pulse 1.6s ease-in-out infinite; }
  .loader-worm { animation: loader-pulse 1.6s ease-in-out infinite; clip-path: none; }
  .loader-bone::after { display: none; }
  .loader-bone { animation: loader-pulse 1.6s ease-in-out infinite; }
}
`;

const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
const FINISH_MS = 260;

function Styles() {
  return (
    <style href="loader-set" precedence="default">
      {CSS}
    </style>
  );
}

type LoaderProps = {
  label?: string;
  doneLabel?: string;
  done?: boolean;
  className?: string;
  decorative?: boolean;
};

function Status({
  label,
  className,
  children,
  decorative = false,
}: {
  label: string;
  className?: string;
  children: ReactNode;
  decorative?: boolean;
}) {
  return (
    <div role={decorative ? undefined : "status"} aria-label={decorative ? undefined : label} className={className}>
      <Styles />
      {!decorative && <span className="sr-only">{label}</span>}
      {children}
    </div>
  );
}

function settleFrom(
  elements: (HTMLElement | null)[],
  property: "translate" | "clipPath",
  to: string,
) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const running: Animation[] = [];
  for (const el of elements) {
    if (!el) continue;
    const style = getComputedStyle(el);
    const from = property === "translate" ? style.translate : style.clipPath;
    el.style.animation = "none";
    if (typeof el.animate !== "function") {
      if (property === "translate") el.style.translate = to;
      else el.style.clipPath = to;
      continue;
    }
    running.push(
      el.animate([{ [property]: from }, { [property]: to }], {
        duration: reduce ? 0 : FINISH_MS,
        easing: EASE_OUT,
        fill: "forwards",
      }),
    );
  }
  return () => {
    for (const animation of running) animation.cancel();
    for (const el of elements) if (el) el.style.animation = "";
  };
}

export function Spinner({
  label = "Loading",
  doneLabel = "Loaded",
  done = false,
  className,
  decorative = false,
}: LoaderProps) {
  return (
    <Status
      label={done ? doneLabel : label}
      decorative={decorative}
      className={cn("grid text-foreground", className)}
    >
      <svg
        viewBox="0 0 24 24"
        className={cn(
          "loader-spin col-start-1 row-start-1 size-7",
          done && "[animation-play-state:paused]",
        )}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        aria-hidden
      >
        <circle cx="12" cy="12" r="9" className="opacity-15" />
        <circle
          cx="12"
          cy="12"
          r="9"
          strokeLinecap="round"
          strokeDasharray={done ? "56.5 56.5" : "14 56.5"}
          className="transition-[stroke-dasharray] duration-[260ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
        />
      </svg>
      <svg
        viewBox="0 0 24 24"
        className="col-start-1 row-start-1 size-7 text-foreground"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.25}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path
          d="m8.25 12.25 2.5 2.5 5-5.5"
          pathLength={1}
          strokeDasharray="1 1"
          strokeDashoffset={done ? 0 : 1}
          className={cn(
            "transition-[stroke-dashoffset] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
            done ? "delay-150 duration-[240ms]" : "duration-100",
          )}
        />
      </svg>
    </Status>
  );
}

export function PulseDots({
  label = "Loading",
  doneLabel = "Loaded",
  done = false,
  className,
  decorative = false,
}: LoaderProps) {
  const xs = useRef<(HTMLSpanElement | null)[]>([]);
  const ys = useRef<(HTMLSpanElement | null)[]>([]);

  useLayoutEffect(() => {
    if (!done) return;
    const undoX = settleFrom(xs.current, "translate", "14px 0");
    const undoY = settleFrom(ys.current, "translate", "0 0");
    return () => {
      undoX();
      undoY();
    };
  }, [done]);

  return (
    <Status
      label={done ? doneLabel : label}
      decorative={decorative}
      className={cn("relative h-2.5 w-[38px]", className)}
    >
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          aria-hidden
          ref={(el) => {
            xs.current[i] = el;
          }}
          style={{ animationDelay: `${-0.5 * i}s`, translate: `${14 * i}px 0` }}
          className="loader-hop-x absolute top-0 left-0"
        >
          <span
            ref={(el) => {
              ys.current[i] = el;
            }}
            style={{ animationDelay: `${-0.5 * i}s` }}
            className="loader-hop-y block size-2.5 rounded-full bg-foreground"
          />
        </span>
      ))}
    </Status>
  );
}

export function IndeterminateBar({
  label = "Loading",
  doneLabel = "Loaded",
  done = false,
  className,
}: LoaderProps) {
  const bar = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (!done) return;
    return settleFrom([bar.current], "clipPath", "inset(0 0 0 0 round 999px)");
  }, [done]);

  return (
    <Status
      label={done ? doneLabel : label}
      className={cn("h-1 w-24 overflow-hidden rounded-full bg-foreground/10", className)}
    >
      <span ref={bar} aria-hidden className="loader-worm block h-full w-full bg-foreground" />
    </Status>
  );
}

export function SkeletonLines({
  label = "Loading",
  doneLabel = "Loaded",
  done = false,
  title = "Report.pdf",
  detail = "2.4 MB",
  className,
  decorative = false,
}: LoaderProps & { title?: string; detail?: string }) {
  const bone = cn(
    "loader-bone col-start-1 row-start-1 self-center rounded-full bg-foreground/10 transition-[opacity,filter] duration-150 ease-out motion-reduce:transition-[opacity]",
    done && "opacity-0 blur-[4px]",
  );
  const text = cn(
    "col-start-1 row-start-1 truncate transition-[opacity,filter,translate] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-[opacity]",
    done
      ? "translate-y-0 opacity-100 blur-[0px] duration-[260ms]"
      : "translate-y-0.5 opacity-0 blur-[4px] duration-150 motion-reduce:translate-y-0 motion-reduce:blur-[0px]",
  );

  return (
    <Status label={done ? doneLabel : label} decorative={decorative} className={cn("flex w-24 flex-col gap-1", className)}>
      <span className="grid h-5">
        <span aria-hidden className={cn(bone, "h-2.5 w-full")} />
        <span aria-hidden={!done} className={cn(text, "text-sm font-medium text-foreground")}>
          {title}
        </span>
      </span>
      <span className="grid h-4">
        <span aria-hidden className={cn(bone, "h-2.5 w-2/3")} />
        <span
          aria-hidden={!done}
          className={cn(text, "text-xs text-muted-foreground", done && "delay-50")}
        >
          {detail}
        </span>
      </span>
    </Status>
  );
}

const TILES = [
  { name: "Spinner", Loader: Spinner },
  { name: "Dots", Loader: PulseDots },
  { name: "Progress", Loader: IndeterminateBar },
  { name: "Skeleton", Loader: SkeletonLines },
] as const;

const REPLAY_AFTER = 1600;

function Tile({ name, Loader }: (typeof TILES)[number]) {
  const [done, setDone] = useState(false);
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => {
      setDone(false);
      setRun((r) => r + 1);
    }, REPLAY_AFTER);
    return () => clearTimeout(timer);
  }, [done]);

  return (
    <li className="relative flex h-36 flex-col items-center rounded-2xl bg-muted transition-[background-color] duration-150 ease-out has-[button:hover]:bg-border/60">
      <div
        key={run}
        className="flex flex-1 items-center justify-center transition-[opacity,filter] duration-200 ease-out starting:opacity-0 starting:blur-[4px]"
      >
        <Loader
          label={`Loading, ${name.toLowerCase()}`}
          doneLabel={`${name} finished`}
          done={done}
        />
      </div>
      <span className="pb-4 text-sm text-muted-foreground">{name}</span>
      <button
        type="button"
        aria-label={`Finish ${name.toLowerCase()}`}
        aria-disabled={done}
        onClick={() => {
          if (!done) setDone(true);
        }}
        className="absolute inset-0 rounded-2xl outline-hidden focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-foreground aria-disabled:cursor-default"
      />
    </li>
  );
}

export function LoaderSet({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "@container flex w-[min(560px,100%)] flex-col items-center gap-3",
        className,
      )}
    >
      <ul className="grid w-full grid-cols-2 gap-3 @md:grid-cols-4">
        {TILES.map((tile) => (
          <Tile key={tile.name} {...tile} />
        ))}
      </ul>
      <p className="text-[13px] text-muted-foreground">Click a tile to see how it finishes</p>
    </div>
  );
}

export default function LoaderSetDemo() {
  return <LoaderSet />;
}
