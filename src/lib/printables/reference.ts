import {
  CW,
  Ci,
  Ln,
  ML,
  MB,
  MR,
  MT,
  PW,
  Rc,
  T,
  fitText,
  n,
  num,
  pageTitle,
  str,
  textWidth,
  wrapLines,
  type Values,
} from '@/lib/printables/sheet';

/**
 * Reference sheets for the study table: the periodic table, squares and cubes, primes, tables to 20,
 * Roman numerals, units, formulas and English grammar. Printed true to size on A4.
 */

// ---------------------------------------------------------------------------
// Periodic table

const ELEMENTS: [string, string][] = [
  ['H', 'Hydrogen'], ['He', 'Helium'], ['Li', 'Lithium'], ['Be', 'Beryllium'], ['B', 'Boron'], ['C', 'Carbon'], ['N', 'Nitrogen'], ['O', 'Oxygen'], ['F', 'Fluorine'], ['Ne', 'Neon'],
  ['Na', 'Sodium'], ['Mg', 'Magnesium'], ['Al', 'Aluminium'], ['Si', 'Silicon'], ['P', 'Phosphorus'], ['S', 'Sulfur'], ['Cl', 'Chlorine'], ['Ar', 'Argon'], ['K', 'Potassium'], ['Ca', 'Calcium'],
  ['Sc', 'Scandium'], ['Ti', 'Titanium'], ['V', 'Vanadium'], ['Cr', 'Chromium'], ['Mn', 'Manganese'], ['Fe', 'Iron'], ['Co', 'Cobalt'], ['Ni', 'Nickel'], ['Cu', 'Copper'], ['Zn', 'Zinc'],
  ['Ga', 'Gallium'], ['Ge', 'Germanium'], ['As', 'Arsenic'], ['Se', 'Selenium'], ['Br', 'Bromine'], ['Kr', 'Krypton'], ['Rb', 'Rubidium'], ['Sr', 'Strontium'], ['Y', 'Yttrium'], ['Zr', 'Zirconium'],
  ['Nb', 'Niobium'], ['Mo', 'Molybdenum'], ['Tc', 'Technetium'], ['Ru', 'Ruthenium'], ['Rh', 'Rhodium'], ['Pd', 'Palladium'], ['Ag', 'Silver'], ['Cd', 'Cadmium'], ['In', 'Indium'], ['Sn', 'Tin'],
  ['Sb', 'Antimony'], ['Te', 'Tellurium'], ['I', 'Iodine'], ['Xe', 'Xenon'], ['Cs', 'Caesium'], ['Ba', 'Barium'], ['La', 'Lanthanum'], ['Ce', 'Cerium'], ['Pr', 'Praseodymium'], ['Nd', 'Neodymium'],
  ['Pm', 'Promethium'], ['Sm', 'Samarium'], ['Eu', 'Europium'], ['Gd', 'Gadolinium'], ['Tb', 'Terbium'], ['Dy', 'Dysprosium'], ['Ho', 'Holmium'], ['Er', 'Erbium'], ['Tm', 'Thulium'], ['Yb', 'Ytterbium'],
  ['Lu', 'Lutetium'], ['Hf', 'Hafnium'], ['Ta', 'Tantalum'], ['W', 'Tungsten'], ['Re', 'Rhenium'], ['Os', 'Osmium'], ['Ir', 'Iridium'], ['Pt', 'Platinum'], ['Au', 'Gold'], ['Hg', 'Mercury'],
  ['Tl', 'Thallium'], ['Pb', 'Lead'], ['Bi', 'Bismuth'], ['Po', 'Polonium'], ['At', 'Astatine'], ['Rn', 'Radon'], ['Fr', 'Francium'], ['Ra', 'Radium'], ['Ac', 'Actinium'], ['Th', 'Thorium'],
  ['Pa', 'Protactinium'], ['U', 'Uranium'], ['Np', 'Neptunium'], ['Pu', 'Plutonium'], ['Am', 'Americium'], ['Cm', 'Curium'], ['Bk', 'Berkelium'], ['Cf', 'Californium'], ['Es', 'Einsteinium'], ['Fm', 'Fermium'],
  ['Md', 'Mendelevium'], ['No', 'Nobelium'], ['Lr', 'Lawrencium'], ['Rf', 'Rutherfordium'], ['Db', 'Dubnium'], ['Sg', 'Seaborgium'], ['Bh', 'Bohrium'], ['Hs', 'Hassium'], ['Mt', 'Meitnerium'], ['Ds', 'Darmstadtium'],
  ['Rg', 'Roentgenium'], ['Cn', 'Copernicium'], ['Nh', 'Nihonium'], ['Fl', 'Flerovium'], ['Mc', 'Moscovium'], ['Lv', 'Livermorium'], ['Ts', 'Tennessine'], ['Og', 'Oganesson'],
];

