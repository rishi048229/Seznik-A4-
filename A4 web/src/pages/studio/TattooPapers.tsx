import { CalendarClock, ClipboardSignature, Droplets, IndianRupee, Plus, Store, Trash2 } from '~/components/icons/glyph';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';

import { signatureSvg } from '@/lib/signature-svg';
import { newSession, type TattooSession } from '@/lib/tattoos/studio';
import {
  aftercareHtml,
  appointmentCardsHtml,
  consentFormHtml,
  DEFAULT_TERMS,
  estimateHtml,
  HEALTH_QUESTIONS,
  type AftercareLanguage,
  type EstimateLine,
} from '@/lib/tattoos/studio-docs';
import { NumberInput } from '~/components/form';
import { SignaturePad } from '~/components/SignaturePad';
import { EditorPage, Group, Segmented, TextField, Toggle } from '~/components/ui';
import { useStudio } from '~/lib/tattooStudio';
import './tattoo.css';

type Doc = 'consent' | 'aftercare' | 'appointment' | 'estimate';

const DOCS: { value: Doc; label: string }[] = [
  { value: 'consent', label: 'Consent form' },
  { value: 'aftercare', label: 'Aftercare' },
  { value: 'appointment', label: 'Appointment' },
  { value: 'estimate', label: 'Estimate' },
];

const TITLES: Record<Doc, string> = {
  consent: 'Consent & release form',
  aftercare: 'Aftercare card',
  appointment: 'Appointment cards',
  estimate: 'Price estimate',
};

/**
 * The studio's client papers on one page: consent & release (fill it here and sign, or print it blank),
 * aftercare card (English / Hindi), appointment cards and a price estimate. A session from Clients fills them in.
 */
