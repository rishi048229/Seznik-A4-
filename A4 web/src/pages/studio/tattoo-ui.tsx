import { STENCIL_PAPER_PRESETS, type StencilPaperPresetId } from '@/lib/tattoos/paper-presets';
import './tattoo.css';

/** The three heat presets for thermal stencil paper (shared with the design page and the paper page). */
export function PresetPicker({ value, onChange }: { value: StencilPaperPresetId; onChange: (id: StencilPaperPresetId) => void }) {
  return (
    <div className="ink-presets" role="group" aria-label="Darkness for stencil paper">
      {STENCIL_PAPER_PRESETS.map((item) => (
        <button key={item.id} type="button" className="ink-preset" aria-pressed={value === item.id} onClick={() => onChange(item.id)}>
          <b>{item.label}</b>
          <small>{item.hint}</small>
          <span className="heat" aria-label={`Heat ${item.density} of 15`}>
            {Array.from({ length: 5 }, (_, index) => (
              <i key={index} className={index < Math.round(item.density / 3) ? 'on' : ''} />
            ))}
          </span>
        </button>
      ))}
    </div>
  );
}