/** Row (1-based, 8 and 9 are the lanthanide and actinide strips) and group (1-18) of an element. */
function elementCell(z: number): [number, number] {
  if (z === 1) return [1, 1];
  if (z === 2) return [1, 18];
  if (z <= 4) return [2, z - 2];
  if (z <= 10) return [2, z + 8];
  if (z <= 12) return [3, z - 10];
  if (z <= 18) return [3, z];
  if (z <= 36) return [4, z - 18];
  if (z <= 54) return [5, z - 36];
  if (z <= 56) return [6, z - 54];
  if (z <= 71) return [8, z - 54];
  if (z <= 86) return [6, z - 68];
  if (z <= 88) return [7, z - 86];
  if (z <= 103) return [9, z - 86];
  return [7, z - 100];
}

export function periodicTable(v: Values): string[] {
  const mode = str(v, 'mode', 'full');
  const W = CH_LONG;
  const H = CW;
  const cw = W / 18;
  const top = 14;
  const rowH = Math.min(cw, (H - top - 8) / 9.5);
  let svg = '';
  svg += T('Periodic table of the elements', W / 2, 8, 7, { anchor: 'middle', weight: 800 });
  for (let g = 1; g <= 18; g += 1) svg += T(String(g), (g - 0.5) * cw, top - 1.5, 2.8, { anchor: 'middle', weight: 600 });
  const cell = (z: number | null, row: number, group: number, label?: string) => {
    const x = (group - 1) * cw;
    const yRow = row <= 7 ? row : row + 0.5;
    const y = top + (yRow - 1) * rowH;
    let s = Rc(x + 0.3, y + 0.3, cw - 0.6, rowH - 0.6, { sw: 0.4, r: 0.8 });
    if (label) {
      s += T(label, x + cw / 2, y + rowH * 0.58, 2.6, { anchor: 'middle', weight: 700 });
      return s;
    }
    if (z === null) return s;
    const [sym, name] = ELEMENTS[z - 1];
    s += T(String(z), x + 1.4, y + 3.6, 2.6, { weight: 700 });
    if (mode !== 'blank') s += T(sym, x + cw / 2, y + rowH * 0.62, Math.min(6.4, rowH * 0.44), { anchor: 'middle', weight: 900 });
    if (mode === 'full') s += fitText(name, x + cw / 2, y + rowH - 1.7, cw - 1.2, 2.2, { anchor: 'middle', weight: 500, minSize: 1.7 });
    return s;
  };
  for (let z = 1; z <= 118; z += 1) {
    const [row, group] = elementCell(z);
    svg += cell(z, row, group);
  }
  svg += cell(null, 6, 3, '57–71') + cell(null, 7, 3, '89–103');
  svg += T('Lanthanides', 1, top + 7.5 * rowH + rowH * 0.58, 2.8, { weight: 700 });
  svg += T('Actinides', 1, top + 8.5 * rowH + rowH * 0.58, 2.8, { weight: 700 });
  svg += T('Rows are periods 1–7. Columns are groups 1–18.', W / 2, top + 9.95 * rowH + 2, 3.2, { anchor: 'middle', weight: 500 });
  // Rotate the landscape table onto the portrait page.
  return [`<g transform="translate(${MR} ${MT}) rotate(90)">${svg}</g>`];
}

const CH_LONG = MB - MT;

// ---------------------------------------------------------------------------
// Numbers

