import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import { useEffect, useState } from "react";

import type { SitePage, VariantMeta, VariantProps } from "../types";
import { LINKS } from "./content";
import { DotText } from "./dots";
import { FeaturesPage } from "./Features";
import { HomePage } from "./Home";
import { Barcode, Leader } from "./parts";
import { PrintersPage } from "./Printers";
import "./v2.css";

export const meta: VariantMeta = {
  id: "v2",
  name: "Thermal Receipt",
  idea: "The site is the printout: a printer head feeds the hero page, and every section prints line by line on thermal paper, with dot-matrix numerals, torn edges and one hot orange accent.",
};

const NAV: { id: SitePage; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "features", label: "Features" },
  { id: "printers", label: "Printers" },
];

function Bar({ page, onNavigate }: VariantProps) {
  const [open, setOpen] = useState(false);
  const go = (id: SitePage) => {
    setOpen(false);
    onNavigate(id);
  };
  return (
    <header className="v2-bar">
      <div className="v2-bar-in">
        <button
          type="button"
          className="v2-logo"
          onClick={() => go("home")}
          aria-label="Seznik A4, home"
        >
          <span className="v2-logo-mark" aria-hidden>
            <DotText
              text="A4"
              ghost={false}
              ink="#f3f2ee"
              className="v2-logo-dots"
            />
          </span>
          <span className="v2-logo-word">Seznik</span>
        </button>
        <nav className="v2-bar-nav" aria-label="Main">
          {NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              className={page === item.id ? "on" : ""}
              aria-current={page === item.id ? "page" : undefined}
              onClick={() => go(item.id)}
            >
              {item.label}
            </button>
          ))}
          <a href={page === "home" ? "#v2-plans" : LINKS.download}>
            {page === "home" ? "Pricing" : "Download"}
          </a>
        </nav>
        <div className="v2-bar-act">
          <span className="v2-bar-status" aria-hidden>
            <span className="v2-led on" /> READY
          </span>
          <a className="v2-bar-signin" href={LINKS.signIn}>
            Sign in
          </a>
          <a className="v2-btn v2-btn-heat v2-btn-sm" href={LINKS.studio}>
            Open Studio
          </a>
          <button
            type="button"
            className="v2-bar-menu"
            aria-expanded={open}
            aria-controls="v2-menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open ? (
          <motion.div
            id="v2-menu"
            className="v2-menu"
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.35 }}
          >
            {NAV.map((item, i) => (
              <button
                key={item.id}
                type="button"
                className={page === item.id ? "on" : ""}
                onClick={() => go(item.id)}
              >
                <span>{String(i + 1).padStart(2, "0")}</span>
                {item.label}
              </button>
            ))}
            <a href={LINKS.download}>
              <span>04</span>Download
            </a>
            <a href={LINKS.signIn}>
              <span>05</span>Sign in
            </a>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

function Footer({ onNavigate }: { onNavigate: (page: SitePage) => void }) {
  const cols: {
    title: string;
    links: { label: string; href?: string; page?: SitePage }[];
  }[] = [
    {
      title: "Product",
      links: [
        { label: "Home", page: "home" },
        { label: "Features", page: "features" },
        { label: "Printers", page: "printers" },
        { label: "Open Studio", href: LINKS.studio },
        { label: "AI assistant", href: LINKS.assistant },
      ],
    },
    {
      title: "Get started",
      links: [
        { label: "Download the app", href: LINKS.download },
        { label: "Connect a printer", href: LINKS.printer },
        { label: "Shop printers and paper", href: LINKS.store },
        { label: "Sign in", href: LINKS.signIn },
      ],
    },
    {
      title: "Help",
      links: [
        { label: "How it works", href: "/how-it-works" },
        { label: "Support", href: "/support" },
        { label: "About", href: "/about" },
        { label: "Privacy", href: "/privacy" },
        { label: "Terms", href: "/terms" },
      ],
    },
  ];
  return (
    <footer className="v2-footer">
      <div className="v2-footer-slip">
        <div className="v2-footer-top">
          <DotText text="SEZNIK A4" className="v2-footer-word" />
          <p>
            Portable thermal A4 printers, a phone app and a website. Bills,
            documents, worksheets and designs. No ink, ever.
          </p>
        </div>
        <div className="v2-footer-cols">
          {cols.map((col) => (
            <div key={col.title} className="v2-footer-col">
              <p className="v2-receipt-title">{col.title.toUpperCase()}</p>
              <ul>
                {col.links.map((link) => (
                  <li key={link.label}>
                    {link.page ? (
                      <button
                        type="button"
                        onClick={() => onNavigate(link.page!)}
                      >
                        {link.label}
                      </button>
                    ) : (
                      <a href={link.href}>{link.label}</a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="v2-receipt-rule" />
        <div className="v2-footer-totals">
          <Leader left="PRINTED IN" right="INDIA" />
          <Leader left="INK USED" right="0 ML" />
          <Leader left="© 2026" right="SEZNIK" />
        </div>
        <div className="v2-footer-thanks">
          <Barcode seed={42} />
          <p>THANK YOU · VISIT AGAIN</p>
        </div>
      </div>
      <div className="v2-tear v2-tear-light" aria-hidden />
    </footer>
  );
}

function Feed() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });
  return <motion.div className="v2-progress" style={{ scaleX }} aria-hidden />;
}

export default function Variant({ page, onNavigate }: VariantProps) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);
  return (
    <div className="sl-v2">
      <Feed />
      <Bar page={page} onNavigate={onNavigate} />
      <main>
        {page === "home" ? <HomePage onNavigate={onNavigate} /> : null}
        {page === "features" ? <FeaturesPage /> : null}
        {page === "printers" ? <PrintersPage /> : null}
      </main>
      <Footer onNavigate={onNavigate} />
    </div>
  );
}
