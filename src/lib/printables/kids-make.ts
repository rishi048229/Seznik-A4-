import {
  CW,
  Ci,
  Ln,
  ML,
  MB,
  MR,
  MT,
  PH,
  PW,
  Pa,
  Rc,
  T,
  bool,
  box,
  emptyPage,
  fitText,
  lines,
  n,
  num,
  pageTitle,
  para,
  poly,
  starPoints,
  str,
  textWidth,
  type Values,
  nameRow,
  FONT_BOLD,
} from '@/lib/printables/sheet';

/**
 * Things kids and parents make: name tags, certificates, party kits, routine and reward charts, and
 * paper crafts. All black and white, with cut lines solid and fold lines dashed.
 */

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// ---------------------------------------------------------------------------
// Name tags

export function nameTags(v: Values): string[] {
  const names = lines(str(v, 'names', ''));
  const style = str(v, 'style', 'hello');
  const perPage = Math.round(num(v, 'per', 8, 6, 10));
  const extra = str(v, 'extra', '').trim();
  const cols = 2;
  const rows = perPage / 2;
  const cw = CW / cols;
  const ch = (MB - MT) / rows;
  const list = names.length ? names : Array.from({ length: perPage }, () => '');
  const pages: string[] = [];
  for (let s = 0; s < list.length; s += perPage) {
    let svg = '';
    list.slice(s, s + perPage).forEach((name, i) => {
      const x = ML + (i % cols) * cw + 2;
      const y = MT + Math.floor(i / cols) * ch + 2;
      const w = cw - 4;
      const h = ch - 4;
      svg += Rc(x, y, w, h, { sw: 0.5, r: 5, dash: '2 1.5' });
      if (style === 'hello') {
        svg += Rc(x + 1.5, y + 1.5, w - 3, 17, { fill: '#000', sw: 0, r: 4 });
        svg += T('HELLO', x + w / 2, y + 9, 7.5, { anchor: 'middle', weight: 900, fill: '#fff', spacing: 1.5 });
        svg += T('my name is', x + w / 2, y + 15.5, 3.8, { anchor: 'middle', weight: 600, fill: '#fff' });
        if (name) svg += fitText(name, x + w / 2, y + h * 0.66, w - 10, 14, { anchor: 'middle', weight: 800, minSize: 5 });
        else svg += Ln(x + 8, y + h * 0.7, x + w - 8, y + h * 0.7, 0.5);
        if (extra) svg += fitText(extra, x + w / 2, y + h - 5, w - 10, 4.4, { anchor: 'middle', weight: 600 });
      } else {
        svg += fitText(extra || 'School name', x + w / 2, y + 9, w - 10, 6, { anchor: 'middle', weight: 800 });
        svg += Ln(x + 5, y + 12, x + w - 5, y + 12, 0.5);
        if (name) svg += fitText(name, x + w / 2, y + h * 0.5, w - 10, 11, { anchor: 'middle', weight: 800, minSize: 5 });
        else svg += Ln(x + 8, y + h * 0.52, x + w - 8, y + h * 0.52, 0.5);
        svg += T('Class', x + 6, y + h - 8, 3.6, { weight: 700 }) + Ln(x + 19, y + h - 7.2, x + w / 2 - 2, y + h - 7.2, 0.4);
        svg += T('Roll', x + w / 2 + 3, y + h - 8, 3.6, { weight: 700 }) + Ln(x + w / 2 + 14, y + h - 7.2, x + w - 6, y + h - 7.2, 0.4);
      }
      svg += Ci(x + w / 2, y + 0.2, 0.01, { sw: 0 });
    });
    pages.push(svg);
  }
  return pages;
}

// ---------------------------------------------------------------------------
// Certificate

const AWARDS: Record<string, string> = {
  star: 'Star of the Week',
  welldone: 'Well Done!',
  achievement: 'Certificate of Achievement',
  behaviour: 'Good Behaviour',
  reading: 'Reading Champion',
  helper: 'Best Helper',
  attendance: '100% Attendance',
  sports: 'Sports Day Winner',
};