function isPrime(k: number) {
  if (k < 2) return false;
  for (let d = 2; d * d <= k; d += 1) if (k % d === 0) return false;
  return true;
}

export function numberReference(v: Values): string[] {
  const mode = str(v, 'mode', 'squares');
  if (mode === 'primes') {
    const t = pageTitle('Prime numbers up to 100', 'A prime number has exactly two factors: 1 and itself. Primes are boxed.');
    let svg = t.svg;
    const cell = Math.min(CW / 10, 17);
    const x0 = (PW - cell * 10) / 2;
    for (let k = 1; k <= 100; k += 1) {
      const x = x0 + ((k - 1) % 10) * cell;
      const y = t.y + 2 + Math.floor((k - 1) / 10) * cell;
      const prime = isPrime(k);
      svg += Rc(x, y, cell, cell, { sw: 0.35, fill: prime ? '#000' : 'none' });
      svg += T(String(k), x + cell / 2, y + cell * 0.64, cell * 0.4, { anchor: 'middle', weight: prime ? 900 : 500, fill: prime ? '#fff' : '#000' });
    }
    const by = t.y + 2 + cell * 10 + 9;
    const primes = Array.from({ length: 100 }, (_, i) => i + 1).filter(isPrime);
    svg += T(`There are ${primes.length} primes below 100:`, ML, by, 4.6, { weight: 800 });
    wrapLines(primes.join(', '), CW, 4.6).forEach((l, i) => (svg += T(l, ML, by + 7 + i * 6.4, 4.6)));
    return [svg];
  }
  if (mode === 'tables') {
    const t = pageTitle('Multiplication tables 1 to 20');
    let svg = t.svg;
    const cols = 4;
    const rows = 5;
    const cw = CW / cols;
    const ch = (MB - t.y) / rows;
    for (let k = 1; k <= 20; k += 1) {
      const x = ML + ((k - 1) % cols) * cw + 1;
      const y = t.y + Math.floor((k - 1) / cols) * ch;
      svg += Rc(x, y, cw - 2, ch - 2, { sw: 0.5, r: 1.5 }) + Rc(x, y, cw - 2, 6, { fill: '#000', sw: 0, r: 1.5 });
      svg += T(`Table of ${k}`, x + (cw - 2) / 2, y + 4.4, 3.8, { anchor: 'middle', weight: 800, fill: '#fff' });
      for (let m = 1; m <= 10; m += 1) svg += T(`${k} × ${m} = ${k * m}`, x + (cw - 2) / 2, y + 6.6 + m * ((ch - 10) / 10) + 0.4, 3.5, { anchor: 'middle', weight: 600 });
    }
    return [svg];
  }
  // Squares, cubes and roots.
  const t = pageTitle('Squares, cubes and roots 1 to 30');
  let svg = t.svg;
  const colsHeaders = ['n', 'n²', 'n³', '√n'];
  const half = (CW - 6) / 2;
  const rowH = (MB - t.y - 12) / 16;
  for (let blk = 0; blk < 2; blk += 1) {
    const x0 = ML + blk * (half + 6);
    svg += Rc(x0, t.y, half, rowH * 16, { sw: 0.7 }) + Rc(x0, t.y, half, rowH, { fill: '#000', sw: 0 });
    colsHeaders.forEach((h, c) => (svg += T(h, x0 + ((c + 0.5) * half) / 4, t.y + rowH * 0.68, 4.2, { anchor: 'middle', weight: 800, fill: '#fff' })));
    for (let r = 1; r <= 15; r += 1) {
      const k = blk * 15 + r;
      const y = t.y + r * rowH;
      svg += Ln(x0, y, x0 + half, y, 0.25);
      [String(k), String(k * k), String(k * k * k), (Math.sqrt(k)).toFixed(3)].forEach((val, c) => (svg += T(val, x0 + ((c + 0.5) * half) / 4, y + rowH * 0.68, 3.9, { anchor: 'middle', weight: c === 0 ? 800 : 500 })));
    }
    for (let c = 1; c < 4; c += 1) svg += Ln(x0 + (c * half) / 4, t.y + rowH, x0 + (c * half) / 4, t.y + rowH * 16, 0.3);
  }
  svg += T('Square roots are rounded to 3 decimal places.', PW / 2, MB - 1, 3.4, { anchor: 'middle', weight: 500 });
  return [svg];
}

