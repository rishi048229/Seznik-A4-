import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from "motion/react";
import { useState, type CSSProperties, type ReactNode } from "react";

import { FAQ, PRINTERS, type PrinterId } from "./content";
import { InPrintout } from "./dots";

export const EASE = [0.22, 0.8, 0.18, 1] as const;
export const VIEW = { once: true, amount: 0.2 } as const;
const FEED = [0.35, 0.05, 0.3, 1] as const;

/**
 * A block that prints out: it is uncovered from the top down while a hot print-head line runs over it.
 * The outer box (never clipped) watches the viewport; the inner box carries the clip.
 */
export function Printout({
  children,
  className,
  delay = 0,
  duration = 1,
  style,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  style?: CSSProperties;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className="v2-print"
      style={style}
      initial={reduce ? false : "hidden"}
      whileInView="show"
      viewport={VIEW}
    >
      <motion.div
        className={`v2-print-in ${className ?? ""}`}
        variants={{
          hidden: { clipPath: "inset(0% 0% 100% 0%)" },
          show: {
            clipPath: "inset(0% 0% 0% 0%)",
            transition: { duration, delay, ease: FEED },
            transitionEnd: { clipPath: "none" },
          },
        }}
      >
        <InPrintout.Provider value={reduce ? false : delay + duration * 0.45}>
          {children}
        </InPrintout.Provider>
      </motion.div>
      {reduce ? null : (
        <motion.span
          className="v2-print-head"
          aria-hidden
          variants={{
            hidden: { top: "0%", opacity: 0 },
            show: {
              top: ["0%", "100%"],
              opacity: [1, 1, 0],
              transition: { duration, delay, ease: FEED, times: [0, 0.92, 1] },
            },
          }}
        />
      )}
    </motion.div>
  );
}

const linesV: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09 } },
};
const lineV: Variants = {
  hidden: { clipPath: "inset(0% 0% 100% 0%)", y: -4 },
  show: {
    clipPath: "inset(0% 0% 0% 0%)",
    y: 0,
    transition: { duration: 0.45, ease: FEED },
  },
};

/** A list whose children print one line after another. */
export function Lines({
  children,
  className,
  as = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "ul" | "ol";
}) {
  const reduce = useReducedMotion();
  const Tag = as === "ul" ? motion.ul : as === "ol" ? motion.ol : motion.div;
  return (
    <Tag
      className={className}
      variants={linesV}
      initial={reduce ? false : "hidden"}
      whileInView="show"
      viewport={VIEW}
    >
      {children}
    </Tag>
  );
}

export function Line({
  children,
  className,
  as = "div",
  style,
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "li";
  style?: CSSProperties;
}) {
  const Tag = as === "li" ? motion.li : motion.div;
  return (
    <Tag className={className} variants={lineV} style={style}>
      {children}
    </Tag>
  );
}

