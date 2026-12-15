import { useParams } from 'react-router';

import {
  AGREEMENT_STYLES,
  agreementHtml,
  findAgreementDoc,
  type AgreementStyle,
  type DocField,
  type Values,
} from '@/lib/printables/agreements';
import { ChoiceGrid, EditorPage, Group, Segmented, TextField, Toggle, useStoredState } from '~/components/ui';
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

  return (
    <EditorPage title={doc.title} caption={doc.hint} back="/agreements" html={html} fileName={doc.title} kind="agreement">
      <Group title="Style">
        <ChoiceGrid value={style} onChange={setStyle} options={AGREEMENT_STYLES.map(({ value, label, hint }) => ({ value, label, hint }))} />
        {doc.stamp ? <Toggle label="Leave space at the top for stamp paper" checked={stampSpace} onChange={setStampSpace} /> : null}
      </Group>
      {sections.map((section) => (
        <Group key={section} title={section}>
          {doc.fields
            .filter((field) => field.section === section)
            .map((field) => (
              <FieldInput key={field.key} field={field} value={values[field.key] ?? ''} onChange={set(field.key)} />
            ))}
        </Group>
      ))}
      <p className="caption">Anything left empty prints as a line to fill in by hand.</p>
    </EditorPage>
  );
}

function FieldInput({ field, value, onChange }: { field: DocField; value: string; onChange: (value: string) => void }) {
  const label = field.required ? `${field.label} *` : field.label;
  if (field.type === 'choice' && field.options) {
    return (
      <div>
        <Segmented label={label} value={value} options={field.options} onChange={(next) => onChange(next === value ? '' : next)} />
        {field.hint ? <p className="caption" style={{ marginTop: 6 }}>{field.hint}</p> : null}
      </div>
    );
  }
  const type = field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : field.type === 'phone' ? 'tel' : 'text';
  return (
    <TextField
      label={label}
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