// ---------------------------------------------------------------------------
// Text box sheets: roman numerals, units, formulas, grammar

type TextBox = { head: string; lines: string[] };

function boxes(title: string, subtitle: string | undefined, list: TextBox[], size = 3.9, cols = 2): string[] {
  const gutter = 5;
  const colW = (CW - gutter * (cols - 1)) / cols;
  const lead = size * 1.55;
  const first = pageTitle(title, subtitle);
  const pages: string[] = [];
  let svg = first.svg;
  let heights = new Array<number>(cols).fill(first.y);
  list.forEach((b) => {
    const wrapped = b.lines.flatMap((l) => wrapLines(l, colW - 7, size, 6));
    const h = 8.5 + wrapped.length * lead + 3;
    let c = heights.indexOf(Math.min(...heights));
    if (heights[c] + h > MB) {
      pages.push(svg);
      const t = pageTitle(title, subtitle);
      svg = t.svg;
      heights = new Array<number>(cols).fill(t.y);
      c = 0;
    }
    const x = ML + c * (colW + gutter);
    const y = heights[c];
    svg += Rc(x, y, colW, h - 2.5, { sw: 0.6, r: 1.8 }) + Rc(x, y, colW, 6.8, { fill: '#000', sw: 0, r: 1.8 });
    svg += fitText(b.head, x + 3, y + 4.8, colW - 6, 4, { weight: 800, fill: '#fff', minSize: 2.8 });
    wrapped.forEach((l, i) => (svg += T(l, x + 3.5, y + 12 + i * lead, size, { weight: 500 })));
    heights[c] += h;
  });
  pages.push(svg);
  return pages;
}

function toRoman(k: number) {
  const map: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  for (const [value, sym] of map) {
    while (k >= value) {
      out += sym;
      k -= value;
    }
  }
  return out;
}

export function romanNumerals(): string[] {
  const t = pageTitle('Roman numerals', 'I = 1   V = 5   X = 10   L = 50   C = 100   D = 500   M = 1000');
  let svg = t.svg;
  const cols = 5;
  const cw = CW / cols;
  const rowH = 9.2;
  for (let k = 1; k <= 50; k += 1) {
    const col = Math.floor((k - 1) / 10);
    const row = (k - 1) % 10;
    const x = ML + col * cw;
    const y = t.y + row * rowH;
    svg += Rc(x + 0.5, y, cw - 1, rowH - 0.8, { sw: 0.3 });
    svg += T(String(k), x + 6, y + 6, 4.4, { anchor: 'middle', weight: 800 });
    svg += T(toRoman(k), x + cw - 4, y + 6, 4.6, { anchor: 'end', weight: 600 });
  }
  const y2 = t.y + 10 * rowH + 6;
  svg += T('Bigger numbers', ML, y2, 4.6, { weight: 800 });
  const big = [60, 70, 80, 90, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1500, 2000];
  big.forEach((k, i) => {
    const x = ML + (i % 4) * (CW / 4);
    const y = y2 + 7 + Math.floor(i / 4) * 8;
    svg += T(`${k}`, x, y, 4.4, { weight: 800 }) + T(toRoman(k), x + 22, y, 4.4, { weight: 500 });
  });
  const y3 = y2 + 7 + 4 * 8 + 6;
  svg += T('Rules', ML, y3, 4.6, { weight: 800 });
  [
    '1. A symbol repeated adds up: III = 3, XX = 20. Never repeat V, L or D.',
    '2. A smaller symbol after a bigger one is added: VI = 6, XV = 15.',
    '3. I, X and C can come before a bigger symbol and are then taken away: IV = 4, IX = 9, XL = 40, XC = 90.',
    '4. Use the same symbol at most three times in a row: XXXIX = 39, not XXXVIIII.',
  ].forEach((l, i) => (svg += T(l, ML, y3 + 7 + i * 6.4, 3.9)));
  return [svg];
}

