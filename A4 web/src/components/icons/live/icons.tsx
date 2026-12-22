import type { CSSProperties } from 'react';

import { LiveSvg, type LiveIconProps } from './LiveSvg';

/**
 * The studio's live icon set. One drawing language: 24×24, 1.8 stroke, round caps and joins, a single Seznik
 * green accent part per icon, and that part (or a small group) carries the idle animation (see live.css).
 */

const i = (n: number) => ({ '--i': n }) as CSSProperties;

const spark = (cx: number, cy: number, r: number) => {
  const k = r * 0.42;
  return `M${cx} ${cy - r}l${k} ${r - k} ${r - k} ${k} ${-(r - k)} ${k} ${-k} ${r - k} ${-k} ${-(r - k)} ${-(r - k)} ${-k} ${r - k} ${-k}z`;
};

export function LiveHome(p: LiveIconProps) {
  return (
    <LiveSvg name="home" dur={12} {...p}>
      <path d="M3.5 11 12 4l8.5 7" />
      <path d="M5.5 9.4V19a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V9.4" />
      <path d="M16.2 7.3V4.8h1.8v4" />
      <path className="a hm-glow f-ac" stroke="none" d="M10.7 20.5v-3.9a1.3 1.3 0 0 1 2.6 0v3.9z" />
      <path d="M10 20.5v-4a2 2 0 0 1 4 0v4" />
      <circle className="a hm-puff f-ac" stroke="none" cx="17.1" cy="2.6" r="1" />
    </LiveSvg>
  );
}

export function LiveCreate(p: LiveIconProps) {
  return (
    <LiveSvg name="create" dur={10} {...p}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5.5" />
      <path className="a cr-plus" d="M12 8.2v7.6M8.2 12h7.6" />
      <path className="a cr-spark f-ac" stroke="none" d={spark(20.2, 3.8, 2.6)} />
    </LiveSvg>
  );
}

export function LivePrinter(p: LiveIconProps) {
  return (
    <LiveSvg name="printer" dur={9} {...p}>
      <path d="M7.5 9V5a1.5 1.5 0 0 1 1.5-1.5h6A1.5 1.5 0 0 1 16.5 5v4" />
      <rect x="3.5" y="9" width="17" height="8" rx="2.5" />
      <path d="M7 14.4h10" />
      <g className="a pr-sheet">
        <path className="f-paper" d="M8 14.4h8v5.6a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1z" />
        <path className="s-ac" d="M10 17.2h4M10 19h2.4" />
      </g>
      <circle className="a pr-led f-ac" stroke="none" cx="17.2" cy="11.7" r="1" />
    </LiveSvg>
  );
}

export function LiveSync(p: LiveIconProps) {
  return (
    <LiveSvg name="sync" dur={12} {...p}>
      <g className="a sy-rot">
        <path d="M19.8 11a8 8 0 0 0-13.6-4.7L4 8.6" />
        <path d="M4 4.2v4.4h4.4" />
        <path d="M4.2 13a8 8 0 0 0 13.6 4.7l2.2-2.3" />
        <path d="M20 19.8v-4.4h-4.4" />
      </g>
      <circle className="a sy-dot f-ac" stroke="none" cx="12" cy="12" r="1.4" />
      <path className="sy-check s-ac" pathLength={1} d="M9.2 12.2l1.9 1.9 3.7-3.8" />
      <path className="sy-bang s-ac" d="M12 9.3v3.2M12 15.2v.01" />
    </LiveSvg>
  );
}

export function LiveCloud(p: LiveIconProps) {
  return (
    <LiveSvg name="cloud" dur={11} {...p}>
      <path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9z" />
      <path className="a cl-up s-ac" d="M12 16.6v-4.8M9.9 13.7l2.1-2.1 2.1 2.1" />
    </LiveSvg>
  );
}

