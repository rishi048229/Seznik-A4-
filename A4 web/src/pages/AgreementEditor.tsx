import { Sparkles } from '~/components/icons/glyph';
import { useParams } from 'react-router';

import { confirm } from '~/lib/dialog';

import {
  AGREEMENT_STYLES,
  agreementHtml,
  findAgreementDoc,
  sampleValues,
  type AgreementStyle,
  type DocField,
  type Values,
} from '@/lib/printables/agreements';
import { ClearFormButton } from '~/components/form';
import { DesignPicker } from '~/components/DesignPicker';
import { EditorPage, Group, Segmented, TextField, Toggle, useStoredState } from '~/components/ui';
import { filledCount } from '@/lib/forms/fields';
import { NotFound } from '~/pages/NotFound';

export function AgreementEditor() {
  const { doc: id } = useParams();
  const doc = findAgreementDoc(id);
  if (!doc) return <NotFound />;
  return <Editor key={doc.id} id={doc.id} />;
}

function Editor({ id }: { id: string }) {
  const doc = findAgreementDoc(id)!;
  const [values, setValues] = useStoredState<Values>(`agreement.${id}`, {});
  const [style, setStyle] = useStoredState<AgreementStyle>('agreement.style', 'classic');
  const [stampSpace, setStampSpace] = useStoredState<boolean>(`agreement.${id}.stamp`, false);

  const html = agreementHtml(doc, values, { style, stampSpace });
  const sections = [...new Set(doc.fields.map((field) => field.section))];
  const set = (key: string) => (value: string) => setValues((previous) => ({ ...previous, [key]: value }));

  /** Fills every field with the worked example, to edit in place (asks first if something is typed). */
  async function fillExample() {
    const typed = Object.values(values).some((v) => v.trim());
    if (typed && !(await confirm({ title: 'Replace what you typed?', message: 'Every field gets the example text. You can change any of it after.', confirmLabel: 'Fill example' }))) return;
    setValues(sampleValues(doc));
  }

  return (
    <EditorPage title={doc.title} caption={doc.hint} back="/agreements" html={html} fileName={doc.title} kind="agreement" official="legal">
      {doc.sample ? (
        <button type="button" className="btn btn-ghost" onClick={() => void fillExample()}>
          <Sparkles size={16} /> Fill with an example
        </button>
      ) : null}
      {sections.map((section) => {
        const fields = doc.fields.filter((field) => field.section === section);
        const count = filledCount(fields.map((field) => values[field.key]));
        const requiredDone = fields.filter((field) => field.required).every((field) => (values[field.key] ?? '').trim() !== '');
        return (
          <Group key={section} title={section} badge={`${count.filled} of ${count.total}`} done={requiredDone && count.filled > 0}>
            {fields.map((field) => (
              <FieldInput key={field.key} field={field} value={values[field.key] ?? ''} onChange={set(field.key)} />
            ))}
          </Group>
        );
      })}
      <Group title="Style" hint="Black and white, ready for A4." done>
        <DesignPicker kind={doc.letter ? 'agreement-letter' : 'agreement'} context={doc.id} value={style} onChange={setStyle} options={AGREEMENT_STYLES} />
        {doc.stamp ? <Toggle label="Leave space at the top for stamp paper" checked={stampSpace} onChange={setStampSpace} /> : null}
      </Group>
      <p className="caption">Anything left empty prints as a line to fill in by hand.</p>
      <ClearFormButton what="form" detail="Every field of this document will be emptied." onClear={() => setValues({})} />
    </EditorPage>
  );
}

function FieldInput({ field, value, onChange }: { field: DocField; value: string; onChange: (value: string) => void }) {
  if (field.type === 'choice' && field.options) {
    const label = field.required ? `${field.label} *` : field.label;
    return (
      <div>
        <Segmented label={label} value={value} options={field.options} onChange={(next) => onChange(next === value ? '' : next)} />
        {field.hint ? <p className="caption" style={{ marginTop: 6 }}>{field.hint}</p> : null}
      </div>
    );
  }
  const type = field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : field.type === 'phone' ? 'tel' : 'text';
  const isName = field.type === 'text' && field.key.toLowerCase().includes('name');
  return (
    <TextField
      label={field.label}
      required={field.required}
      kind={isName ? 'name' : undefined}
      value={value}
      onChange={onChange}
      placeholder={field.placeholder}
      hint={field.type === 'choice' ? undefined : field.hint}
      type={type}
      multiline={field.type === 'multiline'}
      rows={3}
    />
  );
}
