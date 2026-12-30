/** The pages the hero prints, drawn at 1000 x 1414 in black on white like a real thermal print. */
import peacock from '@/assets/tattoos/flash/mehndi-peacock.png';

export const PAPERS = [
  { id: 'certificate', label: 'Certificate' },
  { id: 'poster', label: 'Shop poster' },
  { id: 'stencil', label: 'Stencil' },
  { id: 'worksheet', label: 'Worksheet' },
] as const;
export type PaperId = (typeof PAPERS)[number]['id'];

export const W = 1000;
export const H = 1414;
const FONT = 'Switzer, sans-serif';

export const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((done, fail) => {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = fail;
    img.src = src;
  });

export async function drawPaper(id: PaperId): Promise<HTMLCanvasElement> {
  await Promise.all([400, 500, 700, 900].map((w) => document.fonts.load(`${w} 40px Switzer`))).catch(() => undefined);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#fff';
  c.fillRect(0, 0, W, H);
  c.fillStyle = c.strokeStyle = '#111';
  c.textAlign = 'center';
  const text = (s: string, x: number, y: number, size: number, weight = 500, spacing = 0) => {
    c.font = `${weight} ${size}px ${FONT}`;
    c.letterSpacing = `${spacing}px`;
    c.fillText(s, x, y);
  };
  const line = (x1: number, y1: number, x2: number, y2: number, w = 2) => {
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
  };

  if (id === 'certificate') {
    c.lineWidth = 10;
    c.strokeRect(48, 48, W - 96, H - 96);
    c.lineWidth = 2;
    c.strokeRect(70, 70, W - 140, H - 140);
    // Rosettes in the corners and a seal, drawn with rotated ellipses.
    const rosette = (x: number, y: number, r: number, n: number) => {
      c.lineWidth = 1.6;
      for (let i = 0; i < n; i++) {
        c.beginPath();
        c.ellipse(x, y, r, r * 0.36, (i / n) * Math.PI, 0, Math.PI * 2);
        c.stroke();
      }
    };
    [[130, 130], [W - 130, 130], [130, H - 130], [W - 130, H - 130]].forEach(([x, y]) => rosette(x, y, 46, 10));
    text('CERTIFICATE', W / 2 + 7, 330, 96, 700, 14);
    text('of appreciation', W / 2, 392, 40);
    text('This is presented to', W / 2, 560, 34);
    text('Ananya Sharma', W / 2, 690, 104, 700, -3);
    line(180, 730, W - 180, 730, 2);
    text('for outstanding service to the community', W / 2, 806, 34);
    text('at the annual neighbourhood camp.', W / 2, 856, 34);
    rosette(W / 2, 1050, 92, 24);
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(W / 2, 1050, 40, 0, 7);
    c.fill();
    c.fillStyle = '#111';
    text('2026', W / 2, 1061, 30, 700);
    line(150, 1220, 390, 1220);
    line(W - 390, 1220, W - 150, 1220);
    text('Date', 270, 1258, 26);
    text('Organiser', W - 270, 1258, 26);
  } else if (id === 'poster') {
    c.fillRect(0, 0, W, 470);
    c.fillStyle = '#fff';
    text('FRESH', W / 2, 225, 210, 900, -6);
    text('TODAY', W / 2, 405, 210, 900, -6);
    c.fillStyle = '#111';
    text('Alphonso mangoes', W / 2, 610, 84, 700, -2);
    text('one dozen', W / 2, 680, 48);
    text('₹499', W / 2, 1040, 370, 900, -16);
    line(80, 1130, W - 80, 1130, 6);
    text('Limited stock. Ask at the counter.', W / 2, 1220, 46);
    text('OPEN 9 TO 9', W / 2, 1320, 56, 700, 4);
  } else if (id === 'stencil') {
    const art = await loadImage(peacock);
    c.drawImage(art, 40, 220, 920, 920);
    text('Stencil 01', W / 2, 150, 44, 700);
    line(80, 1230, W - 80, 1230);
    c.textAlign = 'left';
    text('Actual size, full A4', 80, 1296, 34);
    c.textAlign = 'right';
    text('216 mm', W - 80, 1296, 34, 700);
  } else {
    c.textAlign = 'left';
    text('Name', 80, 140, 38);
    line(200, 146, 620, 146);
    text('Trace the letters', 80, 280, 76, 700, -2);
    c.textAlign = 'center';
    ['Aa', 'Bb', 'Cc', 'Dd'].forEach((pair, row) => {
      const y = 540 + row * 235;
      line(80, y, W - 80, y, 2);
      line(80, y - 142, W - 80, y - 142, 2);
      c.setLineDash([10, 12]);
      line(80, y - 71, W - 80, y - 71, 1.5);
      text(pair, 180, y, 190, 700);
      c.font = `500 190px ${FONT}`;
      c.lineWidth = 3;
      c.setLineDash([9, 9]);
      [430, 640, 850].forEach((x) => c.strokeText(pair, x, y));
      c.setLineDash([]);
    });
  }
  return canvas;
}
