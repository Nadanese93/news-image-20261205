// NI05 — "The World — Saturday 5 December 2026" (Build A, picture-led front page)
// Draws the whole 1024x1024 front page from code: no external images, no network,
// fully deterministic (same bytes every run). Node 22+ standard library only.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const W = 1024;
const H = 1024;

// ---------- palette ----------
const NAVY = [14, 42, 71, 255];
const NAVY2 = [18, 38, 62, 255];
const PAPER = [247, 243, 232, 255];
const WHITE = [255, 255, 255, 255];
const INK = [20, 32, 43, 255];
const GREY = [90, 100, 110, 255];
const GOLD = [232, 163, 23, 255];
const RED = [192, 57, 43, 255];
const BLUE = [31, 95, 168, 255];
const TEAL = [14, 124, 123, 255];
const AMBER = [183, 121, 31, 255];
const SLATE = [55, 71, 79, 255];
const PURPLE = [108, 74, 176, 255];
const SKY1 = [18, 38, 62, 255];
const SKY2 = [39, 75, 109, 255];
const SKY3 = [122, 74, 46, 255];
const SKY4 = [217, 138, 43, 255];
const SEA = [11, 61, 102, 255];
const SEA2 = [127, 179, 213, 255];
const SUN = [245, 215, 110, 255];
const SUN2 = [249, 231, 159, 255];
const JET = [235, 238, 240, 255];
const BOAT = [26, 26, 46, 255];
const FLAME = [230, 90, 30, 255];
const FLAME2 = [245, 200, 60, 255];

