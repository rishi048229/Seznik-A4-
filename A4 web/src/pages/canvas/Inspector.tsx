import {
  Morph,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDownToLine,
  ArrowUpToLine,
  ChevronDown,
  ChevronUp,
  Copy,
  Lock,
  LockOpen,
  Replace,
  Trash2,
  X,
} from '~/components/icons/glyph';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';

import { QR_LEVELS, QUIET_OPTIONS, codeIssue, switchKind, symbologyOf } from '@/lib/canvas/code';
import { PALETTE } from '@/lib/canvas/factory';
import { FONTS } from '@/lib/canvas/fonts';
import type { AlignTo, Order } from '@/lib/canvas/ops';
import type { El, ImageMode, QrLevel } from '@/lib/canvas/types';
import { SYMBOLOGIES, sampleValue, type Symbology } from '@/lib/printables/barcodes';

import { Field, IconBtn, NumberBox, Seg, Slider, Swatches } from './controls';
import { QrWizard } from './QrWizard';
import { SvgSections } from './SvgPanel';

export type InspectorActions = {
  patch: (patch: Partial<El>, key?: string) => void;
  onOrder: (order: Order) => void;
  onAlign: (to: AlignTo) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onToggleLock: () => void;
  onReplaceImage: () => void;
  onDone: () => void;
  /** Lays copies of the element out on its page (count 0 = as many as fit). */
  onTile?: (count: number, gap: number) => void;
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="cv-section">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

/**
 * The text box keeps what is typed itself and hands it to the design after a short pause, so a
 * busy page is not re-laid out on every key press.
 */
function DraftText({ value, onCommit, boxRef }: { value: string; onCommit: (text: string) => void; boxRef: RefObject<HTMLTextAreaElement | null> }) {
  const [draft, setDraft] = useState(value);
  const [seen, setSeen] = useState(value);
  const timer = useRef(0);
  const pending = useRef<string | null>(null);
  if (value !== seen) {
    setSeen(value);
    // Undo, redo or a change from elsewhere: show it, unless the person is mid-typing.
    if (pending.current === null) setDraft(value);
  }
  const flush = () => {
    window.clearTimeout(timer.current);
    if (pending.current !== null) {
      const text = pending.current;
      pending.current = null;
      onCommit(text);
    }
  };
  const flushRef = useRef(flush);
  useLayoutEffect(() => {
    flushRef.current = flush;
  });
  // Whatever is still pending is kept when the panel closes or another element is picked.
  useEffect(() => () => flushRef.current(), []);
  return (
    <textarea
      ref={boxRef}
      className="input cv-textarea"
      rows={3}
      value={draft}
      onChange={(event) => {
        const text = event.target.value;
        setDraft(text);
        pending.current = text;
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(flush, 160);
      }}
      onBlur={flush}
      aria-label="Text"
    />
  );
}

export function Inspector({ el, actions, focusText }: { el: El; actions: InspectorActions; focusText: number }) {
  const { patch } = actions;
  const textBox = useRef<HTMLTextAreaElement>(null);
  const valueBox = useRef<HTMLInputElement>(null);
  // A new text box (or a double-click on one) puts the cursor in its text.
  useEffect(() => {
    if (focusText === 0) return;
    const node = textBox.current ?? valueBox.current;
    node?.focus({ preventScroll: true });
    node?.select();
  }, [focusText]);

  const lock = !!el.locked;
  return (
    <div className="cv-inspector">
      <div className="cv-inspector-head">
        <b>{el.type === 'shape' ? 'Shape' : el.type === 'draw' ? 'Drawing' : el.type === 'svg' ? `SVG${el.name ? ` · ${el.name}` : ''}` : el.type[0].toUpperCase() + el.type.slice(1)}</b>
        <span className="cv-actions">
          <IconBtn label="Duplicate" onClick={actions.onDuplicate}>
            <Copy size={16} />
          </IconBtn>
          <IconBtn label={lock ? 'Unlock' : 'Lock'} active={lock} onClick={actions.onToggleLock}>
            <Morph when={lock} on={Lock} off={LockOpen} size={16} />
          </IconBtn>
          <IconBtn label="Delete" danger onClick={actions.onDelete}>
            <Trash2 size={16} />
          </IconBtn>
          <IconBtn label="Done" onClick={actions.onDone}>
            <X size={16} />
          </IconBtn>
        </span>
      </div>
      {lock ? <p className="cv-note pad">Locked: unlock it to move or change it.</p> : null}
      <fieldset disabled={lock} className="cv-fieldset">
        {el.type === 'text' ? (
          <>
            <Section title="Text">
              <DraftText key={el.id} boxRef={textBox} value={el.text} onCommit={(text) => patch({ text }, 'text')} />
              <Field label="Font">
                <div className="cv-fonts">
                  {FONTS.map((font) => (
                    <button key={font.key} type="button" className={`cv-font${el.font === font.key ? ' on' : ''}`} style={{ fontFamily: font.css }} onClick={() => patch({ font: font.key })} aria-label={`${font.label} font`}>
                      <span>Aa अ</span>
                      <small>{font.label}</small>
                    </button>
                  ))}
                </div>
              </Field>
              <div className="cv-toggles">
                <button type="button" className={el.bold ? 'on' : ''} aria-pressed={el.bold} onClick={() => patch({ bold: !el.bold })}>
                  <b>B</b> Bold
                </button>
                <button type="button" className={el.italic ? 'on' : ''} aria-pressed={el.italic} onClick={() => patch({ italic: !el.italic })}>
                  <i>I</i> Italic
                </button>
                <button type="button" className={el.shadow ? 'on' : ''} aria-pressed={el.shadow} onClick={() => patch({ shadow: !el.shadow })}>
                  Shadow
                </button>
              </div>
              <Seg
                value={el.align}
                label="Alignment"
                options={[
                  { key: 'left', label: 'Left' },
                  { key: 'center', label: 'Centre' },
                  { key: 'right', label: 'Right' },
                ]}
                onChange={(align) => patch({ align })}
              />
              <Slider label="Size" value={el.size} min={5} max={160} step={1} onChange={(size) => patch({ size }, 'size')} format={(v) => `${Math.round(v)} pt`} />
              <Slider label="Line gap" value={el.lineHeight} min={0.8} max={2.4} step={0.05} onChange={(lineHeight) => patch({ lineHeight }, 'lh')} format={(v) => v.toFixed(2)} />
              <Slider label="Letters" value={el.letterSpacing} min={-0.05} max={0.5} step={0.01} onChange={(letterSpacing) => patch({ letterSpacing }, 'ls')} format={(v) => v.toFixed(2)} />
              <Field label="Colour">
                <Swatches value={el.color} onPick={(color) => patch({ color })} />
              </Field>
            </Section>
          </>
        ) : null}

        {el.type === 'shape' ? (
          <Section title="Look">
            {el.kind !== 'line' ? (
              <Field label="Fill">
                <Swatches value={el.fill} onPick={(fill) => patch({ fill })} none />
              </Field>
            ) : null}
            <Field label={el.kind === 'line' ? 'Line' : 'Outline'}>
              <Swatches value={el.stroke} onPick={(stroke) => patch({ stroke })} none={el.kind !== 'line'} />
            </Field>
            <Slider label="Thickness" value={el.strokeW} min={0.2} max={8} step={0.1} onChange={(strokeW) => patch({ strokeW }, 'sw')} format={(v) => `${v.toFixed(1)} mm`} />
            {el.kind === 'round' ? <Slider label="Corners" value={el.radius} min={0} max={30} step={0.5} onChange={(radius) => patch({ radius }, 'r')} format={(v) => `${v} mm`} /> : null}
            <div className="cv-toggles">
              <button type="button" className={el.dash ? 'on' : ''} aria-pressed={el.dash} onClick={() => patch({ dash: !el.dash })}>
                Dashed
              </button>
            </div>
          </Section>
        ) : null}

        {el.type === 'image' ? (
          <Section title="Photo">
            <Seg<ImageMode>
              value={el.mode}
              label="Photo mode"
              options={[
                { key: 'color', label: 'Colour' },
                { key: 'gray', label: 'Grey' },
                { key: 'bw', label: 'Black & white' },
              ]}
              onChange={(mode) => patch({ mode })}
            />
            {el.mode === 'bw' ? <Slider label="Cut-off" value={el.threshold} min={0.1} max={0.9} step={0.01} onChange={(threshold) => patch({ threshold }, 'th')} format={(v) => `${Math.round(v * 100)}%`} /> : null}
            <Slider label="Brightness" value={el.brightness} min={-0.5} max={0.5} step={0.01} onChange={(brightness) => patch({ brightness }, 'br')} format={(v) => `${Math.round(v * 100)}`} />
            <Slider label="Contrast" value={el.contrast} min={0.5} max={2.2} step={0.02} onChange={(contrast) => patch({ contrast }, 'ct')} format={(v) => v.toFixed(2)} />
            <div className="cv-toggles">
              <button type="button" onClick={() => patch({ fit: el.fit === 'cover' ? 'contain' : 'cover' })}>
                {el.fit === 'cover' ? 'Fill the box' : 'Fit inside the box'}
              </button>
              <button type="button" onClick={actions.onReplaceImage}>
                <Replace size={15} /> Replace
              </button>
            </div>
          </Section>
        ) : null}

        {el.type === 'code' ? (
          <Section title="Code">
            <Seg
              value={el.kind}
              label="Code type"
              options={[
                { key: 'qr', label: 'QR code' },
                { key: 'barcode', label: 'Barcode' },
              ]}
              onChange={(kind) => patch(switchKind(el, kind))}
            />
            {el.kind === 'barcode' ? (
              <Field label="Barcode type">
                <Seg<Symbology>
                  value={symbologyOf(el)}
                  label="Barcode type"
                  options={SYMBOLOGIES.map((option) => ({ key: option.key, label: option.label, title: option.hint }))}
                  onChange={(symbology) => patch({ symbology, value: sampleValue(symbology) })}
                />
              </Field>
            ) : (
              <Field label="Error correction">
                <Seg<QrLevel>
                  value={el.ec ?? 'M'}
                  label="Error correction"
                  options={QR_LEVELS.map((level) => ({ key: level.key, label: level.label, title: level.hint }))}
                  onChange={(ec) => patch({ ec })}
                />
              </Field>
            )}
            <Field label="Says">
              <input
                ref={valueBox}
                className="input"
                value={el.value}
                inputMode={el.kind === 'barcode' && (symbologyOf(el) === 'ean13' || symbologyOf(el) === 'upca') ? 'numeric' : 'text'}
                aria-invalid={!!codeIssue(el)}
                onChange={(event) => patch({ value: event.target.value }, 'value')}
                aria-label="What the code says"
              />
            </Field>
            {codeIssue(el) ? (
              <p className="cv-note" role="alert" style={{ color: 'var(--danger, #c93d26)' }}>
                {codeIssue(el)}
              </p>
            ) : (
              <p className="cv-note">{el.kind === 'qr' ? 'A link, phone number, UPI id or any text.' : SYMBOLOGIES.find((option) => option.key === symbologyOf(el))?.hint}</p>
            )}
            {el.kind === 'qr' ? <WizardToggle key={el.id} value={el.value} onValue={(value) => patch({ value })} /> : null}
            <Field label="Colour">
              <Swatches value={el.color} onPick={(color) => patch({ color })} colors={PALETTE.slice(0, 8)} />
            </Field>
            <Field label="Margin around it">
              <Seg<string>
                value={String(el.quiet ?? 1)}
                label="Margin"
                options={QUIET_OPTIONS.map((option) => ({ key: String(option.key), label: option.label }))}
                onChange={(key) => patch({ quiet: Number(key) as 0 | 1 | 2 })}
              />
            </Field>
            {el.kind === 'barcode' ? (
              <div className="cv-toggles">
                <button type="button" className={el.showText !== false ? 'on' : ''} aria-pressed={el.showText !== false} onClick={() => patch({ showText: el.showText === false })}>
                  Numbers under the bars
                </button>
              </div>
            ) : null}
          </Section>
        ) : null}

        {el.type === 'svg' ? <SvgSections el={el} patch={patch} onTile={actions.onTile} /> : null}

        {el.type === 'draw' ? (
          <Section title="Pen">
            <Field label="Colour">
              <Swatches value={el.color} onPick={(color) => patch({ color })} colors={PALETTE.slice(0, 12)} />
            </Field>
            <Slider label="Width" value={el.width} min={0.3} max={6} step={0.1} onChange={(width) => patch({ width }, 'dw')} format={(v) => `${v.toFixed(1)} mm`} />
          </Section>
        ) : null}

        <Section title="Arrange">
          <Slider label="Opacity" value={el.opacity} min={0.1} max={1} step={0.05} onChange={(opacity) => patch({ opacity }, 'op')} format={(v) => `${Math.round(v * 100)}%`} />
          <div className="cv-btn-row" aria-label="Layer order">
            <IconBtn label="Bring to front" onClick={() => actions.onOrder('front')}>
              <ArrowUpToLine size={16} />
            </IconBtn>
            <IconBtn label="Forward" onClick={() => actions.onOrder('forward')}>
              <ChevronUp size={16} />
            </IconBtn>
            <IconBtn label="Backward" onClick={() => actions.onOrder('backward')}>
              <ChevronDown size={16} />
            </IconBtn>
            <IconBtn label="Send to back" onClick={() => actions.onOrder('back')}>
              <ArrowDownToLine size={16} />
            </IconBtn>
            <span className="cv-gap" />
            <IconBtn label="Align left" onClick={() => actions.onAlign('left')}>
              <AlignStartVertical size={16} />
            </IconBtn>
            <IconBtn label="Centre on page" onClick={() => actions.onAlign('center')}>
              <AlignCenterVertical size={16} />
            </IconBtn>
            <IconBtn label="Align right" onClick={() => actions.onAlign('right')}>
              <AlignEndVertical size={16} />
            </IconBtn>
            <IconBtn label="Align top" onClick={() => actions.onAlign('top')}>
              <AlignStartHorizontal size={16} />
            </IconBtn>
            <IconBtn label="Middle of page" onClick={() => actions.onAlign('middle')}>
              <AlignCenterHorizontal size={16} />
            </IconBtn>
            <IconBtn label="Align bottom" onClick={() => actions.onAlign('bottom')}>
              <AlignEndHorizontal size={16} />
            </IconBtn>
          </div>
          <div className="cv-nums">
            <NumberBox label="X" value={el.x} unit="mm" onChange={(x) => patch({ x }, 'x')} />
            <NumberBox label="Y" value={el.y} unit="mm" onChange={(y) => patch({ y }, 'y')} />
            {el.type !== 'svg' ? <NumberBox label="W" value={el.w} unit="mm" min={1} onChange={(w) => patch({ w: Math.max(1, w) }, 'w')} /> : null}
            {el.type !== 'text' && el.type !== 'svg' ? <NumberBox label="H" value={el.h} unit="mm" min={1} onChange={(h) => patch({ h: Math.max(1, h) }, 'h')} /> : null}
            <NumberBox label="Turn" value={el.rot} unit="°" step={1} onChange={(rot) => patch({ rot: ((rot % 360) + 360) % 360 }, 'rot')} />
          </div>
        </Section>
      </fieldset>
    </div>
  );
}

function WizardToggle({ value, onValue }: { value: string; onValue: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(true)}>
        QR wizard: UPI, WhatsApp, contact, Wi-Fi…
      </button>
    );
  }
  return (
    <QrWizard
      initial={value}
      submitLabel="Update the code"
      onDone={(next) => {
        onValue(next);
        setOpen(false);
      }}
    />
  );
}
