import { Bluetooth, Laptop, Smartphone } from '~/components/icons/glyph';

/**
 * Bespoke animated drawings for the site pages. All motion is CSS (transform/opacity),
 * switched off for reduced motion in site-pages.css.
 */

/** A slim A4 printer feeding out a page that prints as it rises. */
export function PrintingArt({ className }: { className?: string }) {
  return (
    <svg className={`site-printing ${className ?? ''}`} viewBox="0 0 320 240" role="img" aria-label="A portable A4 printer printing a page">
      <defs>
        <clipPath id="site-printing-clip">
          <rect x="0" y="0" width="320" height="170" />
        </clipPath>
        <linearGradient id="site-printing-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#DFE7E2" />
        </linearGradient>
      </defs>
      <ellipse cx="160" cy="222" rx="128" ry="9" fill="rgba(0,92,42,0.14)" />
      <g clipPath="url(#site-printing-clip)">
        <g className="site-printing-paper">
          <rect x="88" y="20" width="144" height="200" rx="3" fill="#FFFFFF" stroke="#C9D3CE" strokeWidth="1.4" />
          <rect x="104" y="38" width="70" height="8" rx="3" fill="#1F2A25" />
          <rect x="104" y="54" width="40" height="5" rx="2.5" fill="#C9D3CE" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <rect key={i} x="104" y={74 + i * 13} width={[112, 96, 104, 80, 108, 90, 70][i]} height="5" rx="2.5" fill="#C9D3CE" />
          ))}
          <rect x="176" y="172" width="40" height="12" rx="6" fill="#00B451" />
        </g>
      </g>
      <rect x="40" y="160" width="240" height="56" rx="20" fill="url(#site-printing-body)" stroke="#AFBDB6" strokeWidth="1.6" />
      <rect x="62" y="164" width="196" height="7" rx="3.5" fill="#2B3330" />
      <rect className="site-printing-heat" x="70" y="165" width="180" height="5" rx="2.5" fill="#FFB7A4" />
      <rect x="40" y="194" width="240" height="8" fill="#00B451" opacity="0.9" />
      <circle cx="252" cy="182" r="4.5" fill="#00B451" className="site-printing-led" />
      <circle cx="236" cy="182" r="3.6" fill="#C8D2CD" />
    </svg>
  );
}

/** Phone (or laptop) and printer, with pulses going out and dots running along the link. */
export function PairingArt({ device = 'phone', className }: { device?: 'phone' | 'laptop'; className?: string }) {
  const Device = device === 'phone' ? Smartphone : Laptop;
  return (
    <div className={`site-pair ${className ?? ''}`} role="img" aria-label={`A ${device} connecting to the printer over Bluetooth`}>
      <div className="site-pair-node">
        <span className="site-pair-pulse" />
        <span className="site-pair-pulse" style={{ animationDelay: '-1.2s' }} />
        <span className="site-pair-icon">
          <Device size={34} strokeWidth={1.6} />
        </span>
      </div>
      <div className="site-pair-link" aria-hidden>
        <span className="site-pair-dot" />
        <span className="site-pair-dot" style={{ animationDelay: '-0.6s' }} />
        <span className="site-pair-dot" style={{ animationDelay: '-1.2s' }} />
        <span className="site-pair-bt">
          <Bluetooth size={18} />
        </span>
      </div>
      <div className="site-pair-node">
        <span className="site-pair-pulse" style={{ animationDelay: '-0.6s' }} />
        <span className="site-pair-icon is-printer">
          <svg viewBox="0 0 64 40" width="58" height="36" aria-hidden>
            <rect x="14" y="2" width="36" height="20" rx="1.5" fill="#FFFFFF" stroke="#C9D3CE" />
            <rect x="19" y="7" width="18" height="2.4" rx="1.2" fill="#2B3330" />
            <rect x="19" y="12" width="24" height="2" rx="1" fill="#C9D3CE" />
            <rect x="3" y="18" width="58" height="18" rx="7" fill="#F2F5F3" stroke="#AFBDB6" />
            <rect x="8" y="19.5" width="48" height="2.6" rx="1.3" fill="#2B3330" />
            <rect x="3" y="29" width="58" height="3.4" fill="#00B451" />
            <circle cx="54" cy="25" r="1.8" fill="#00B451" />
          </svg>
        </span>
      </div>
    </div>
  );
}