export function LiveDrive(p: LiveIconProps) {
  return (
    <LiveSvg name="drive" dur={10} {...p}>
      <path d="M3.5 13.5 6.2 6a1.5 1.5 0 0 1 1.4-1h8.8a1.5 1.5 0 0 1 1.4 1l2.7 7.5" />
      <rect x="3.5" y="13.5" width="17" height="6.5" rx="2" />
      <path d="M7 16.8h4" />
      <circle className="a dr-led f-ac" stroke="none" cx="16.8" cy="16.8" r="1.1" />
    </LiveSvg>
  );
}

export function LiveCanvas(p: LiveIconProps) {
  return (
    <LiveSvg name="canvas" dur={9} {...p}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
      <circle className="a cv-sun f-soft" cx="15.6" cy="8.3" r="1.7" />
      <path className="a cv-stroke dash s-ac" pathLength={1} strokeWidth={2.1} d="M6.8 16.2c1.3-2.6 2.6-3.6 3.8-2.2 1.1 1.3 2.2 1.6 3.4.1 1-1.2 2-1.7 3.2-1.2" />
    </LiveSvg>
  );
}

export function LivePdf(p: LiveIconProps) {
  return (
    <LiveSvg name="pdf" dur={10} {...p}>
      <path d="M14 3.5H7A2.5 2.5 0 0 0 4.5 6v12A2.5 2.5 0 0 0 7 20.5h10a2.5 2.5 0 0 0 2.5-2.5V9" />
      <path className="a pdf-fold f-soft" d="M14 3.5V9h5.5z" />
      <path className="s-ac" d="M8 13h8M8 16.5h5" />
    </LiveSvg>
  );
}

export function LivePdfEdit(p: LiveIconProps) {
  return (
    <LiveSvg name="pdfedit" dur={10} {...p}>
      <path d="M14 3.5H7A2.5 2.5 0 0 0 4.5 6v12A2.5 2.5 0 0 0 7 20.5h4" />
      <path d="M14 3.5V9h5.5M14 3.5 19.5 9v1.8" />
      <path className="a pe-line dash s-ac" pathLength={1} d="M8 13h4.5M8 16.3h2.5" />
      <path className="a pe-pen" d="M20.4 13.4a1.6 1.6 0 0 1 0 2.3l-5.5 5.5-2.8.7.7-2.8 5.5-5.5a1.6 1.6 0 0 1 2.1-.2z" />
    </LiveSvg>
  );
}

export function LiveConvert(p: LiveIconProps) {
  return (
    <LiveSvg name="convert" dur={10} {...p}>
      <rect x="3.5" y="3.5" width="8" height="10.5" rx="1.8" />
      <rect className="f-soft" x="12.5" y="10" width="8" height="10.5" rx="1.8" />
      <path className="a cvt-a s-ac" d="M14.2 4.4h2.8a2.3 2.3 0 0 1 2.3 2.3v.9M17.6 6.2l1.7 1.7 1.7-1.7" />
      <path className="a cvt-b s-ac" d="M9.8 19.6H7a2.3 2.3 0 0 1-2.3-2.3v-.9M6.4 17.8l-1.7-1.7-1.7 1.7" />
    </LiveSvg>
  );
}

export function LiveKids(p: LiveIconProps) {
  return (
    <LiveSvg name="kids" dur={9} {...p}>
      <circle cx="11" cy="13" r="7.5" />
      <path d="M8.3 15.2c1.5 1.6 3.9 1.6 5.4 0" />
      <path d="M8.7 11h.01M13.3 11h.01" strokeWidth={2.5} />
      <path className="a kd-star f-ac" stroke="none" d={spark(19.4, 4.6, 3)} />
    </LiveSvg>
  );
}