export function unitsChart(): string[] {
  return boxes('Units and conversions', 'Metric system, time and money', [
    { head: 'Length', lines: ['1 cm = 10 mm', '1 m = 100 cm', '1 km = 1000 m', '1 inch = 2.54 cm', '1 foot = 12 inches = 30.48 cm', '1 mile = 1.609 km'] },
    { head: 'Weight (mass)', lines: ['1 g = 1000 mg', '1 kg = 1000 g', '1 quintal = 100 kg', '1 tonne = 1000 kg', '1 kg = 2.2 pounds (about)'] },
    { head: 'Capacity (liquids)', lines: ['1 litre = 1000 ml', '1 kilolitre = 1000 litres', '1 litre = 1000 cm³'] },
    { head: 'Time', lines: ['1 minute = 60 seconds', '1 hour = 60 minutes', '1 day = 24 hours', '1 week = 7 days', '1 year = 12 months = 365 days', 'Leap year = 366 days', '1 decade = 10 years', '1 century = 100 years'] },
    { head: 'Money (India)', lines: ['₹1 = 100 paise', '₹10 = 10 rupees = 1000 paise', '1 lakh = 100,000', '1 crore = 100 lakh = 10,000,000'] },
    { head: 'Area', lines: ['1 m² = 10,000 cm²', '1 hectare = 10,000 m²', '1 acre = 4047 m² (about)', '1 km² = 100 hectares'] },
    { head: 'Temperature', lines: ['Water freezes at 0 °C = 32 °F', 'Water boils at 100 °C = 212 °F', '°F = °C × 9/5 + 32', '°C = (°F − 32) × 5/9'] },
    { head: 'Speed', lines: ['1 m/s = 3.6 km/h', 'Speed = distance ÷ time', 'Distance = speed × time', 'Time = distance ÷ speed'] },
    { head: 'Metric prefixes', lines: ['kilo = 1000', 'hecto = 100', 'deca = 10', 'deci = 1/10', 'centi = 1/100', 'milli = 1/1000'] },
  ], 4.2);
}