export function kidsCertificate(v: Values): string[] {
  const kind = str(v, 'award', 'star');
  const title = AWARDS[kind] ?? AWARDS.star;
  const name = str(v, 'name', '').trim();
  const reason = str(v, 'reason', 'For working hard and being kind to everyone.');
  const school = str(v, 'school', '').trim();
  const date = str(v, 'date', '').trim();
  let svg = Rc(ML, MT + 4, CW, MB - MT - 8, { sw: 1.6, r: 3 }) + Rc(ML + 4, MT + 8, CW - 8, MB - MT - 16, { sw: 0.5, r: 2 });
  for (const [cx, cy] of [[ML + 11, MT + 15], [MR - 11, MT + 15], [ML + 11, MB - 11], [MR - 11, MB - 11]]) svg += poly(starPoints(cx, cy, 6, 0.45), { fill: '#000', sw: 0 });
  if (school) svg += fitText(school.toUpperCase(), PW / 2, MT + 22, CW - 40, 5, { anchor: 'middle', weight: 800, minSize: 3 });
  svg += poly(starPoints(PW / 2, MT + 52, 24, 0.46), { fill: '#000', sw: 0 });
  svg += poly(starPoints(PW / 2, MT + 52, 17, 0.46), { fill: '#fff', sw: 0 });
  svg += T('1', PW / 2, MT + 59, 22, { anchor: 'middle', weight: 900 });
  svg += fitText(title, PW / 2, MT + 96, CW - 24, 15, { anchor: 'middle', weight: 900, minSize: 7, font: FONT_BOLD });
  svg += T('is proudly given to', PW / 2, MT + 112, 5, { anchor: 'middle', weight: 500 });
  svg += name ? fitText(name, PW / 2, MT + 138, CW - 30, 17, { anchor: 'middle', weight: 800, minSize: 7 }) : '';
  svg += Ln(ML + 22, MT + 141, MR - 22, MT + 141, 0.7);
  const p = para(reason, PW / 2, MT + 160, CW - 50, 5.4, { anchor: 'middle', maxLines: 4 });
  svg += p.svg;
  svg += Ln(ML + 16, MB - 28, ML + 66, MB - 28, 0.5) + fitText(date ? date : 'Date', ML + 41, MB - 22, 56, 3.8, { anchor: 'middle', weight: 600, minSize: 2.2 });
  svg += Ln(MR - 66, MB - 28, MR - 16, MB - 28, 0.5) + T('Teacher / Parent', MR - 41, MB - 22, 3.8, { anchor: 'middle', weight: 600 });
  return [svg];
}

// ---------------------------------------------------------------------------
// Party kit

function inviteCard(x: number, y: number, w: number, h: number, v: Values) {
  const who = str(v, 'name', '').trim();
  const age = str(v, 'age', '').trim();
  const s = Math.min(w, h * 0.75) / 100;
  let svg = Rc(x, y, w, h, { sw: 0.6, r: 4 }) + Rc(x + 3, y + 3, w - 6, h - 6, { sw: 0.4, r: 3 });
  for (const [cx, cy] of [[x + 7, y + 7], [x + w - 7, y + 7], [x + 7, y + h - 7], [x + w - 7, y + h - 7]]) svg += poly(starPoints(cx, cy, 3.6, 0.45), { fill: '#000', sw: 0 });
  svg += fitText("YOU'RE INVITED!", x + w / 2, y + h * 0.15, w - 16, 12 * s * 1.4, { anchor: 'middle', weight: 900, font: FONT_BOLD });
  svg += T('to the birthday party of', x + w / 2, y + h * 0.215, 4 * s * 1.4, { anchor: 'middle', weight: 500 });
  svg += who ? fitText(who, x + w / 2, y + h * 0.32, w - 16, 13 * s * 1.4, { anchor: 'middle', weight: 800 }) : Ln(x + 12, y + h * 0.31, x + w - 12, y + h * 0.31, 0.5);
  if (age) {
    svg += Ci(x + w / 2, y + h * 0.45, h * 0.075, { sw: 1.4 });
    svg += fitText(age, x + w / 2, y + h * 0.45 + h * 0.03, h * 0.12, h * 0.09, { anchor: 'middle', weight: 900, minSize: 3 });
  }
  const rows: [string, string][] = [['Date', str(v, 'date', '')], ['Time', str(v, 'time', '')], ['Place', str(v, 'venue', '')], ['RSVP', str(v, 'rsvp', '')]];
  rows.forEach(([label, value], i) => {
    const yy = y + h * (0.6 + i * 0.075);
    svg += T(`${label}:`, x + 9, yy, 4.2 * s * 1.4, { weight: 800 });
    if (value.trim()) svg += fitText(value, x + 9 + 15 * s * 1.4, yy, w - 24 - 15 * s * 1.4, 4.4 * s * 1.4, { weight: 500 });
    else svg += Ln(x + 9 + 15 * s * 1.4, yy + 0.8, x + w - 9, yy + 0.8, 0.35);
  });
  svg += T('Cake · Games · Fun', x + w / 2, y + h * 0.94, 4 * s * 1.4, { anchor: 'middle', weight: 700, spacing: 0.4 });
  return svg;
}