export function LiveStudy(p: LiveIconProps) {
  return (
    <LiveSvg name="study" dur={11} {...p}>
      <path d="M2.5 9.2 12 4.8l9.5 4.4L12 13.6z" />
      <path d="M6.5 11.3v4.2c0 1.6 2.5 3 5.5 3s5.5-1.4 5.5-3v-4.2" />
      <g className="a st-tassel">
        <path d="M21.5 9.2v5" />
        <circle className="f-ac" stroke="none" cx="21.5" cy="15.3" r="1.3" />
      </g>
    </LiveSvg>
  );
}

export function LiveAssistant(p: LiveIconProps) {
  return (
    <LiveSvg name="assistant" dur={7} {...p}>
      <path d="M20.5 11.4c0 4.3-3.8 7.7-8.5 7.7-1.2 0-2.4-.2-3.4-.6L3.5 20l1.4-3.9a7.2 7.2 0 0 1-1.4-4.7c0-4.3 3.8-7.8 8.5-7.8s8.5 3.5 8.5 7.8z" />
      <circle className="a as-d f-ac" stroke="none" cx="8.3" cy="11.5" r="1.25" style={i(0)} />
      <circle className="a as-d f-ac" stroke="none" cx="12" cy="11.5" r="1.25" style={i(1)} />
      <circle className="a as-d f-ac" stroke="none" cx="15.7" cy="11.5" r="1.25" style={i(2)} />
    </LiveSvg>
  );
}

export function LiveBills(p: LiveIconProps) {
  return (
    <LiveSvg name="bills" dur={10} {...p}>
      <path d="M5 20.5V5A1.5 1.5 0 0 1 6.5 3.5h8A1.5 1.5 0 0 1 16 5v6" />
      <path d="M5 20.5l2-1.3 2 1.3 2-1.3" />
      <path d="M8 7.6h5M8 10.6h5M8 13.6h2.5" />
      <ellipse className="f-ac" cx="17.6" cy="19.3" rx="3.2" ry="1.3" />
      <ellipse className="f-ac" cx="17.6" cy="17.2" rx="3.2" ry="1.3" />
      <ellipse className="a bl-coin f-ac" cx="17.6" cy="15.1" rx="3.2" ry="1.3" />
    </LiveSvg>
  );
}