// ---------- CRC32 + PNG ----------
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(rgba: Uint8Array, w: number, h: number): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc(h * (1 + w * 4));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 4)] = 0;
    raw.set(rgba.subarray(y * w * 4, (y + 1) * w * 4), y * (1 + w * 4) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

// ---------- 5x7 bitmap font (uppercase + digits + punctuation) ----------
const FONT: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '00100', '01000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  ';': ['00000', '01100', '01100', '00000', '01100', '00100', '01000'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  '"': ['01010', '01010', '00000', '00000', '00000', '00000', '00000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
  '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
  '·': ['00000', '00000', '01100', '01100', '00000', '00000', '00000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '+': ['00000', '00100', '00100', '01110', '00100', '00100', '00000'],
  '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
  $: ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
};
function glyph(ch: string): string[] {
  if (ch === '—' || ch === '–') return FONT['-'];
  if (ch === '’' || ch === '‘' || ch === '`') return FONT["'"];
  if (ch === '“' || ch === '”') return FONT['"'];
  return FONT[ch] || FONT[' '];
}

// ---------- canvas ----------
type RGBA = [number, number, number, number];
class Canvas {
  buf: Uint8Array;
  constructor() {
    this.buf = new Uint8Array(W * H * 4);
  }
  set(x: number, y: number, c: RGBA): void {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 4;
    this.buf[i] = c[0];
    this.buf[i + 1] = c[1];
    this.buf[i + 2] = c[2];
    this.buf[i + 3] = c[3];
  }
  rect(x: number, y: number, w: number, h: number, c: RGBA): void {
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(W, Math.ceil(x + w));
    const y1 = Math.min(H, Math.ceil(y + h));
    for (let yy = y0; yy < y1; yy++) {
      for (let xx = x0; xx < x1; xx++) this.set(xx, yy, c);
    }
  }
  hline(x: number, y: number, w: number, c: RGBA): void {
    this.rect(x, y, w, 1, c);
  }
  vline(x: number, y: number, h: number, c: RGBA): void {
    this.rect(x, y, 1, h, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: RGBA, th: number): void {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const steps = Math.max(Math.abs(dx), Math.abs(dy), 1);
    const r = Math.floor(th / 2);
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(x0 + (dx * i) / steps);
      const y = Math.round(y0 + (dy * i) / steps);
      this.rect(x - r, y - r, th, th, c);
    }
  }
  circle(cx: number, cy: number, r: number, c: RGBA): void {
    for (let y = -r; y <= r; y++) {
      const half = Math.floor(Math.sqrt(r * r - y * y));
      for (let x = -half; x <= half; x++) this.set(cx + x, cy + y, c);
    }
  }
  ring(cx: number, cy: number, r: number, th: number, c: RGBA): void {
    for (let a = 0; a < 360; a += 1) {
      const rad = (a * Math.PI) / 180;
      for (let t = 0; t < th; t++) {
        this.set(Math.round(cx + (r - t) * Math.cos(rad)), Math.round(cy + (r - t) * Math.sin(rad)), c);
      }
    }
  }
  // filled polygon (scanline, integer math)
  poly(pts: [number, number][], c: RGBA): void {
    let minY = H;
    let maxY = 0;
    for (const p of pts) {
      minY = Math.min(minY, Math.floor(p[1]));
      maxY = Math.max(maxY, Math.ceil(p[1]));
    }
    for (let y = minY; y <= maxY; y++) {
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
          const x = a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]);
          xs.push(x);
        }
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const x0 = Math.max(0, Math.ceil(xs[k]));
        const x1 = Math.min(W - 1, Math.floor(xs[k + 1]));
        for (let x = x0; x <= x1; x++) this.set(x, y, c);
      }
    }
  }
  // ---------- text ----------
  textWidth(s: string, sc: number): number {
    let w = 0;
    for (const ch of s) w += 6 * sc;
    return s.length > 0 ? w - sc : 0;
  }
  text(x: number, y: number, s: string, sc: number, c: RGBA): void {
    let cx = x;
    for (const ch of s) {
      const g = glyph(ch);
      for (let r = 0; r < 7; r++) {
        for (let col = 0; col < 5; col++) {
          if (g[r][col] === '1') this.rect(cx + col * sc, y + r * sc, sc, sc, c);
        }
      }
      cx += 6 * sc;
    }
  }
  textCenter(cx: number, y: number, s: string, sc: number, c: RGBA): void {
    this.text(cx - Math.floor(this.textWidth(s, sc) / 2), y, s, sc, c);
  }
  textRight(x: number, y: number, s: string, sc: number, c: RGBA): void {
    this.text(x - this.textWidth(s, sc), y, s, sc, c);
  }
  wrap(s: string, maxW: number, sc: number): string[] {
    const words = s.split(' ');
    const lines: string[] = [];
    let cur = '';
    for (const w of words) {
      const t = cur === '' ? w : cur + ' ' + w;
      if (this.textWidth(t, sc) <= maxW) {
        cur = t;
      } else {
        if (cur !== '') lines.push(cur);
        cur = w;
      }
    }
    if (cur !== '') lines.push(cur);
    return lines;
  }
}

// ---------- verified stories (5 Dec 2026, all checked against primary sources) ----------
// LEAD: F-16 down near Strait of Hormuz, pilot rescued by drone boat, Trump "in great
//   shape" — WSJ/AP/CNN/Reuters. Crashed Fri 4 Dec US time; rescue confirmed, first
//   reported 5 Dec in Asia/Europe (Reuters 05 Dec 07:30, Xinhua 09:11).
// PANELS: Ukraine peace envoys to Moscow + Dublin (Nexus Europa 5 Dec 02:00 UTC; joint
//   US/E5/NATO/EU/Ukraine statement 4 Dec; Abu Dhabi talks ended, no breakthrough) ·
//   Reko Diq hostages, incl. foreigners (Reuters/CNN, early Sat 5 Dec; BLF claimed) ·
//   Papua riots 64 dead, 11,111 displaced (police, Fri 4 Dec) · Fort Hood firing squad
//   Sat 5 Dec 1pm CT, Supreme Court refused halt Fri (first US military execution
//   since 1961) · Lagarde to chair WEF (board voted Fri 4 Dec, Geneva; starts Mar 2027) ·
//   Bolton sentenced 6 months + $2.25m fine (Greenbelt MD, Fri 4 Dec).
// ALSO TODAY: Abby Choi — 3 guilty, life (Hong Kong, Fri 4 Dec; judge: "slaughter") ·
//   Tunisia boat sinks, 23 dead incl. 4 children (Reuters, Fri 4 Dec) · China tunnel
//   fire, 26 dead, Jikeng Tunnel Fujian (CCTV, toll confirmed Sat 5 Dec) · Madagascar
//   arrest warrant for ex-president Rajoelina (Reuters, Fri 4 Dec 17:44 UTC) · Huang:
//   "I don't recall" 200+ times, transcript out Fri night (AP, 5 Dec); Intel hearing
//   10 Dec · Ceuta: police say 62 "spies" identified (Euronews, 4 Dec 21:51 UK) ·
//   EU scrap export curbs, proposal due 15 Dec (Politico draft, 5 Dec 06:29 GMT briefing) ·
//   UK+France: fake Burnham-Macron call a "new low" (joint statement, Fri 4 Dec) ·
//   ICE officer shoots man in San Antonio, critical (Reuters/AP, Fri 4 Dec).
// DROPPED after verification: Gonzalez returns to Venezuela (returned Thu 3 Dec, not
//   5 Dec) · Trump "no Iran deal" (said 1 Dec) · FAA ground stop (13 Nov, stale).
// CORRECTED: Fort Hood execution is Sat 5 Dec 13:00 CT — the brief said 6 Dec (wrong).
//   5 Dec 2026 is a SATURDAY (verified via `date -d 2026-12-05`); the brief said Friday.

