import { Alert } from '@/lib/dialog';
import { getPaperSetup, savePaperSetup } from '@/lib/printer/paper-store';

/**
 * The page is out, but the printer searched for a black mark (or the end of a sheet) and found none: most often a plain
 * roll is in it while another paper is chosen. `left` pages are not printed yet; `more` prints them.
 */
export function askPaperEdge(title: string, left = 0, more?: () => void) {
  const mark = getPaperSetup().kind === 'mark';
  const goOn = left > 0 && more ? more : null;
  Alert.alert(
    title,
    `The printer looked for ${mark ? 'a black mark' : 'the end of a sheet'} and found none. If a plain roll is in the printer, choose Plain roll.`,
    [
      goOn ? { text: 'Stop here', style: 'cancel' } : { text: mark ? 'It has black marks' : 'I use sheets', style: 'cancel' },
      ...(goOn ? [{ text: mark ? 'It has marks, go on' : 'I use sheets, go on', onPress: goOn }] : []),
      {
        text: goOn ? `Plain roll, print the other ${left}` : 'Plain roll',
        onPress: () => void savePaperSetup({ kind: 'roll' }).then(() => goOn?.()),
      },
    ]
  );
}
