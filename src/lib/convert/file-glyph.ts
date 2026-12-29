/** The icon for a file, with its kind written on it. Names of glyphs in components/icons/glyphs.ts. */
export type FileGlyph = 'filePdf' | 'fileWord' | 'fileExcel' | 'filePpt' | 'fileJpg' | 'fileTxt' | 'fileCsv' | 'fileHtml' | 'fileZip' | 'doc';

const KINDS: [RegExp, RegExp, FileGlyph][] = [
  [/\.pdf$/, /pdf/, 'filePdf'],
  [/\.(docx?|dotx?|odt|rtf)$/, /word|opendocument\.text|rtf/, 'fileWord'],
  [/\.csv$/, /csv/, 'fileCsv'],
  [/\.(xlsx?|ods)$/, /sheet|excel/, 'fileExcel'],
  [/\.(pptx?|odp)$/, /presentation|powerpoint/, 'filePpt'],
  [/\.(html?|xml)$/, /html/, 'fileHtml'],
  [/\.(jpe?g|png|webp|gif|heic|heif|bmp|svg)$/, /^image\//, 'fileJpg'],
  [/\.(zip|rar|7z)$/, /zip|rar|7z/, 'fileZip'],
  [/\.(txt|md|markdown|text)$/, /^text\//, 'fileTxt'],
];

/** By the name first: phones often give a file the wrong type. */
export function fileGlyph(name = '', mimeType = ''): FileGlyph {
  const title = name.trim().toLowerCase();
  const mime = mimeType.toLowerCase();
  return (KINDS.find(([ending]) => ending.test(title)) ?? KINDS.find(([, type]) => type.test(mime)))?.[2] ?? 'doc';
}