type Panel = { tag: string; head: string; sub: string; color: RGBA; icon: string };
const PANELS: Panel[] = [
  { tag: 'UKRAINE', head: 'PEACE ENVOYS TO MOSCOW', sub: 'ABU DHABI TALKS END', color: BLUE, icon: 'flag' },
  { tag: 'PAKISTAN', head: 'HOSTAGES AT REKO DIQ', sub: 'RESCUE OP UNDER WAY', color: AMBER, icon: 'mountain' },
  { tag: 'PAPUA', head: '64 DEAD IN PAPUA RIOTS', sub: '11,111 DISPLACED', color: RED, icon: 'flame' },
  { tag: 'FORT HOOD', head: 'FIRING SQUAD AT 1PM', sub: 'FIRST IN 65 YEARS', color: SLATE, icon: 'court' },
  { tag: 'DAVOS', head: 'LAGARDE TO LEAD DAVOS', sub: 'WEF PICKS ECB CHIEF', color: TEAL, icon: 'globe' },
  { tag: 'WASHINGTON', head: 'BOLTON GETS 6 MONTHS', sub: '$2.25M FINE', color: PURPLE, icon: 'bars' },
];
type Mini = { head: string; color: RGBA; icon: string };
const MINIS: Mini[] = [
  { head: "ABBY CHOI: 3 GET LIFE", color: RED, icon: 'gavel' },
  { head: 'TUNISIA BOAT: 23 DEAD', color: BLUE, icon: 'boat' },
  { head: 'CHINA TUNNEL FIRE: 26', color: FLAME, icon: 'flame' },
  { head: 'MADAGASCAR WARRANT', color: PURPLE, icon: 'doc' },
  { head: "HUANG: 'DON'T RECALL'", color: TEAL, icon: 'quote' },
  { head: "CEUTA: 62 'SPIES'", color: SLATE, icon: 'mag' },
  { head: 'EU SCRAP EXPORT CURBS', color: AMBER, icon: 'bars3' },
  { head: "FAKE CALL 'NEW LOW'", color: RED, icon: 'phone' },
  { head: 'ICE SHOOTING IN TEXAS', color: SLATE, icon: 'shield' },
];

