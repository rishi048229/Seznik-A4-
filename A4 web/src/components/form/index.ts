/**
 * The website's shared form kit, the twin of the phone's src/components/form. Field kinds and
 * their checks come from src/lib/forms/fields.ts so both behave the same.
 *
 *   FormSections + FormJumpBar   (EditorPage adds both) jump between parts of a long form
 *   FormSection                  a titled card; `optional` folds it behind an "Add …" button
 *   Field / FieldRow             label above, kind-aware input, check on leaving the field
 *   RepeatRows                   items/jobs/earnings with move, duplicate, remove
 *   ClearFormButton              "Clear form" with a confirm
 */
export { ClearFormButton, Field, FieldRow, FormJumpBar, FormSection, FormSections, RepeatRows, moveItem, type FieldProps } from './Form';
export { NumberField, NumberInput } from './number';