export function TattooPapers() {
  const [params, setParams] = useSearchParams();
  const data = useStudio();
  const doc: Doc = (DOCS.some((item) => item.value === params.get('doc')) ? params.get('doc') : 'consent') as Doc;
  const sessionId = params.get('session') ?? '';
  const session: TattooSession = useMemo(() => data.items.find((item) => item.id === sessionId) ?? newSession({ date: '' }), [data.items, sessionId]);

  // Consent
  const [blank, setBlank] = useState(false);
  const [age, setAge] = useState('');
  const [idProof, setIdProof] = useState('');
  const [emergency, setEmergency] = useState('');
  const [medication, setMedication] = useState('');
  const [health, setHealth] = useState<(boolean | undefined)[]>(() => HEALTH_QUESTIONS.map(() => undefined));
  const [photo, setPhoto] = useState<boolean | null>(null);
  const [strokes, setStrokes] = useState<string[]>([]);
  // Aftercare
  const [language, setLanguage] = useState<AftercareLanguage>('both');
  // Appointment
  const [cards, setCards] = useState(10);
  // Estimate
  const [lines, setLines] = useState<EstimateLine[] | null>(null);
  const [validDays, setValidDays] = useState(30);
  const [terms, setTerms] = useState(DEFAULT_TERMS);

  const estimateLines = useMemo<EstimateLine[]>(
    () =>
      lines ?? [
        { label: 'Design and stencil', amount: 0 },
        { label: `Tattoo${session.placement ? ` · ${session.placement}` : ''}${data.studio.hourlyRate ? ` (hours × ${data.studio.hourlyRate})` : ''}`, amount: session.price || 0 },
        { label: 'Aftercare kit', amount: 0 },
      ],
    [lines, session.placement, session.price, data.studio.hourlyRate],
  );

  const html = useMemo(() => {
    if (doc === 'aftercare') return aftercareHtml(data.studio, language);
    if (doc === 'appointment') return appointmentCardsHtml(data.studio, session, cards);
    if (doc === 'estimate') return estimateHtml(data.studio, session, estimateLines, { validDays, terms });
    return consentFormHtml(
      blank
        ? { studio: data.studio }
        : {
            studio: data.studio,
            session,
            age,
            idProof,
            emergency,
            medication,
            health: health.map((value) => value as boolean),
            photoConsent: photo,
            clientSignature: strokes.length ? signatureSvg(strokes, 55) : undefined,
          }
    );
  }, [doc, data.studio, language, session, cards, estimateLines, validDays, terms, blank, age, idProof, emergency, medication, health, photo, strokes]);

  function setDoc(next: Doc) {
    const copy = new URLSearchParams(params);
    copy.set('doc', next);
    setParams(copy, { replace: true });
  }

  function setSession(id: string) {
    const copy = new URLSearchParams(params);
    if (id) copy.set('session', id);
    else copy.delete('session');
    setParams(copy, { replace: true });
  }

  return (
    <EditorPage
      eyebrow="Tattoo studio"
      title={TITLES[doc]}
      caption="Black on white with lines, no greys: prints clean on thermal paper."
      back="/tattoos"
      html={html}
      fileName={`${TITLES[doc]}${session.client ? ` ${session.client}` : ''}`}
      kind="tattoo-paper"
      official={doc === 'consent' ? 'record' : undefined}>
      <Group title="Paper" icon={doc === 'consent' ? <ClipboardSignature size={18} /> : doc === 'aftercare' ? <Droplets size={18} /> : doc === 'appointment' ? <CalendarClock size={18} /> : <IndianRupee size={18} />}>
        <Segmented<Doc> value={doc} onChange={setDoc} options={DOCS} />
        {doc !== 'aftercare' ? (
          <label className="field">
            <span>Client session</span>
            <select className="input" value={sessionId} onChange={(event) => setSession(event.target.value)}>
              <option value="">Blank (fill by hand)</option>
              {data.items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.client || 'Unnamed'} · {item.designName || 'no design'} · {item.date}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        {!data.studio.name ? (
          <p className="honest-note">
            <Store size={16} />
            <span>
              Add your studio name, artist and phone once in <Link to="/tattoo/clients">Clients &amp; sessions</Link>: they print at the top of every paper.
            </span>
          </p>
        ) : null}
      </Group>

      {doc === 'consent' ? (
        <>
          <Group title="Fill on screen">
            <Toggle label="Print it blank, to fill by hand" checked={blank} onChange={setBlank} />
          </Group>
          {!blank ? (
            <>
              <Group title="Client">
                <div className="ink-grid2">
                  <TextField label="Age" type="number" value={age} onChange={setAge} />
                  <TextField label="ID proof (type, last 4 digits)" value={idProof} onChange={setIdProof} placeholder="Aadhaar ••••1234" />
                </div>
                <TextField label="Emergency contact" value={emergency} onChange={setEmergency} placeholder="Name and phone" />
              </Group>
              <Group title="Health" hint="Ask each question. Leave it empty to tick on paper.">
                <div className="ink-health">
                  {HEALTH_QUESTIONS.map((question, index) => (
                    <div key={question} className="ink-health-row">
                      <span>{question}</span>
                      <span className="ink-yn" role="group" aria-label={question}>
                        {[true, false].map((value) => (
                          <button
                            key={String(value)}
                            type="button"
                            aria-pressed={health[index] === value}
                            onClick={() => setHealth((current) => current.map((answer, i) => (i === index ? (answer === value ? undefined : value) : answer)))}>
                            {value ? 'Yes' : 'No'}
                          </button>
                        ))}
                      </span>
                    </div>
                  ))}
                </div>
                <TextField label="Medication / details" value={medication} onChange={setMedication} />
                <Segmented<'yes' | 'no' | 'ask'>
                  label="Photos on social media"
                  value={photo === null ? 'ask' : photo ? 'yes' : 'no'}
                  onChange={(value) => setPhoto(value === 'ask' ? null : value === 'yes')}
                  options={[
                    { value: 'ask', label: 'Tick on paper' },
                    { value: 'yes', label: 'Yes' },
                    { value: 'no', label: 'No' },
                  ]}
                />
              </Group>
              <Group title="Client signature" hint="Sign here, or leave it empty and sign the paper.">
                <SignaturePad strokes={strokes} onChange={setStrokes} />
              </Group>
            </>
          ) : null}
        </>
      ) : null}

      {doc === 'aftercare' ? (
        <Group title="Language" hint="Two A5 cards per sheet: cut across the middle.">
          <Segmented<AftercareLanguage>
            value={language}
            onChange={setLanguage}
            options={[
              { value: 'both', label: 'English + हिन्दी' },
              { value: 'en', label: 'English' },
              { value: 'hi', label: 'हिन्दी' },
            ]}
          />
        </Group>
      ) : null}

      {doc === 'appointment' ? (
        <Group title="Cards" hint="Business-card size, cut along the dashed lines.">
          <Segmented value={cards} onChange={setCards} options={[2, 4, 6, 8, 10].map((value) => ({ value, label: String(value) }))} />
        </Group>
      ) : null}

      {doc === 'estimate' ? (
        <Group title="Items">
          <div className="ink-lines">
            {estimateLines.map((line, index) => (
              <div key={index} className="ink-line">
                <input
                  aria-label={`Item ${index + 1}`}
                  value={line.label}
                  onChange={(event) => setLines(estimateLines.map((item, i) => (i === index ? { ...item, label: event.target.value } : item)))}
                />
                <NumberInput
                  aria-label={`Amount ${index + 1}`}
                  min={0}
                  empty={0}
                  format={(amount) => (amount ? String(amount) : '')}
                  value={line.amount}
                  placeholder="₹"
                  onChange={(amount) => setLines(estimateLines.map((item, i) => (i === index ? { ...item, amount } : item)))}
                />
                <button type="button" className="btn btn-ghost btn-sm" aria-label="Remove item" onClick={() => setLines(estimateLines.filter((_, i) => i !== index))}>
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setLines([...estimateLines, { label: '', amount: 0 }])}>
              <Plus size={16} /> Add item
            </button>
          </div>
          <TextField label="Valid for (days)" type="number" value={String(validDays)} onChange={(value) => setValidDays(Math.max(1, Number(value) || 30))} />
          <TextField label="Terms (one per line)" multiline rows={4} value={terms} onChange={setTerms} />
        </Group>
      ) : null}
    </EditorPage>
  );
}