// ---------- icons (drawn with primitives, inside a box at ox,oy of size s) ----------
function drawIcon(cv: Canvas, kind: string, ox: number, oy: number, s: number, c: RGBA): void {
  const u = s / 48; // unit scale (icons designed on a 48 grid)
  const X = (v: number): number => Math.round(ox + v * u);
  const Y = (v: number): number => Math.round(oy + v * u);
  if (kind === 'flag') {
    cv.rect(ox, Y(6), s, Math.round(18 * u), BLUE);
    cv.rect(ox, Y(24), s, Math.round(18 * u), GOLD);
    cv.rect(ox, Y(6), s, Math.round(36 * u), INK); // placeholder, overwritten below
    cv.rect(X(1), Y(7), s - 2, Math.round(16 * u), BLUE);
    cv.rect(X(1), Y(24), s - 2, Math.round(16 * u), GOLD);
  } else if (kind === 'mountain') {
    cv.poly([[X(4), Y(44)], [X(24), Y(8)], [X(44), Y(44)]], c);
    cv.poly([[X(19), Y(18)], [X(24), Y(8)], [X(29), Y(18)], [X(25), Y(21)], [X(22), Y(21)]], WHITE);
    cv.line(X(24), Y(8), X(24), Y(2), RED, 2);
    cv.poly([[X(24), Y(2)], [X(34), Y(5)], [X(24), Y(8)]], RED);
  } else if (kind === 'flame') {
    cv.poly([[X(24), Y(4)], [X(38), Y(22)], [X(42), Y(34)], [X(24), Y(46)], [X(6), Y(34)], [X(10), Y(22)]], FLAME);
    cv.poly([[X(24), Y(22)], [X(32), Y(32)], [X(24), Y(42)], [X(16), Y(32)]], FLAME2);
  } else if (kind === 'court') {
    cv.poly([[X(4), Y(20)], [X(24), Y(6)], [X(44), Y(20)]], c);
    cv.rect(X(9), Y(22), Math.round(4 * u), Math.round(18 * u), c);
    cv.rect(X(22), Y(22), Math.round(4 * u), Math.round(18 * u), c);
    cv.rect(X(35), Y(22), Math.round(4 * u), Math.round(18 * u), c);
    cv.rect(X(4), Y(42), Math.round(40 * u), Math.round(4 * u), c);
  } else if (kind === 'globe') {
    cv.ring(X(24), Y(24), Math.round(19 * u), Math.max(2, Math.round(3 * u)), c);
    cv.vline(X(24), Y(6), Math.round(36 * u), c);
    cv.hline(X(6), Y(24), Math.round(36 * u), c);
    cv.line(X(10), Y(12), X(38), Y(12), c, Math.max(1, Math.round(2 * u)));
    cv.line(X(10), Y(36), X(38), Y(36), c, Math.max(1, Math.round(2 * u)));
  } else if (kind === 'bars') {
    cv.rect(X(4), Y(6), Math.round(40 * u), Math.round(4 * u), c);
    cv.rect(X(4), Y(38), Math.round(40 * u), Math.round(4 * u), c);
    for (let i = 0; i < 4; i++) cv.rect(X(8 + i * 10), Y(10), Math.round(4 * u), Math.round(28 * u), c);
  } else if (kind === 'gavel') {
    cv.rect(X(8), Y(10), Math.round(26 * u), Math.round(12 * u), c);
    cv.line(X(30), Y(22), X(42), Y(40), c, Math.max(2, Math.round(4 * u)));
    cv.rect(X(4), Y(40), Math.round(20 * u), Math.round(4 * u), c);
  } else if (kind === 'boat') {
    cv.poly([[X(6), Y(26)], [X(42), Y(26)], [X(36), Y(38)], [X(12), Y(38)]], c);
    cv.line(X(24), Y(26), X(24), Y(10), c, 2);
    cv.poly([[X(24), Y(10)], [X(34), Y(14)], [X(24), Y(18)]], RED);
    cv.line(X(4), Y(44), X(16), Y(44), SEA2, 2);
    cv.line(X(30), Y(44), X(44), Y(44), SEA2, 2);
  } else if (kind === 'doc') {
    cv.rect(X(10), Y(4), Math.round(28 * u), Math.round(40 * u), WHITE);
    cv.rect(X(10), Y(4), Math.round(28 * u), Math.round(40 * u), c);
    cv.rect(X(13), Y(7), Math.round(22 * u), Math.round(34 * u), WHITE);
    cv.hline(X(15), Y(12), Math.round(18 * u), GREY);
    cv.hline(X(15), Y(18), Math.round(18 * u), GREY);
    cv.hline(X(15), Y(24), Math.round(12 * u), GREY);
    cv.circle(X(30), Y(36), Math.round(6 * u), RED);
  } else if (kind === 'quote') {
    cv.rect(X(6), Y(8), Math.round(36 * u), Math.round(26 * u), c);
    cv.poly([[X(12), Y(34)], [X(20), Y(34)], [X(12), Y(42)]], c);
    cv.text(X(16), Y(13), '?', 2, WHITE);
  } else if (kind === 'mag') {
    cv.ring(X(20), Y(20), Math.round(13 * u), Math.max(2, Math.round(3 * u)), c);
    cv.line(X(30), Y(30), X(42), Y(42), c, Math.max(2, Math.round(4 * u)));
  } else if (kind === 'bars3') {
    cv.rect(X(6), Y(32), Math.round(36 * u), Math.round(6 * u), c);
    cv.rect(X(10), Y(22), Math.round(28 * u), Math.round(6 * u), c);
    cv.rect(X(14), Y(12), Math.round(20 * u), Math.round(6 * u), c);
  } else if (kind === 'phone') {
    cv.rect(X(14), Y(4), Math.round(20 * u), Math.round(36 * u), c);
    cv.rect(X(17), Y(7), Math.round(14 * u), Math.round(26 * u), WHITE);
    cv.line(X(19), Y(12), X(29), Y(28), RED, 2);
    cv.line(X(29), Y(12), X(19), Y(28), RED, 2);
  } else if (kind === 'shield') {
    cv.poly([[X(10), Y(6)], [X(38), Y(6)], [X(38), Y(24)], [X(24), Y(44)], [X(10), Y(24)]], c);
    cv.circle(X(24), Y(20), Math.round(5 * u), WHITE);
  }
}

