/**
 * The shared form kit. Every fill-in screen (bills, office forms, biodata, resume, agreements, cards,
 * shop kit, labels, kids and study sheets) is built from these so they look and behave the same:
 *
 *   FormSections + FormJumpBar   jump between parts of a long form
 *   FormSection                  a titled card; `optional` folds it behind an "Add …" button
 *   FormField / FieldRow         label above, kind-aware keyboard, check on leaving the field
 *   RepeatRows                   items/earnings/people with move, duplicate, remove
 *   FormActionBar                the pinned bottom bar: summary, Save, Preview & print, + a slot
 *   ClearFormButton              "Clear form" with a confirm
 *
 * Field kinds and their checks live in src/lib/forms/fields.ts and are shared with the website.
 */
export { FieldRow, FormField, type FormFieldProps } from './form-field';
export { NumberField, NumberInput } from './number-field';
export { FormJumpBar, FormSection, FormSections, type JumpItem } from './form-section';
export { ClearFormButton, FormActionBar } from './form-actions';
export { RepeatRows, moveItem } from './repeat-rows';