export function partyKit(v: Values): string[] {
  const kind = str(v, 'kind', 'invite');
  if (kind === 'bunting') {
    const text = (str(v, 'text', 'HAPPY BIRTHDAY') || 'HAPPY BIRTHDAY').toUpperCase();
    const letters = [...text].filter((c) => c.trim());
    const perPage = 6;
    const pages: string[] = [];
    const cw = CW / 2;
    const ch = (MB - MT) / 3;
    for (let s = 0; s < letters.length; s += perPage) {
      let svg = '';
      letters.slice(s, s + perPage).forEach((letter, i) => {
        const x = ML + (i % 2) * cw + 4;
        const y = MT + Math.floor(i / 2) * ch + 2;
        const w = cw - 8;
        const h = ch - 4;
        svg += Pa(`M${n(x)} ${n(y + 11)}H${n(x + w)}V${n(y + 11)}L${n(x + w / 2)} ${n(y + h)}Z`, { sw: 0.7 });
        svg += Rc(x, y, w, 11, { sw: 0.5, dash: '2 1.5' });
        svg += T('fold here and glue to string', x + w / 2, y + 6.6, 3, { anchor: 'middle', weight: 500 });
        svg += T(letter, x + w / 2, y + 11 + (h - 11) * 0.46, 46, { anchor: 'middle', weight: 900, font: FONT_BOLD });
      });
      pages.push(svg);
    }
    return pages;
  }
  if (kind === 'thanks') {
    const cw = CW / 2;
    const ch = (MB - MT) / 2;
    let svg = '';
    for (let i = 0; i < 4; i += 1) {
      const x = ML + (i % 2) * cw + 3;
      const y = MT + Math.floor(i / 2) * ch + 3;
      const w = cw - 6;
      const h = ch - 6;
      svg += Rc(x, y, w, h, { sw: 0.5, r: 4, dash: '2 1.5' }) + Rc(x + 3, y + 3, w - 6, h - 6, { sw: 0.8, r: 3 });
      svg += poly(starPoints(x + w / 2, y + h * 0.26, 14, 0.46), { fill: '#000', sw: 0 });
      svg += fitText('Thank you!', x + w / 2, y + h * 0.5, w - 14, 14, { anchor: 'middle', weight: 900, font: FONT_BOLD });
      svg += T('for coming to my party', x + w / 2, y + h * 0.58, 4.2, { anchor: 'middle', weight: 500 });
      for (let k = 0; k < 3; k += 1) svg += Ln(x + 10, y + h * (0.7 + k * 0.08), x + w - 10, y + h * (0.7 + k * 0.08), 0.3);
      svg += T('From', x + 10, y + h - 9, 3.6, { weight: 700 }) + Ln(x + 22, y + h - 8.2, x + w - 10, y + h - 8.2, 0.4);
    }
    return [svg];
  }
  const per = Math.round(num(v, 'per', 1, 1, 4));
  if (per === 1) return [inviteCard(ML + 6, MT + 2, CW - 12, MB - MT - 4, v)];
  const cw = CW / 2;
  const ch = (MB - MT) / 2;
  let svg = '';
  for (let i = 0; i < 4; i += 1) svg += inviteCard(ML + (i % 2) * cw + 2, MT + Math.floor(i / 2) * ch + 2, cw - 4, ch - 4, v);
  return [svg];
}