/** Soft rise for things that are not paper (photos, devices). */
export function Rise({
  children,
  className,
  delay = 0,
  y = 30,
  style,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  style?: CSSProperties;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      style={style}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEW}
      transition={{ duration: 0.8, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/** The mono job line at the top of every printout. */
export function JobLine({
  job,
  title,
  right = "216 MM · 8 DOTS/MM",
}: {
  job: string;
  title: string;
  right?: string;
}) {
  return (
    <div className="v2-jobline">
      <span>
        <b>JOB {job}</b> {title}
      </span>
      <span className="v2-jobline-right">{right}</span>
    </div>
  );
}

/** Section heading: a small mono label, a big headline (accent words in the heat colour) and a lead. */
export function Head({
  label,
  title,
  accent = [],
  lead,
  align = "split",
  as = "h2",
}: {
  label: string;
  title: string;
  accent?: string[];
  lead?: string;
  align?: "split" | "stack" | "center";
  as?: "h1" | "h2";
}) {
  const Tag = as;
  const words = title.split(" ");
  return (
    <div className={`v2-head is-${align}`}>
      <div>
        <p className="v2-label">
          <span className="v2-led" aria-hidden />
          {label}
        </p>
        <Printout duration={0.9}>
          <Tag className={as === "h1" ? "v2-h1" : "v2-h2"}>
            {words.map((word, i) => (
              <span key={i}>
                {accent.includes(word) ? <em>{word}</em> : word}
                {i < words.length - 1 ? " " : ""}
              </span>
            ))}
          </Tag>
        </Printout>
      </div>
      {lead ? (
        <Printout delay={0.25} duration={0.8}>
          <p className="v2-lead">{lead}</p>
        </Printout>
      ) : null}
    </div>
  );
}

/**
 * A length of paper coming out of a printer mouth: the dark slot bar on top, the paper with a job line,
 * and a torn zig-zag edge at the bottom.
 */
export function Roll({
  id,
  job,
  title,
  children,
  className,
  tone = "paper",
}: {
  id?: string;
  job: string;
  title: string;
  children: ReactNode;
  className?: string;
  tone?: "paper" | "grey";
}) {
  return (
    <section id={id} className={`v2-roll tone-${tone} ${className ?? ""}`}>
      <div className="v2-mouth" aria-hidden>
        <span className="v2-mouth-led" />
        <span className="v2-mouth-slot" />
        <span className="v2-mouth-label">SEZNIK A4</span>
      </div>
      <div className="v2-paper">
        <JobLine job={job} title={title} />
        {children}
      </div>
      <div className="v2-tear" aria-hidden />
    </section>
  );
}

/** A full-bleed dark band, the colour of the printer body. */
export function Band({
  id,
  children,
  className,
}: {
  id?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={`v2-band ${className ?? ""}`}>
      <div className="v2-band-in">{children}</div>
    </section>
  );
}

/** A row like "ITEM ........ VALUE". */
export function Leader({
  left,
  right,
  strong = false,
}: {
  left: ReactNode;
  right: ReactNode;
  strong?: boolean;
}) {
  return (
    <div className={`v2-leader ${strong ? "strong" : ""}`}>
      <span>{left}</span>
      <i aria-hidden />
      <span>{right}</span>
    </div>
  );
}

export function Barcode({
  className,
  seed = 7,
}: {
  className?: string;
  seed?: number;
}) {
  const bars: number[] = [];
  let v = seed;
  for (let i = 0; i < 47; i++) {
    v = (v * 9301 + 49297) % 233280;
    bars.push(1 + Math.floor((v / 233280) * 3));
  }
  const total = bars.reduce((sum, w) => sum + w, 0);
  let x = 0;
  return (
    <svg
      className={`v2-barcode ${className ?? ""}`}
      viewBox={`0 0 ${total} 30`}
      preserveAspectRatio="none"
      aria-hidden
    >
      {bars.map((w, i) => {
        const rect =
          i % 2 === 0 ? (
            <rect key={i} x={x} y={0} width={w} height={30} />
          ) : null;
        x += w;
        return rect;
      })}
    </svg>
  );
}

export function Arrow() {
  return (
    <svg className="v2-arrow" viewBox="0 0 20 12" aria-hidden>
      <path
        d="M0 6 H18 M13 1 L18 6 L13 11"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
  );
}

export function Tick() {
  return (
    <svg className="v2-tick" viewBox="0 0 16 16" aria-hidden>
      <path
        d="M3 8.5 L6.5 12 L13 4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="square"
      />
    </svg>
  );
}

/** A printer photo with a sheet feeding out of its slot (the sheet sets the height). */
export function Feeder({
  model,
  children,
  className,
  delay = 0.5,
  duration = 2.4,
  live = true,
}: {
  model: PrinterId;
  children: ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  live?: boolean;
}) {
  const reduce = useReducedMotion();
  const p = PRINTERS.find((item) => item.id === model)!;
  const variants = {
    hidden: { y: "-100%" },
    show: { y: "0%", transition: { duration, delay, ease: FEED } },
  };
  const anim = reduce
    ? {}
    : live
      ? { variants, initial: "hidden", animate: "show" }
      : {
          variants,
          initial: "hidden",
          whileInView: "show",
          viewport: { once: true, amount: 0 },
        };
  return (
    <div
      className={`v2-feeder ${className ?? ""}`}
      style={{
        ["--aspect" as string]: p.aspect,
        ["--slot-y" as string]: p.slot.y,
        ["--x0" as string]: p.slot.x0,
        ["--x1" as string]: p.slot.x1,
      }}
    >
      <img
        className="v2-feeder-img"
        src={p.src}
        alt={p.name}
        draggable={false}
      />
      <div className="v2-feeder-slot">
        <motion.div className="v2-feeder-sheet" {...anim}>
          <InPrintout.Provider value={reduce ? false : delay + duration * 0.55}>
            {children}
          </InPrintout.Provider>
        </motion.div>
      </div>
    </div>
  );
}

export function Faq({ items = FAQ }: { items?: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  const reduce = useReducedMotion();
  return (
    <Lines className="v2-faq">
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <Line key={item.q} className={`v2-faq-item ${isOpen ? "open" : ""}`}>
            <button
              type="button"
              className="v2-faq-q"
              aria-expanded={isOpen}
              aria-controls={`v2-faq-${i}`}
              onClick={() => setOpen(isOpen ? null : i)}
            >
              <span className="v2-faq-n">
                Q{String(i + 1).padStart(2, "0")}
              </span>
              <span className="v2-faq-text">{item.q}</span>
              <span className="v2-faq-sign" aria-hidden>
                {isOpen ? "−" : "+"}
              </span>
            </button>
            <AnimatePresence initial={false}>
              {isOpen ? (
                <motion.div
                  id={`v2-faq-${i}`}
                  className="v2-faq-a"
                  initial={reduce ? false : { height: 0 }}
                  animate={{ height: "auto" }}
                  exit={reduce ? { opacity: 0 } : { height: 0 }}
                  transition={{ duration: 0.4, ease: FEED }}
                >
                  <p>
                    <span aria-hidden>A. </span>
                    {item.a}
                  </p>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </Line>
        );
      })}
    </Lines>
  );
}