// ---------- layout ----------
function drawPage(cv: Canvas): void {
  cv.rect(0, 0, W, H, PAPER);
  // outer frame
  cv.rect(0, 0, W, 4, NAVY);
  cv.rect(0, H - 4, W, 4, NAVY);
  cv.rect(0, 0, 4, H, NAVY);
  cv.rect(W - 4, 0, 4, H, NAVY);

  // ---- masthead ----
  cv.rect(0, 0, W, 124, NAVY);
  cv.text(32, 16, 'THE WORLD', 9, WHITE);
  cv.text(32, 84, 'SATURDAY 5 DECEMBER 2026', 5, WHITE);
  cv.rect(32, 116, 960, 4, GOLD);

  // ---- lead illustration (x32-992, y124-332) ----
  cv.rect(32, 124, 960, 42, SKY1);
  cv.rect(32, 166, 960, 42, SKY2);
  cv.rect(32, 208, 960, 42, SKY3);
  cv.rect(32, 250, 960, 22, SKY4);
  cv.rect(32, 272, 960, 60, SEA);
  // sun
  cv.circle(830, 215, 44, SUN2);
  cv.circle(830, 215, 34, SUN);
  // clouds
  const cloud: RGBA = [232, 228, 216, 255];
  cv.circle(170, 158, 16, cloud);
  cv.circle(195, 152, 20, cloud);
  cv.circle(222, 160, 15, cloud);
  cv.circle(560, 148, 14, cloud);
  cv.circle(580, 142, 18, cloud);
  cv.circle(604, 150, 13, cloud);
  // waves
  cv.hline(60, 292, 120, SEA2);
  cv.hline(300, 306, 140, SEA2);
  cv.hline(520, 296, 120, SEA2);
  cv.hline(840, 310, 120, SEA2);
  cv.hline(150, 322, 100, SEA2);
  cv.hline(430, 322, 140, SEA2);
  // jet (banking down, nose right) + tail fin
  cv.poly([[470, 218], [410, 196], [330, 182], [312, 196], [332, 208], [368, 244], [420, 236], [452, 226]], JET);
  cv.poly([[342, 184], [354, 162], [368, 182]], JET);
  cv.poly([[425, 202], [445, 206], [440, 212], [424, 208]], NAVY2);
  cv.line(290, 190, 250, 186, WHITE, 2);
  cv.line(286, 205, 246, 202, WHITE, 2);
  cv.line(300, 220, 262, 218, WHITE, 2);
  // parachute + pilot above the drone boat
  for (let dy = -20; dy <= 0; dy++) {
    const half = Math.floor(Math.sqrt(400 - dy * dy));
    cv.hline(640 - half, 196 + dy, half * 2, SUN);
  }
  cv.line(622, 196, 640, 232, INK, 2);
  cv.line(658, 196, 640, 232, INK, 2);
  cv.circle(640, 236, 4, INK);
  // drone boat
  cv.poly([[700, 302], [790, 302], [778, 318], [712, 318]], BOAT);
  cv.vline(745, 282, 20, WHITE);
  cv.poly([[745, 282], [760, 286], [745, 290]], GOLD);
  cv.hline(688, 320, 18, SEA2);
  cv.hline(786, 320, 18, SEA2);
  // gold frame around the illustration
  cv.rect(32, 124, 960, 3, GOLD);
  cv.rect(32, 329, 960, 3, GOLD);
  cv.rect(32, 124, 3, 208, GOLD);
  cv.rect(989, 124, 3, 208, GOLD);

  // ---- lead headline + subline ----
  cv.text(32, 342, 'F-16 DOWN IN THE STRAIT', 6, INK);
  cv.text(32, 392, "PILOT RESCUED BY DRONE BOAT · TRUMP: 'IN GREAT SHAPE'", 3, RED);
  cv.rect(32, 424, 960, 3, NAVY);

  // ---- story panels (3 x 2) ----
  const colX = [32, 356, 680];
  const rowY = [436, 608];
  for (let i = 0; i < 6; i++) {
    const p = PANELS[i];
    const x = colX[i % 3];
    const y = rowY[Math.floor(i / 3)];
    cv.rect(x, y, 312, 164, WHITE);
    cv.rect(x, y, 312, 8, p.color);
    cv.rect(x, y + 164 - 3, 312, 3, p.color);
    drawIcon(cv, p.icon, x + 14, y + 20, 48, p.color);
    cv.text(x + 72, y + 26, p.tag, 2, p.color);
    const lines = cv.wrap(p.head, 284, 3);
    for (let li = 0; li < Math.min(2, lines.length); li++) {
      cv.text(x + 14, y + 78 + li * 26, lines[li], 3, INK);
    }
    cv.text(x + 14, y + 136, p.sub, 2, GREY);
  }

  // ---- also today ----
  cv.text(32, 784, 'ALSO TODAY', 3, INK);
  cv.rect(32, 808, 960, 3, GOLD);
  const miniX = [32, 356, 680];
  const miniY = [816, 858, 900];
  for (let i = 0; i < 9; i++) {
    const m = MINIS[i];
    const x = miniX[i % 3];
    const y = miniY[Math.floor(i / 3)];
    cv.rect(x, y, 312, 36, WHITE);
    cv.rect(x, y, 6, 36, m.color);
    drawIcon(cv, m.icon, x + 12, y + 6, 24, m.color);
    cv.text(x + 44, y + 11, m.head, 2, INK);
  }

  // ---- date check strip ----
  cv.rect(32, 946, 960, 72, NAVY);
  const dc = [
    'DATE CHECK — ALL 16 STORIES FIRST REPORTED 5 DEC 2026 OR LATE FRI 4 DEC (US).',
    '5 DEC: F-16 RESCUE · REKO DIQ · CHINA TOLL · HUANG TRANSCRIPT.',
    'FRI 4 DEC: BOLTON · LAGARDE · PAPUA TOLL · CHOI VERDICTS · TUNISIA BOAT ·',
    'RAJOELINA WARRANT · ICE SHOOTING · FORT HOOD RULING · FAKE-CALL DENIAL.',
  ];
  for (let i = 0; i < dc.length; i++) cv.text(48, 952 + i * 16, dc[i], 2, WHITE);
}

// ---------- main ----------
function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
  mkdirSync(outDir, { recursive: true });
  const cv = new Canvas();
  drawPage(cv);
  const png = encodePNG(cv.buf, W, H);
  writeFileSync(join(outDir, 'entry.png'), png);
}

main();