// ---------------------------------------------------------------------------
// Routine, chore and reward charts

export function routineChart(v: Values): string[] {
  const mode = str(v, 'mode', 'week');
  const title = str(v, 'title', '').trim() || (mode === 'week' ? 'My daily routine' : 'My day');
  const tasks = lines(str(v, 'tasks', ''));
  const name = bool(v, 'name', true);
  const t = pageTitle(title);
  let svg = t.svg + (name ? nameRow(t.y + 3, [['Name', 0.6], ['Week of', 0.4]]) : '');
  const top = t.y + (name ? 8 : 0);
  if (mode === 'week') {
    const list = tasks.length ? tasks : ['Wake up', 'Brush teeth', 'Bath', 'Eat breakfast', 'Go to school', 'Homework', 'Play outside', 'Dinner', 'Read a book', 'Sleep on time'];
    const rows = Math.max(list.length, 10);
    const rowH = Math.min(15, (MB - top - 12) / (rows + 1));
    const firstW = 62;
    const dayW = (CW - firstW) / 7;
    svg += Rc(ML, top, CW, rowH * (rows + 1), { sw: 0.8 });
    svg += Rc(ML, top, CW, rowH, { fill: '#000', sw: 0 });
    svg += T('What I do', ML + 3, top + rowH * 0.66, 4.4, { weight: 800, fill: '#fff' });
    DAYS.forEach((d, i) => (svg += T(d, ML + firstW + i * dayW + dayW / 2, top + rowH * 0.66, 3.8, { anchor: 'middle', weight: 800, fill: '#fff' })));
    for (let r = 0; r < rows; r += 1) {
      const y = top + (r + 1) * rowH;
      svg += Ln(ML, y, MR, y, 0.35);
      if (list[r]) svg += fitText(list[r], ML + 3, y + rowH * 0.64, firstW - 5, 4.6, { weight: 600 });
    }
    svg += Ln(ML + firstW, top, ML + firstW, top + rowH * (rows + 1), 0.5);
    for (let i = 1; i < 7; i += 1) svg += Ln(ML + firstW + i * dayW, top, ML + firstW + i * dayW, top + rowH * (rows + 1), 0.35);
    svg += T('Colour a star ★ for every day you finish!', PW / 2, top + rowH * (rows + 1) + 8, 4, { anchor: 'middle', weight: 600 });
  } else {
    const slots = tasks.length
      ? tasks
      : ['6:30  Wake up', '7:00  Get ready', '8:00  Breakfast', '9:00  School / study', '1:00  Lunch', '3:00  Play', '5:00  Homework', '7:00  Dinner', '8:30  Story time', '9:00  Sleep'];
    const rows = Math.max(slots.length, 10);
    const rowH = Math.min(18, (MB - top) / (rows + 1));
    svg += Rc(ML, top, CW, rowH * (rows + 1), { sw: 0.8 });
    svg += Rc(ML, top, CW, rowH, { fill: '#000', sw: 0 });
    svg += T('Time & activity', ML + 3, top + rowH * 0.66, 4.6, { weight: 800, fill: '#fff' });
    svg += T('Done', MR - 12, top + rowH * 0.66, 4.2, { anchor: 'middle', weight: 800, fill: '#fff' });
    for (let r = 0; r < rows; r += 1) {
      const y = top + (r + 1) * rowH;
      svg += Ln(ML, y, MR, y, 0.35);
      if (slots[r]) svg += fitText(slots[r], ML + 3, y + rowH * 0.64, CW - 30, 5.2, { weight: 600 });
      svg += Rc(MR - 17, y + rowH * 0.2, rowH * 0.6, rowH * 0.6, { sw: 0.5, r: 1.2 });
    }
  }
  return [svg];
}