export function mathsFormulas(v: Values): string[] {
  const level = str(v, 'level', 'middle');
  const primary: TextBox[] = [
    { head: 'Perimeter', lines: ['Square = 4 × side', 'Rectangle = 2 × (length + breadth)', 'Triangle = sum of three sides', 'Circle (circumference) = 2 × π × r'] },
    { head: 'Area', lines: ['Square = side × side', 'Rectangle = length × breadth', 'Triangle = ½ × base × height', 'Circle = π × r × r', 'Parallelogram = base × height', 'Trapezium = ½ × (a + b) × h'] },
    { head: 'Volume', lines: ['Cube = side × side × side', 'Cuboid = l × b × h', 'Cylinder = π × r² × h', 'Cone = ⅓ × π × r² × h', 'Sphere = 4/3 × π × r³'] },
    { head: 'Fractions and decimals', lines: ['Add fractions: make the bottoms the same, then add the tops.', 'Multiply: top × top, bottom × bottom.', 'Divide: flip the second fraction and multiply.', 'π ≈ 3.14 or 22/7'] },
    { head: 'Percentage', lines: ['Percentage = part ÷ whole × 100', 'Profit = selling price − cost price', 'Loss = cost price − selling price', 'Simple interest = P × R × T ÷ 100'] },
    { head: 'Averages', lines: ['Average = total ÷ number of items', 'Total = average × number of items'] },
  ];
  const middle: TextBox[] = [
    { head: 'Algebraic identities', lines: ['(a + b)² = a² + 2ab + b²', '(a − b)² = a² − 2ab + b²', 'a² − b² = (a + b)(a − b)', '(a + b)³ = a³ + 3a²b + 3ab² + b³', 'a³ + b³ = (a + b)(a² − ab + b²)'] },
    { head: 'Quadratic equation', lines: ['ax² + bx + c = 0', 'x = (−b ± √(b² − 4ac)) ÷ 2a', 'Discriminant D = b² − 4ac', 'Sum of roots = −b/a', 'Product of roots = c/a'] },
    { head: 'Triangle', lines: ['Area = ½ × base × height', 'Pythagoras: a² + b² = c²', 'Angle sum = 180°', 'Equilateral area = √3/4 × a²', "Heron: √(s(s−a)(s−b)(s−c)), s = half the perimeter"] },
    { head: 'Circle', lines: ['Circumference = 2πr', 'Area = πr²', 'Arc length = θ/360 × 2πr', 'Sector area = θ/360 × πr²', 'Diameter = 2 × radius'] },
    { head: 'Surface area and volume', lines: ['Cube: 6a², a³', 'Cuboid: 2(lb + bh + lh), lbh', 'Cylinder: 2πr(r + h), πr²h', 'Cone: πr(r + l), ⅓πr²h', 'Sphere: 4πr², 4/3 πr³', 'Hemisphere: 3πr², 2/3 πr³'] },
    { head: 'Trigonometry', lines: ['sin θ = opposite ÷ hypotenuse', 'cos θ = adjacent ÷ hypotenuse', 'tan θ = opposite ÷ adjacent', 'sin²θ + cos²θ = 1', 'sin 30° = ½, cos 60° = ½', 'sin 45° = cos 45° = 1/√2', 'tan 45° = 1, sin 90° = 1'] },
    { head: 'Coordinate geometry', lines: ['Distance = √((x₂−x₁)² + (y₂−y₁)²)', 'Midpoint = ((x₁+x₂)/2, (y₁+y₂)/2)', 'Slope = (y₂ − y₁) ÷ (x₂ − x₁)', 'Line: y = mx + c'] },
    { head: 'Statistics and interest', lines: ['Mean = sum ÷ count', 'Median = middle value when sorted', 'Mode = most frequent value', 'Compound interest A = P(1 + r/100)ⁿ', 'Simple interest = PRT ÷ 100'] },
  ];
  return boxes(level === 'primary' ? 'Maths formulas · primary' : 'Maths formulas · classes 6 to 10', undefined, level === 'primary' ? primary : middle, 4.1);
}

export function englishGrammar(): string[] {
  return boxes('English grammar cheat sheet', undefined, [
    { head: 'Parts of speech', lines: ['Noun: name of a person, place or thing (Ravi, Delhi, book)', 'Pronoun: takes the place of a noun (he, she, it, they)', 'Verb: an action or state (run, is, eat)', 'Adjective: describes a noun (red, tall)', 'Adverb: describes a verb (quickly, slowly)', 'Preposition: shows position (in, on, under)', 'Conjunction: joins words (and, but, or)', 'Interjection: a feeling (Oh! Wow!)'] },
    { head: 'Simple tenses', lines: ['Present: She plays.', 'Past: She played.', 'Future: She will play.'] },
    { head: 'Continuous tenses', lines: ['Present: She is playing.', 'Past: She was playing.', 'Future: She will be playing.'] },
    { head: 'Perfect tenses', lines: ['Present: She has played.', 'Past: She had played.', 'Future: She will have played.'] },
    { head: 'Articles', lines: ['a: before a consonant sound (a book, a university)', 'an: before a vowel sound (an apple, an hour)', 'the: a particular thing (the sun, the book on the table)'] },
    { head: 'Punctuation', lines: ['. full stop ends a sentence', ', comma is a short pause', '? question mark ends a question', '! shows surprise or strong feeling', "' apostrophe: it's, Ravi's book", '“ ” quotation marks show spoken words', ': colon introduces a list', '; semicolon joins two linked sentences'] },
    { head: 'Singular and plural', lines: ['Add s: book, books', 'Add es after s, x, ch, sh: box, boxes', 'y to ies: baby, babies', 'Irregular: child, children; man, men; mouse, mice; foot, feet'] },
    { head: 'Opposites and tips', lines: ['Opposite: hot – cold, big – small, early – late', 'Every sentence starts with a capital letter.', 'Names of people and places start with a capital letter.', 'Use “is” with one, “are” with many.'] },
  ], 3.9);
}

export { Ci, MR, textWidth, n, num };