export function LiveJobs(p: LiveIconProps) {
  return (
    <LiveSvg name="jobs" dur={24} {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.4V12" />
      <path className="a jb-hand s-ac" d="M12 12l3.3 2" />
      <circle className="f-ac" stroke="none" cx="12" cy="12" r="1.1" />
    </LiveSvg>
  );
}

export function LiveMe(p: LiveIconProps) {
  return (
    <LiveSvg name="me" dur={12} {...p}>
      <circle cx="11" cy="8.4" r="3.8" />
      <path d="M3.8 20.2c.9-3.7 3.7-5.7 7.2-5.7s6.3 2 7.2 5.7" />
      <circle className="a me-dot f-ac" stroke="none" cx="18.4" cy="5.4" r="1.8" />
    </LiveSvg>
  );
}

export function LiveTattoo(p: LiveIconProps) {
  return (
    <LiveSvg name="tattoo" dur={10} {...p}>
      <path d="M10 3.5c.6 3.8 2.2 5.4 6 6-3.8.6-5.4 2.2-6 6-.6-3.8-2.2-5.4-6-6 3.8-.6 5.4-2.2 6-6z" />
      <path className="a tt-s f-ac" stroke="none" d={spark(18.6, 16.4, 2.6)} style={i(0)} />
      <path className="a tt-s f-ac" stroke="none" d={spark(18.4, 4.4, 1.9)} style={i(1)} />
      <path className="a tt-s f-ac" stroke="none" d={spark(5.2, 18.8, 1.7)} style={i(2)} />
    </LiveSvg>
  );
}

export function LiveLabels(p: LiveIconProps) {
  return (
    <LiveSvg name="labels" dur={10} {...p}>
      <g className="a lb-tag">
        <path d="M3.5 11.8V5A1.5 1.5 0 0 1 5 3.5h6.8l8.6 8.6a1.6 1.6 0 0 1 0 2.2l-6.1 6.1a1.6 1.6 0 0 1-2.2 0z" />
        <circle className="f-ac" stroke="none" cx="8" cy="8" r="1.6" />
      </g>
    </LiveSvg>
  );
}

export function LiveBag(p: LiveIconProps) {
  return (
    <LiveSvg name="bag" dur={10} {...p}>
      <g className="a bg-bag">
        <path d="M5.8 7.5h12.4l1 12a1.6 1.6 0 0 1-1.6 1.7H6.4a1.6 1.6 0 0 1-1.6-1.7z" />
        <path d="M9 10V6.8a3 3 0 0 1 6 0V10" />
        <circle className="f-ac" stroke="none" cx="12" cy="15" r="1.5" />
      </g>
    </LiveSvg>
  );
}

export function LiveStore(p: LiveIconProps) {
  return (
    <LiveSvg name="store" dur={11} {...p}>
      <path d="M5.5 11.5V19A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5v-7.5" />
      <path d="M10 20.5v-3.8a2 2 0 0 1 4 0v3.8" />
      <path d="M3.5 8.5 5 3.5h14l1.5 5" />
      <path className="a sr-awn s-ac" d="M3.5 8.5a2.8 2.8 0 0 0 5.7 0 2.8 2.8 0 0 0 5.6 0 2.8 2.8 0 0 0 5.7 0" />
    </LiveSvg>
  );
}

export function LiveScan(p: LiveIconProps) {
  return (
    <LiveSvg name="scan" dur={8} {...p}>
      <path d="M4 8.5v-2A2.5 2.5 0 0 1 6.5 4h2M15.5 4h2A2.5 2.5 0 0 1 20 6.5v2M20 15.5v2a2.5 2.5 0 0 1-2.5 2.5h-2M8.5 20h-2A2.5 2.5 0 0 1 4 17.5v-2" />
      <path className="a sc-line s-ac" strokeWidth={2} d="M6.8 12h10.4" />
    </LiveSvg>
  );
}

export function LivePhoto(p: LiveIconProps) {
  return (
    <LiveSvg name="photo" dur={11} {...p}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
      <circle className="a ph-sun f-ac" stroke="none" cx="15.6" cy="9.2" r="1.7" />
      <path d="M3.6 16.6l4.5-4.5a1.5 1.5 0 0 1 2.1 0l5.6 5.6M13.8 15.6l1.3-1.3a1.5 1.5 0 0 1 2.1 0l3.2 3.2" />
    </LiveSvg>
  );
}

export function LiveOffice(p: LiveIconProps) {
  return (
    <LiveSvg name="office" dur={11} {...p}>
      <g className="a of-case">
        <rect x="3.5" y="7.5" width="17" height="12.5" rx="2.5" />
        <path d="M9 7.5V6A1.5 1.5 0 0 1 10.5 4.5h3A1.5 1.5 0 0 1 15 6v1.5" />
        <path d="M3.5 12.6h6.8M13.7 12.6h6.8" />
      </g>
      <rect className="a of-latch f-ac" stroke="none" x="10.4" y="11" width="3.2" height="3.2" rx="0.9" />
    </LiveSvg>
  );
}

export function LiveAgreements(p: LiveIconProps) {
  return (
    <LiveSvg name="agreements" dur={11} {...p}>
      <path d="M14.5 20.5h-8A1.5 1.5 0 0 1 5 19V5a1.5 1.5 0 0 1 1.5-1.5H14l4 4v3.8" />
      <path d="M14 3.5v4h4" />
      <path d="M8 8.2h3.5M8 11.2h6" />
      <path className="a ag-sign dash s-ac" pathLength={1} d="M7.6 16.7c.9-1.8 1.7-2 1.9-.6.2 1.5 1 .4 1.8-.6.6-.7 1.1-.4 1.1.4.1.6.6.8 1.4.3" />
      <path d="M15.7 18.6 19.9 14.4a1.3 1.3 0 0 1 1.9 1.9l-4.2 4.2-2.4.6z" />
    </LiveSvg>
  );
}

export function LiveId(p: LiveIconProps) {
  return (
    <LiveSvg name="id" dur={12} {...p}>
      <rect x="2.8" y="5.5" width="18.4" height="13" rx="2.5" />
      <circle cx="8.3" cy="10.6" r="2" />
      <path d="M5.6 15.8c.6-1.5 1.6-2.2 2.7-2.2s2.1.7 2.7 2.2" />
      <path className="a id-l s-ac" d="M14 10h4.2" style={i(0)} />
      <path className="a id-l s-ac" d="M14 13.5h2.8" style={i(1)} />
    </LiveSvg>
  );
}

export function LivePaper(p: LiveIconProps) {
  return (
    <LiveSvg name="paper" dur={12} {...p}>
      <rect x="5" y="3.5" width="14" height="17" rx="2.5" />
      <path className="a pp-l dash s-ac" pathLength={1} d="M8.2 8.5h7.6" style={i(0)} />
      <path className="a pp-l dash s-ac" pathLength={1} d="M8.2 12h7.6" style={i(1)} />
      <path className="a pp-l dash s-ac" pathLength={1} d="M8.2 15.5h4.6" style={i(2)} />
    </LiveSvg>
  );
}

export function LiveQr(p: LiveIconProps) {
  return (
    <LiveSvg name="qr" dur={10} {...p}>
      <rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.6" />
      <rect x="14" y="3.5" width="6.5" height="6.5" rx="1.6" />
      <rect x="3.5" y="14" width="6.5" height="6.5" rx="1.6" />
      <path d="M6.75 6.75h.01M17.25 6.75h.01M6.75 17.25h.01" strokeWidth={2.6} />
      <rect className="a qr-p f-ac" stroke="none" x="14" y="14" width="2.7" height="2.7" rx="0.7" style={i(0)} />
      <rect className="a qr-p f-ac" stroke="none" x="17.8" y="14" width="2.7" height="2.7" rx="0.7" style={i(1)} />
      <rect className="a qr-p f-ac" stroke="none" x="17.8" y="17.8" width="2.7" height="2.7" rx="0.7" style={i(2)} />
      <rect className="a qr-p f-ac" stroke="none" x="14" y="17.8" width="2.7" height="2.7" rx="0.7" style={i(3)} />
    </LiveSvg>
  );
}

export function LiveMap(p: LiveIconProps) {
  return (
    <LiveSvg name="map" dur={11} {...p}>
      <path d="M3.5 6.6 8.5 4.5l7 2.5 5-2.1v12.5l-5 2.1-7-2.5-5 2.1z" />
      <path d="M8.5 4.5V17M15.5 7v12.5" />
      <g className="a mp-pin">
        <path className="f-ac" d="M12 14.2s-2.7-2.5-2.7-4.5a2.7 2.7 0 0 1 5.4 0c0 2-2.7 4.5-2.7 4.5z" />
        <circle className="f-paper" stroke="none" cx="12" cy="9.7" r="0.95" />
      </g>
    </LiveSvg>
  );
}

export function LiveCollage(p: LiveIconProps) {
  return (
    <LiveSvg name="collage" dur={12} {...p}>
      <rect className="a cg-t" x="3.5" y="3.5" width="8.5" height="17" rx="2" style={i(0)} />
      <rect className="a cg-t" x="14" y="3.5" width="6.5" height="7.5" rx="2" style={i(1)} />
      <rect className="a cg-t" x="14" y="13" width="6.5" height="7.5" rx="2" style={i(2)} />
    </LiveSvg>
  );
}

export function LivePoster(p: LiveIconProps) {
  return (
    <LiveSvg name="poster" dur={10} {...p}>
      <path className="a po-a" d="M14.5 3.5h6v6M20.5 3.5 14.2 9.8" />
      <path className="a po-b" d="M9.5 20.5h-6v-6M3.5 20.5l6.3-6.3" />
      <rect className="f-ac" stroke="none" x="10.3" y="10.3" width="3.4" height="3.4" rx="1" />
    </LiveSvg>
  );
}

export function LiveWeb(p: LiveIconProps) {
  return (
    <LiveSvg name="web" dur={14} {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17" />
      <ellipse className="a wb-m s-ac" cx="12" cy="12" rx="3.7" ry="8.5" />
    </LiveSvg>
  );
}

export function LiveExtract(p: LiveIconProps) {
  return (
    <LiveSvg name="extract" dur={8} {...p}>
      <path d="M4.5 7V5.5h11V7M10 5.5v13M7.8 18.5h4.4" />
      <path className="a ex-cur s-ac" strokeWidth={2} d="M18.5 10.5v8.5" />
    </LiveSvg>
  );
}

export function LiveCards(p: LiveIconProps) {
  return (
    <LiveSvg name="cards" dur={11} {...p}>
      <path className="a cd-card f-paper" d="M6.5 11.5V5.5A1.5 1.5 0 0 1 8 4h8a1.5 1.5 0 0 1 1.5 1.5v6" />
      <path className="s-ac" d="M9.5 7h5" />
      <rect x="3.5" y="9.5" width="17" height="11" rx="2" />
      <path d="M3.8 10.6 12 16l8.2-5.4" />
    </LiveSvg>
  );
}

export function LiveHeart(p: LiveIconProps) {
  return (
    <LiveSvg name="heart" dur={9} {...p}>
      <path d="M12 20s-7.5-4.4-7.5-10.1A4.3 4.3 0 0 1 12 7.5a4.3 4.3 0 0 1 7.5 2.4C19.5 15.6 12 20 12 20z" />
      <path className="a ht-in f-ac" stroke="none" d="M12 16.4s-3.9-2.4-3.9-5.4a2.2 2.2 0 0 1 3.9-1.3 2.2 2.2 0 0 1 3.9 1.3c0 3-3.9 5.4-3.9 5.4z" />
    </LiveSvg>
  );
}

export function LiveTemplates(p: LiveIconProps) {
  return (
    <LiveSvg name="templates" dur={12} {...p}>
      <rect className="a tp-t" x="3.5" y="3.5" width="7.2" height="7.2" rx="2" style={i(0)} />
      <rect className="a tp-t" x="13.3" y="3.5" width="7.2" height="7.2" rx="2" style={i(1)} />
      <rect className="a tp-t" x="13.3" y="13.3" width="7.2" height="7.2" rx="2" style={i(2)} />
      <rect className="a tp-t" x="3.5" y="13.3" width="7.2" height="7.2" rx="2" style={i(3)} />
    </LiveSvg>
  );
}

export function LiveAward(p: LiveIconProps) {
  return (
    <LiveSvg name="award" dur={11} {...p}>
      <circle cx="12" cy="9" r="5.6" />
      <path d="M8.6 13.5 7.2 20.5l4.8-2.3 4.8 2.3-1.4-7" />
      <path className="a aw-star f-ac" stroke="none" d="M12 5.9l.95 1.95 2.15.3-1.55 1.5.37 2.13L12 10.77l-1.92 1.01.37-2.13-1.55-1.5 2.15-.3z" />
    </LiveSvg>
  );
}

export function LivePencil(p: LiveIconProps) {
  return (
    <LiveSvg name="pencil" dur={10} {...p}>
      <g className="a pn-pen">
        <path d="M15.2 4.3a2 2 0 0 1 2.9 0l1.6 1.6a2 2 0 0 1 0 2.9L9.4 19.1 4.5 20l.9-4.9z" />
        <path d="M13.4 6.1l4.5 4.5" />
      </g>
      <path className="a pn-line dash s-ac" pathLength={1} d="M13.5 20.5h7" />
    </LiveSvg>
  );
}

export function LiveSearch(p: LiveIconProps) {
  return (
    <LiveSvg name="search" dur={10} {...p}>
      <g className="a se-g">
        <circle cx="10.5" cy="10.5" r="6.2" />
        <path d="M15.1 15.1 20.3 20.3" />
        <path className="s-ac" d="M7.8 10.4a2.7 2.7 0 0 1 2.7-2.7" />
      </g>
    </LiveSvg>
  );
}

export function LivePalette(p: LiveIconProps) {
  return (
    <LiveSvg name="palette" dur={11} {...p}>
      <path d="M12 3.5a8.5 8.5 0 0 0 0 17c1.2 0 1.9-.9 1.9-1.9 0-.5-.2-.9-.5-1.3-.3-.3-.5-.8-.5-1.3 0-1 .9-1.9 1.9-1.9h2.1a4.1 4.1 0 0 0 4.1-4.1C21 6.9 17 3.5 12 3.5z" />
      <circle className="a pl-d f-ac" stroke="none" cx="7.6" cy="11.2" r="1.35" style={i(0)} />
      <circle className="a pl-d f-ac" stroke="none" cx="9.7" cy="7.3" r="1.35" style={i(1)} />
      <circle className="a pl-d f-ac" stroke="none" cx="14.2" cy="7" r="1.35" style={i(2)} />
      <circle className="a pl-d f-ac" stroke="none" cx="17.1" cy="10.3" r="1.35" style={i(3)} />
    </LiveSvg>
  );
}

export function LiveGift(p: LiveIconProps) {
  return (
    <LiveSvg name="gift" dur={11} {...p}>
      <rect x="4.2" y="11" width="15.6" height="9.5" rx="1.8" />
      <path d="M12 11v9.5" />
      <g className="a gf-lid">
        <rect x="3" y="7.5" width="18" height="3.5" rx="1.2" />
        <path className="s-ac" d="M12 7.5c-1-2.8-4.8-3.6-4.8-1.4 0 1 1.3 1.4 4.8 1.4zM12 7.5c1-2.8 4.8-3.6 4.8-1.4 0 1-1.3 1.4-4.8 1.4z" />
      </g>
    </LiveSvg>
  );
}

export function LiveCalc(p: LiveIconProps) {
  return (
    <LiveSvg name="calc" dur={10} {...p}>
      <rect x="5" y="3" width="14" height="18" rx="2.5" />
      <rect className="f-soft" x="7.5" y="5.5" width="9" height="4" rx="1" />
      <path className="a ca-num s-ac" d="M14.4 7.5h.8" strokeWidth={2} />
      <path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16.8h.01M12 16.8h.01" strokeWidth={2.3} />
      <circle className="a ca-eq f-ac" stroke="none" cx="15.5" cy="16.8" r="1.4" />
    </LiveSvg>
  );
}

export function LiveChat(p: LiveIconProps) {
  return (
    <LiveSvg name="chat" dur={10} {...p}>
      <path d="M7.9 19.6A8.5 8.5 0 1 0 4.4 16L3 21z" />
      <path className="a ch-tick dash s-ac" pathLength={1} d="M7.6 12.3l1.9 1.9 3.4-3.5M12.3 14.1l.1.1 3.5-3.6" />
    </LiveSvg>
  );
}

export function LiveGeneric(p: LiveIconProps) {
  return (
    <LiveSvg name="generic" dur={11} {...p}>
      <path d="M13.5 3.5H7A2.5 2.5 0 0 0 4.5 6v12A2.5 2.5 0 0 0 7 20.5h10a2.5 2.5 0 0 0 2.5-2.5V9.5z" />
      <path d="M13.5 3.5v6h6" />
      <path className="a gn-s f-ac" stroke="none" d={spark(10.5, 14.5, 3)} />
    </LiveSvg>
  );
}