export function choreChart(v: Values): string[] {
  const title = str(v, 'title', '').trim() || 'Chore & reward chart';
  const tasks = lines(str(v, 'tasks', ''));
  const list = tasks.length ? tasks : ['Make my bed', 'Tidy my toys', 'Set the table', 'Help in the kitchen', 'Water the plants', 'Pack my school bag', 'Be kind and say thank you'];
  const rows = Math.max(list.length, 10);
  const t = pageTitle(title);
  let svg = t.svg + nameRow(t.y + 3, [['Name', 0.6], ['Week of', 0.4]]);
  const top = t.y + 8;
  const rowH = Math.min(15, (MB - top - 30) / (rows + 1));
  const firstW = 56;
  const totW = 22;
  const dayW = (CW - firstW - totW) / 7;
  svg += Rc(ML, top, CW, rowH * (rows + 1), { sw: 0.8 }) + Rc(ML, top, CW, rowH, { fill: '#000', sw: 0 });
  svg += T('Chore', ML + 3, top + rowH * 0.66, 4.4, { weight: 800, fill: '#fff' });
  DAYS.forEach((d, i) => (svg += T(d, ML + firstW + i * dayW + dayW / 2, top + rowH * 0.66, 3.7, { anchor: 'middle', weight: 800, fill: '#fff' })));
  svg += T('Stars', MR - totW / 2, top + rowH * 0.66, 3.9, { anchor: 'middle', weight: 800, fill: '#fff' });
  for (let r = 0; r < rows; r += 1) {
    const y = top + (r + 1) * rowH;
    svg += Ln(ML, y, MR, y, 0.35);
    if (list[r]) svg += fitText(list[r], ML + 3, y + rowH * 0.64, firstW - 5, 4.4, { weight: 600 });
  }
  svg += Ln(ML + firstW, top, ML + firstW, top + rowH * (rows + 1), 0.5) + Ln(MR - totW, top, MR - totW, top + rowH * (rows + 1), 0.5);
  for (let i = 1; i < 7; i += 1) svg += Ln(ML + firstW + i * dayW, top, ML + firstW + i * dayW, top + rowH * (rows + 1), 0.35);
  const by = top + rowH * (rows + 1) + 8;
  svg += Rc(ML, by, CW, 20, { sw: 0.7, r: 3 });
  svg += poly(starPoints(ML + 11, by + 10, 6.5, 0.45), { fill: '#000', sw: 0 });
  svg += T('My reward', ML + 22, by + 8, 4.6, { weight: 800 });
  svg += T('If I get', ML + 22, by + 15.5, 3.8) + Ln(ML + 36, by + 16.2, ML + 56, by + 16.2, 0.4) + T('stars I win:', ML + 58, by + 15.5, 3.8) + Ln(ML + 82, by + 16.2, MR - 5, by + 16.2, 0.4);
  return [svg];
}

export function starChart(v: Values): string[] {
  const total = Math.round(num(v, 'stars', 20, 5, 50));
  const goal = str(v, 'goal', '').trim();
  const title = str(v, 'title', '').trim() || 'My star chart';
  const t = pageTitle(title);
  let svg = t.svg + nameRow(t.y + 3, [['Name', 0.6], ['Date', 0.4]]);
  const cols = total <= 20 ? 4 : total <= 30 ? 5 : 6;
  const rows = Math.ceil(total / cols);
  const top = t.y + 12;
  const cell = Math.min(CW / cols, (MB - top - 40) / rows);
  const x0 = (PW - cell * cols) / 2;
  for (let i = 0; i < total; i += 1) {
    const cx = x0 + (i % cols) * cell + cell / 2;
    const cy = top + Math.floor(i / cols) * cell + cell / 2;
    svg += poly(starPoints(cx, cy + 0.5, cell * 0.42, 0.45), { sw: 0.8 });
    svg += T(String(i + 1), cx, cy + cell * 0.16, cell * 0.2, { anchor: 'middle', weight: 800 });
  }
  const gy = top + rows * cell + 8;
  svg += Rc(ML, gy, CW, 22, { sw: 0.8, r: 3 });
  svg += T('When I fill all my stars I will get:', ML + 5, gy + 8.5, 4.6, { weight: 800 });
  if (goal) svg += fitText(goal, ML + 5, gy + 17, CW - 10, 6, { weight: 700 });
  else svg += Ln(ML + 5, gy + 17.5, MR - 5, gy + 17.5, 0.4);
  svg += T('Stick a sticker or colour a star every time you do well!', PW / 2, gy + 31, 3.8, { anchor: 'middle', weight: 500 });
  return [svg];
}

