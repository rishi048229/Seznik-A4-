/**
 * Tests for the dialog engine (src/lib/dialog-core.ts). Run:
 *   npx tsx scripts/dialog/check.ts
 * A fake timer drives every delay, so the queue, gaps, toasts and loading are checked exactly.
 */
import { homeCard, noteVisit, readVisits, type Visits } from '../../src/lib/home-board';
import { waitPage } from '../../src/lib/wait-tips';
import { busyScene, posterFor } from '../../src/lib/dialog-art';
import { buildButtons, createDialogs, friendlyError, inferTone } from '../../src/lib/dialog-core';
import type { DialogRequest } from '../../src/lib/dialog-types';

let failed = 0;
let passed = 0;
function ok(cond: boolean, msg: string) {
  if (cond) passed += 1;
  else {
    failed += 1;
    console.log('FAIL', msg);
  }
}

// A manual clock.
function makeClock() {
  let now = 0;
  let seq = 0;
  const jobs = new Map<number, { at: number; fn: () => void }>();
  return {
    schedule(fn: () => void, ms: number) {
      seq += 1;
      jobs.set(seq, { at: now + ms, fn });
      return seq;
    },
    cancel(handle: unknown) {
      jobs.delete(handle as number);
    },
    advance(ms: number) {
      const end = now + ms;
      for (;;) {
        let next: [number, { at: number; fn: () => void }] | null = null;
        for (const entry of jobs) if (entry[1].at <= end && (!next || entry[1].at < next[1].at)) next = entry;
        if (!next) break;
        jobs.delete(next[0]);
        now = Math.max(now, next[1].at);
        next[1].fn();
      }
      now = end;
    },
  };
}

function setup() {
  const clock = makeClock();
  const d = createDialogs({ schedule: clock.schedule, cancel: clock.cancel, gapMs: 100 });
  const shown: (DialogRequest | null)[] = [];
  d.subscribe(() => shown.push(d.getSnapshot().dialog));
  return { d, clock, shown };
}