// ---------------------------------------------------------------------------
// Paper crafts

export function craftSheets(v: Values): string[] {
  const item = str(v, 'item', 'crown');
  if (item === 'crown') {
    // Three strips that glue end to end around the head, each with five spikes.
    const w = CW - 18;
    let svg = '';
    for (let part = 0; part < 3; part += 1) {
      const y = MT + 4 + part * 90;
      const h = 80;
      const spike = 38;
      const baseTop = y + spike;
      let d = `M${n(ML + 2)} ${n(y + h)}V${n(baseTop)}`;
      const count = 5;
      for (let i = 0; i < count; i += 1) {
        d += `L${n(ML + 2 + (i + 0.5) * (w / count))} ${n(y)}L${n(ML + 2 + (i + 1) * (w / count))} ${n(baseTop)}`;
      }
      d += `V${n(y + h)}Z`;
      svg += Pa(d, { sw: 0.8 });
      svg += Ln(ML + 2, y + h - 18, ML + 2 + w, y + h - 18, 0.4, '2 1.5');
      svg += T('Colour me, then cut around the black line', ML + 2 + w / 2, y + h - 6, 3.6, { anchor: 'middle', weight: 500 });
      for (let i = 0; i < count; i += 1) {
        const cx = ML + 2 + (i + 0.5) * (w / count);
        svg += Ci(cx, y + 12, 3, { sw: 0.5 });
        svg += poly(starPoints(cx, y + h - 32, 7, 0.45), { sw: 0.5 });
      }
      svg += Rc(ML + 2 + w, y + spike, 12, h - spike, { sw: 0.5, dash: '2 1.5' });
      svg += T('glue', ML + 2 + w + 6, y + spike + 22, 3, { anchor: 'middle', weight: 600, rotate: -90 });
    }
    svg += T('Glue parts 1, 2 and 3 together, then fit around your head.', PW / 2, MB - 1, 3.4, { anchor: 'middle', weight: 600 });
    return [svg];
  }
  if (item === 'mask') {
    const style = str(v, 'style', 'hero');
    let svg = '';
    for (let part = 0; part < 2; part += 1) {
      const cx = PW / 2;
      // The bunny's ears are taller, so its masks sit lower on the page.
      const cy = MT + (style === 'bunny' ? 70 : 52) + part * 132;
      const w = 160;
      let body = '';
      if (style === 'cat') {
        body = `M${n(cx - 62)} ${n(cy - 8)}L${n(cx - 56)} ${n(cy - 52)}L${n(cx - 28)} ${n(cy - 26)}Q${n(cx)} ${n(cy - 32)} ${n(cx + 28)} ${n(cy - 26)}L${n(cx + 56)} ${n(cy - 52)}L${n(cx + 62)} ${n(cy - 8)}Q${n(cx + 70)} ${n(cy + 28)} ${n(cx + 38)} ${n(cy + 34)}Q${n(cx)} ${n(cy + 22)} ${n(cx - 38)} ${n(cy + 34)}Q${n(cx - 70)} ${n(cy + 28)} ${n(cx - 62)} ${n(cy - 8)}Z`;
      } else if (style === 'bunny') {
        body = `M${n(cx - 44)} ${n(cy - 20)}Q${n(cx - 54)} ${n(cy - 70)} ${n(cx - 34)} ${n(cy - 66)}Q${n(cx - 20)} ${n(cy - 62)} ${n(cx - 16)} ${n(cy - 26)}Q${n(cx)} ${n(cy - 30)} ${n(cx + 16)} ${n(cy - 26)}Q${n(cx + 20)} ${n(cy - 62)} ${n(cx + 34)} ${n(cy - 66)}Q${n(cx + 54)} ${n(cy - 70)} ${n(cx + 44)} ${n(cy - 20)}Q${n(cx + 70)} ${n(cy + 20)} ${n(cx + 40)} ${n(cy + 34)}Q${n(cx)} ${n(cy + 22)} ${n(cx - 40)} ${n(cy + 34)}Q${n(cx - 70)} ${n(cy + 20)} ${n(cx - 44)} ${n(cy - 20)}Z`;
      } else {
        body = `M${n(cx - w / 2)} ${n(cy - 4)}Q${n(cx - 60)} ${n(cy - 38)} ${n(cx - 20)} ${n(cy - 20)}Q${n(cx)} ${n(cy - 12)} ${n(cx + 20)} ${n(cy - 20)}Q${n(cx + 60)} ${n(cy - 38)} ${n(cx + w / 2)} ${n(cy - 4)}Q${n(cx + 62)} ${n(cy + 34)} ${n(cx + 20)} ${n(cy + 22)}Q${n(cx)} ${n(cy + 16)} ${n(cx - 20)} ${n(cy + 22)}Q${n(cx - 62)} ${n(cy + 34)} ${n(cx - w / 2)} ${n(cy - 4)}Z`;
      }
      svg += Pa(body, { sw: 0.9 });
      const eyes = style === 'hero' ? 34 : 24;
      svg += `<ellipse cx="${n(cx - eyes)}" cy="${n(cy + 2)}" rx="${style === 'hero' ? 17 : 11}" ry="${style === 'hero' ? 9 : 11}" fill="none" stroke="#000" stroke-width="0.6" stroke-dasharray="2 1.5"/>`;
      svg += `<ellipse cx="${n(cx + eyes)}" cy="${n(cy + 2)}" rx="${style === 'hero' ? 17 : 11}" ry="${style === 'hero' ? 9 : 11}" fill="none" stroke="#000" stroke-width="0.6" stroke-dasharray="2 1.5"/>`;
      if (style !== 'hero') svg += Pa(`M${n(cx - 5)} ${n(cy + 14)}L${n(cx)} ${n(cy + 20)}L${n(cx + 5)} ${n(cy + 14)}Z`, { fill: '#000', sw: 0.3 });
      // String holes, just inside the outline of each mask.
      const [hx, hy] = style === 'cat' ? [57, 2] : style === 'bunny' ? [48, 5] : [w / 2 - 6, 1];
      svg += Ci(cx - hx, cy + hy, 1.6, { sw: 0.5 }) + Ci(cx + hx, cy + hy, 1.6, { sw: 0.5 });
      svg += T('Cut the dashed eye holes. Punch the dots and tie a string or elastic.', PW / 2, cy + 52, 3.4, { anchor: 'middle', weight: 500 });
    }
    return [svg];
  }
  if (item === 'bookmarks') {
    const text = str(v, 'text', 'Happy Reading').trim() || 'Happy Reading';
    const who = str(v, 'name', '').trim();
    const per = 4;
    const bw = (CW - 3 * 6) / per;
    let svg = '';
    for (let i = 0; i < per; i += 1) {
      const x = ML + i * (bw + 6);
      const y = MT + 8;
      const h = MB - MT - 30;
      svg += Pa(`M${n(x)} ${n(y + h)}V${n(y + bw / 2)}A${n(bw / 2)} ${n(bw / 2)} 0 0 1 ${n(x + bw)} ${n(y + bw / 2)}V${n(y + h)}Z`, { sw: 0.8 });
      svg += Rc(x + 2.5, y + 2.5, bw - 5, h - 5, { sw: 0.3, r: 4, dash: '1.5 1.5' });
      svg += Ci(x + bw / 2, y + 9, 2.2, { sw: 0.5 });
      svg += poly(starPoints(x + bw / 2, y + 28, bw * 0.3, 0.45), { fill: '#000', sw: 0 });
      svg += fitText(text, x + bw / 2 + 2.6, y + 46, h - 66, bw * 0.4, { anchor: 'start', weight: 800, rotate: 90, minSize: 3 });
      if (who) svg += fitText(who, x + bw / 2, y + h - 8, bw - 6, 3.6, { anchor: 'middle', weight: 600 });
    }
    svg += T('Cut along the black lines. Punch the hole and add a tassel.', PW / 2, MB - 6, 3.6, { anchor: 'middle', weight: 500 });
    return [svg];
  }
  // Dice net: a cross of six squares with glue tabs and pips. Opposite faces add up to 7.
  const f = 40;
  const x0 = PW / 2 - f * 2;
  const y0 = MT + 20;
  const cells: [number, number, number][] = [[1, 0, 1], [0, 1, 2], [1, 1, 3], [2, 1, 5], [3, 1, 4], [1, 2, 6]];
  let svg = T('Cut out, fold on the dashed lines and glue the tabs to make a dice.', PW / 2, MT + 8, 4.2, { anchor: 'middle', weight: 700 });
  const pip: Record<number, [number, number][]> = {
    1: [[0.5, 0.5]],
    2: [[0.28, 0.28], [0.72, 0.72]],
    3: [[0.28, 0.28], [0.5, 0.5], [0.72, 0.72]],
    4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
    5: [[0.28, 0.28], [0.72, 0.28], [0.5, 0.5], [0.28, 0.72], [0.72, 0.72]],
    6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]],
  };
  for (const [cx, cy, pips] of cells) {
    const x = x0 + cx * f;
    const y = y0 + cy * f;
    svg += Rc(x, y, f, f, { sw: 0.5, dash: '2 1.5' });
    for (const [px, py] of pip[pips]) svg += Ci(x + px * f, y + py * f, 3.3, { fill: '#000', sw: 0 });
  }
  const tab = (pts: [number, number][]) => poly(pts, { sw: 0.7 });
  svg += tab([[x0 + f, y0], [x0 + f + 6, y0 - 8], [x0 + 2 * f - 6, y0 - 8], [x0 + 2 * f, y0]]);
  svg += tab([[x0 + f, y0 + 3 * f], [x0 + f + 6, y0 + 3 * f + 8], [x0 + 2 * f - 6, y0 + 3 * f + 8], [x0 + 2 * f, y0 + 3 * f]]);
  svg += tab([[x0, y0 + f], [x0 - 8, y0 + f + 6], [x0 - 8, y0 + 2 * f - 6], [x0, y0 + 2 * f]]);
  svg += tab([[x0 + 4 * f, y0 + f], [x0 + 4 * f + 8, y0 + f + 6], [x0 + 4 * f + 8, y0 + 2 * f - 6], [x0 + 4 * f, y0 + 2 * f]]);
  svg += tab([[x0 + 3 * f, y0 + 2 * f], [x0 + 3 * f + 6, y0 + 2 * f + 8], [x0 + 4 * f - 6, y0 + 2 * f + 8], [x0 + 4 * f, y0 + 2 * f]]);
  svg += tab([[x0 + 2 * f, y0 + 2 * f], [x0 + 2 * f + 6, y0 + 2 * f + 8], [x0 + 3 * f - 6, y0 + 2 * f + 8], [x0 + 3 * f, y0 + 2 * f]]);
  // A second blank cube net to decorate.
  const y1 = y0 + 3 * f + 28;
  svg += T('Or colour your own cube:', ML, y1 - 4, 4, { weight: 700 });
  const g = 28;
  const xb = PW / 2 - g * 2;
  for (const [cx, cy] of cells.map(([a, b]) => [a, b] as [number, number])) svg += Rc(xb + cx * g, y1 + cy * g, g, g, { sw: 0.5, dash: '2 1.5' });
  void PH;
  return [svg];
}

export { emptyPage, box, textWidth, MR };