// ---- button layout and emphasis ---------------------------------------------------------------
{
  const one = buildButtons();
  ok(one.layout === 'row' && one.buttons.length === 1 && one.buttons[0].text === 'OK' && one.buttons[0].emphasis === 'primary', 'no buttons -> a single OK');

  const confirmRow = buildButtons([{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive' }]);
  ok(confirmRow.layout === 'row', 'cancel + delete is a row');
  ok(confirmRow.buttons[0].text === 'Cancel' && confirmRow.buttons[0].emphasis === 'quiet', 'cancel first and quiet');
  ok(confirmRow.buttons[1].emphasis === 'primary' && confirmRow.buttons[1].style === 'destructive', 'the lone destructive action is the primary');

  const keepDelete = buildButtons([{ text: 'Cancel', style: 'cancel' }, { text: 'Keep cloud copy' }, { text: 'Also delete cloud data', style: 'destructive' }]);
  ok(keepDelete.layout === 'stack', 'three buttons stack');
  ok(keepDelete.buttons[0].text === 'Keep cloud copy' && keepDelete.buttons[0].emphasis === 'primary', 'the safe action is primary and on top');
  ok(keepDelete.buttons[1].emphasis === 'secondary' && keepDelete.buttons[1].style === 'destructive', 'the destructive one is secondary');
  ok(keepDelete.buttons[2].text === 'Cancel' && keepDelete.buttons[2].emphasis === 'quiet', 'cancel last');

  const paper = buildButtons([{ text: 'A4' }, { text: 'Letter' }, { text: '216x216' }, { text: 'Cancel', style: 'cancel' }]);
  ok(paper.layout === 'list' && paper.buttons.every((b) => b.emphasis !== 'primary'), '3+ actions become a list');
  ok(paper.buttons[3].text === 'Cancel', 'list keeps cancel last');

  const longRow = buildButtons([{ text: 'Fill them in', style: 'cancel' }, { text: 'Print with blanks' }]);
  ok(longRow.layout === 'stack' && longRow.buttons[0].text === 'Print with blanks', 'long labels stack, primary first');

  const pref = buildButtons([{ text: 'A' }, { text: 'B', isPreferred: true }]);
  ok(pref.buttons.find((b) => b.text === 'B')?.emphasis === 'primary', 'isPreferred wins');

  const closeOnly = buildButtons([{ text: 'Close', style: 'cancel' }]);
  ok(closeOnly.buttons[0].emphasis === 'secondary', 'a lone cancel-style button is shown as a normal button');
  ok(confirmRow.buttons[1].index === 1 && keepDelete.buttons[0].index === 1, 'indexes point back at the caller buttons');
}

// ---- tone and friendly errors -----------------------------------------------------------------
{
  ok(inferTone('Delete bill?', [{ style: 'cancel' }, { style: 'destructive' }]) === 'danger', 'destructive -> danger');
  ok(inferTone('Could not save', [{ style: 'default' }]) === 'danger', 'failure title -> danger');
  ok(inferTone('Saved', [{ style: 'default' }]) === 'success', 'saved -> success');
  ok(inferTone('Add an item', [{ style: 'default' }]) === 'warning', 'add -> warning');
  ok(inferTone('Update ready', [{ style: 'cancel' }, { style: 'default' }]) === 'question', 'two buttons -> question');
  ok(inferTone('Quick help', [{ style: 'default' }]) === 'info', 'plain -> info');

  ok(friendlyError(new Error('Disk is full'), 'Try again.').message === 'Disk is full', 'short human messages pass through');
  const tech = friendlyError(new Error('java.io.IOException: open failed: ENOENT'), 'Try again.');
  ok(tech.message === 'Try again.' && tech.details?.includes('ENOENT') === true, 'technical text goes behind details');
  const net = friendlyError(new TypeError('Network request failed'));
  ok(/internet/i.test(net.message) && net.details === 'Network request failed', 'network failures get a plain sentence');
  ok(friendlyError(undefined, 'x').message === 'x', 'unknown errors use the fallback');
  ok(friendlyError('plain string').message === 'plain string', 'strings are accepted');
}

// ---- queue: one at a time, gap, order ----------------------------------------------------------
{
  const { d, clock, shown } = setup();
  const log: string[] = [];
  d.alert('First', 'a', [{ text: 'Go', onPress: () => log.push('first-go') }]);
  d.alert('Second', 'b', [{ text: 'Go', onPress: () => log.push('second-go') }]);
  ok(d.getSnapshot().dialog?.kind === 'alert' && (d.getSnapshot().dialog as { title: string }).title === 'First', 'first shows immediately');
  const first = d.getSnapshot().dialog!;
  d.resolve(first.id, { type: 'button', index: 0 });
  ok(log[0] === 'first-go', 'onPress runs on a button');
  ok(d.getSnapshot().dialog === null, 'nothing shows during the gap');
  clock.advance(99);
  ok(d.getSnapshot().dialog === null, 'still quiet just before the gap ends');
  clock.advance(2);
  ok((d.getSnapshot().dialog as { title: string } | null)?.title === 'Second', 'the next dialog follows after the gap');
  d.resolve(d.getSnapshot().dialog!.id, { type: 'dismiss' });
  ok(log.length === 1, 'dismissing does not press a button');
  ok(shown.length >= 4, 'listeners were told');
  d.resolve(9999, { type: 'dismiss' });
  ok(true, 'a stale id is ignored');
}

// ---- dismiss, onDismiss, nested alerts ---------------------------------------------------------
{
  const { d, clock } = setup();
  let dismissed = 0;
  d.alert('Notice', undefined, [{ text: 'OK' }], { onDismiss: () => (dismissed += 1) });
  d.resolve(d.getSnapshot().dialog!.id, { type: 'dismiss' });
  ok(dismissed === 1, 'onDismiss runs when dismissed');

  clock.advance(200);
  const seen: string[] = [];
  d.alert('Outer', undefined, [{ text: 'Next', onPress: () => d.alert('Inner', 'sure?') }]);
  d.resolve(d.getSnapshot().dialog!.id, { type: 'button', index: 0 });
  seen.push((d.getSnapshot().dialog as { title: string } | null)?.title ?? 'none');
  clock.advance(120);
  seen.push((d.getSnapshot().dialog as { title: string } | null)?.title ?? 'none');
  ok(seen[0] === 'none' && seen[1] === 'Inner', `an alert opened from a button shows after the gap (${seen.join(',')})`);
}

// ---- dedupe of identical plain notices ---------------------------------------------------------
{
  const { d } = setup();
  d.alert('Could not save', 'Disk is full');
  d.alert('Could not save', 'Disk is full');
  d.alert('Could not save', 'Disk is full');
  const id = d.getSnapshot().dialog!.id;
  d.resolve(id, { type: 'dismiss' });
  ok(d.getSnapshot().dialog === null, 'identical plain notices are shown once');
}

// ---- confirm / choose / prompt promises --------------------------------------------------------
async function promises() {
  {
    const { d, clock } = setup();
    const yes = d.confirm({ title: 'Delete?', confirmLabel: 'Delete', tone: 'danger' });
    const req = d.getSnapshot().dialog!;
    ok(req.kind === 'alert' && req.tone === 'danger' && req.buttons.some((b) => b.text === 'Delete' && b.style === 'destructive'), 'confirm builds a danger dialog');
    const confirmBtn = (req as { buttons: { text: string; index: number }[] }).buttons.find((b) => b.text === 'Delete')!;
    d.resolve(req.id, { type: 'button', index: confirmBtn.index });
    ok((await yes) === true, 'confirm resolves true');
    clock.advance(200);
    const no = d.confirm({ title: 'Keep going?' });
    d.resolve(d.getSnapshot().dialog!.id, { type: 'dismiss' });
    ok((await no) === false, 'dismissing a confirm resolves false');
    clock.advance(200);
    const no2 = d.confirm({ title: 'Sure?' });
    const r2 = d.getSnapshot().dialog as { buttons: { style: string; index: number }[]; id: number };
    d.resolve(r2.id, { type: 'button', index: r2.buttons.find((b) => b.style === 'cancel')!.index });
    ok((await no2) === false, 'Cancel resolves false');
  }
  {
    const { d, clock } = setup();
    const pick = d.choose({ title: 'Paper', options: [{ value: 'a4', label: 'A4' }, { value: 'letter', label: 'Letter' }] });
    const req = d.getSnapshot().dialog!;
    ok(req.kind === 'sheet' && req.choices.length === 2 && req.columns === 1, 'choose builds a sheet');
    d.resolve(req.id, { type: 'choice', index: 1 });
    ok((await pick) === 'letter', 'choose resolves the value');
    clock.advance(200);
    const none = d.choose({ options: [{ value: 1, label: 'One' }] });
    d.resolve(d.getSnapshot().dialog!.id, { type: 'dismiss' });
    ok((await none) === null, 'dismissed choose resolves null');
  }
  {
    const { d, clock } = setup();
    const name = d.prompt({ title: 'Name', initialValue: 'Ana', keyboardType: 'default' });
    const req = d.getSnapshot().dialog!;
    ok(req.kind === 'prompt' && req.initialValue === 'Ana' && req.confirmLabel === 'OK', 'prompt defaults');
    d.resolve(req.id, { type: 'text', value: 'Asha' });
    ok((await name) === 'Asha', 'prompt resolves the text');
    clock.advance(200);
    const cancelled = d.prompt({ title: 'Name' });
    d.resolve(d.getSnapshot().dialog!.id, { type: 'dismiss' });
    ok((await cancelled) === null, 'cancelled prompt resolves null');
  }
  {
    // closeAll settles every waiting promise.
    const { d } = setup();
    const a = d.confirm({ title: 'A' });
    const b = d.confirm({ title: 'B' });
    d.closeAll();
    ok((await a) === false && (await b) === false, 'closeAll resolves everything as dismissed');
    ok(d.getSnapshot().dialog === null, 'closeAll empties the screen');
  }
}

// ---- calls before a host exists are kept ------------------------------------------------------
{
  const { d } = setup();
  d.alert('Early', 'made before any host');
  const later: (string | null)[] = [];
  d.subscribe(() => later.push((d.getSnapshot().dialog as { title: string } | null)?.title ?? null));
  ok((d.getSnapshot().dialog as { title: string }).title === 'Early', 'an early dialog is waiting in the snapshot for a late host');
}

// ---- toasts ------------------------------------------------------------------------------------
{
  const { d, clock } = setup();
  d.toast({ message: 'Saved' });
  ok(d.getSnapshot().toast === null, 'toasts wait until a host is attached');
  const detach = d.attachHost();
  ok(d.getSnapshot().toast?.message === 'Saved', 'the waiting toast shows when a host attaches');
  d.toast({ message: 'Second', tone: 'danger' });
  d.toast({ message: 'Second', tone: 'danger' });
  clock.advance(3199);
  ok(d.getSnapshot().toast?.message === 'Saved', 'a toast stays for its duration');
  clock.advance(2);
  ok(d.getSnapshot().toast === null, 'then it goes');
  clock.advance(230);
  ok(d.getSnapshot().toast?.message === 'Second', 'the queued toast follows (and the duplicate was dropped)');
  clock.advance(5001);
  clock.advance(500);
  ok(d.getSnapshot().toast === null, 'error toasts last 5 s and the queue ends');
  const handle = d.toast({ message: 'Undo?', action: { label: 'Undo', onPress: () => undefined } });
  clock.advance(10);
  ok(d.getSnapshot().toast?.message === 'Undo?', 'an action toast shows');
  handle.dismiss();
  ok(d.getSnapshot().toast === null, 'dismiss() hides it at once');
  detach();
}

// ---- loading overlay ---------------------------------------------------------------------------
async function loadingTests() {
  const { d, clock } = setup();
  const quick = d.loading('Working…');
  clock.advance(100);
  quick.close();
  clock.advance(500);
  ok(d.getSnapshot().loading === null, 'a quick job never shows the overlay');

  const slow = d.loading('Preparing…');
  clock.advance(251);
  ok(d.getSnapshot().loading?.message === 'Preparing…', 'a slow job shows it after the delay');
  slow.update('Almost there…');
  ok(d.getSnapshot().loading?.message === 'Almost there…', 'update changes the text');
  slow.close();
  ok(d.getSnapshot().loading === null, 'close removes it');

  let cancelled = false;
  d.loading('Reading…', { onCancel: () => (cancelled = true), delayMs: 0 });
  const state = d.getSnapshot().loading!;
  ok(state.cancellable, 'a cancellable overlay says so');
  d.cancelLoading(state.id);
  ok(cancelled && d.getSnapshot().loading === null, 'cancel calls back and closes');

  let thrown = false;
  try {
    await d.withLoading('Failing…', async () => {
      clock.advance(300);
      ok(d.getSnapshot().loading?.message === 'Failing…', 'withLoading shows the overlay');
      throw new Error('boom');
    });
  } catch {
    thrown = true;
  }
  ok(thrown && d.getSnapshot().loading === null, 'withLoading always removes the overlay');

  const outer = d.loading('Outer', { delayMs: 0 });
  const inner = d.loading('Inner', { delayMs: 0 });
  ok(d.getSnapshot().loading?.message === 'Inner', 'the newest overlay is on top');
  inner.close();
  ok(d.getSnapshot().loading?.message === 'Outer', 'closing the top one reveals the one below');
  outer.close();
}

// ---- showError ---------------------------------------------------------------------------------
{
  const { d } = setup();
  d.showError('Could not save', new Error('ENOENT: no such file or directory, open /data/x'), 'Try another folder.');
  const req = d.getSnapshot().dialog as { message?: string; details?: string; failure: boolean; tone: string };
  ok(req.message === 'Try another folder.' && req.details?.includes('ENOENT') === true && req.failure && req.tone === 'danger', 'showError hides the technical reason behind details');
}

// ---- colour and printer scene --------------------------------------------------------------------
{
  const look = (title: string, buttons?: Parameters<typeof buildButtons>[0], tone?: 'danger' | 'question') => {
    const { d } = setup();
    d.alert(title, undefined, buttons, tone ? { tone } : undefined);
    const p = posterFor(d.getSnapshot().dialog!);
    return `${p.color} ${p.scene}${p.test ? ' test' : ''}`;
  };
  const yesNo = [{ text: 'No', style: 'cancel' as const }, { text: 'Yes' }];
  ok(look('Saved') === 'green null', 'saved is green');
  ok(look('Test page printed', yesNo) === 'green printed test', 'a printed test page is green and shows the test page');
  ok(look('3 of 5 pages printed', yesNo, 'question') === 'green printed', 'pages printed shows the page coming out');
  ok(look('Could not print') === 'red stuck', 'a failed print is red and stops half way');
  ok(look('Could not save') === 'red null', 'another failure shows no printer');
  ok(look('Clear print history?', yesNo) === 'black null', 'a question about old prints shows no printer');
  ok(look('Delete this bill?', [{ text: 'Keep', style: 'cancel' }, { text: 'Delete', style: 'destructive' }]) === 'black null', 'delete is a question, not a failure');
  ok(busyScene('Preparing the pages…') === 'printing' && busyScene('Saving the photo…') === null, 'the busy card shows the printer only for a print');
  const shop = waitPage('/store/?x=1');
  ok(shop.title === 'Seznik Shop' && shop.shape === 'shelf', 'a section outline has the real name');
  ok(waitPage('/kids/maze').title === null && waitPage('/kids/maze').tips === waitPage('/kids').tips, 'a tool page has the tips of its section');
  ok(['/store', '/kids', '/study', '/shop', '/agreements', '/pdf', '/canvas', '/tattoos', '/x'].every((path) => waitPage(path).tips.every((t) => t.title.length <= 34 && t.text.length <= 72)), 'tips fit on two lines');
}

// The green card on Home: nobody gets a maths sheet before they have a habit of printing one.
{
  const at = (day: number) => new Date(2027, 0, day, 10).getTime();
  const open = (path: string, days: number[], from: Visits = {}) => days.reduce((all, day) => noteVisit(all, path, at(day)), from);
  const now = at(20);
  const week = Array.from({ length: 14 }, (_, i) => homeCard({}, 'app', at(1 + i)));
  ok(week.every((card) => card.label === 'Try this' && !/^\/(study|kids)/.test(card.href)), 'a new person never gets a study or kids sheet');
  ok(new Set(week.map((card) => card.href)).size === 7, 'a new person gets another idea each day');
  ok(homeCard(open('/study/maths', [20, 19]), 'app', now).label === 'Try this', 'two days are not a habit');
  ok(homeCard(open('/study/maths', [18, 19, 20]), 'app', now).title === 'Ten minutes of maths', 'three days of seven are a habit');
  ok(homeCard(open('/study/maths', [10, 11, 12]), 'app', now).label === 'Try this', 'an old habit is forgotten');
  ok(homeCard(open('/pdf-tools/merge', [18, 19, 20]), 'app', now).href === '/pdf-tools/merge', 'any tool can be the habit');
  ok(homeCard(open('/study/maths', [18, 19, 20], open('/bills', [16, 17, 18, 19])), 'web', now).href === '/bills', 'the tool used on most days wins');
  ok(homeCard(open('/kids/maze', [18, 19, 20], open('/canvas', [18, 19, 20])), 'web', now).href === '/kids/maze', 'a tool wins over a section page');
  const once = open('/bills', [20]);
  ok(noteVisit(once, '/bills?x=1', now) === once && noteVisit(once, '/workspace', now) === once, 'the same day and other pages change nothing');
  const tried = open(homeCard({}, 'app', now).href, [20]);
  ok(homeCard(tried, 'app', now).href !== homeCard({}, 'app', now).href, 'an idea they have tried is not offered again');
  ok(Object.keys(readVisits([1])).length === 0 && Object.keys(readVisits({ '/bills': 'x', '/scan': [1] })).join() === '/scan', 'damaged records are ignored');
}

void (async () => {
  await promises();
  await loadingTests();
  if (failed > 0) {
    console.log(`${failed} FAILED, ${passed} passed`);
    process.exit(1);
  }
  console.log(`dialog engine: all ${passed} checks passed`);
})();
