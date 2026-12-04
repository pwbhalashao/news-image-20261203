// News-image entry for make.fun: "Sum up 3 December's world news in one image".
// Draws the infographic in code: an own small PNG encoder (node:zlib), an own
// 5x7 bitmap font, and a clean 2x3 grid. Node 22, standard library only.
// No network, no clock, no randomness: two runs write byte-identical PNGs.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// ---------------------------------------------------------------- PNG encoding

type Rgb = [number, number, number];

const CRC_TABLE: number[] = (() => {
  const table: number[] = [];
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table.push(c >>> 0);
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 0);
  return Buffer.concat([head, data, crc]);
}

function encodePng(width: number, height: number, rgb: Buffer): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type 2: RGB
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace
  // One filter byte (0 = none) per scanline, then the row's RGB bytes.
  const raw = Buffer.alloc(height * (1 + width * 3));
  for (let y = 0; y < height; y += 1) {
    rgb.copy(raw, y * (1 + width * 3) + 1, y * width * 3, (y + 1) * width * 3);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- 5x7 bitmap font
// Each glyph is 7 rows of 5 bits, written as strings, '1' = ink. Designed here
// from scratch: blocky capitals and digits that stay readable when scaled up.

const GLYPHS: Record<string, string[]> = {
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
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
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
  '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  '\u2022': ['00000', '00000', '01100', '01100', '01100', '00000', '00000'],
  $: ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
};

const BLANK: string[] = ['00000', '00000', '00000', '00000', '00000', '00000', '00000'];

function glyphRows(ch: string): string[] {
  const upper = ch.toUpperCase();
  return GLYPHS[upper] ?? GLYPHS[ch] ?? BLANK;
}

// ---------------------------------------------------------------- canvas

const CHAR_W = 5;
const CHAR_H = 7;
const CHAR_ADVANCE = 6; // 5 pixels of glyph + 1 of spacing, times the scale

class Canvas {
  readonly width: number;
  readonly height: number;
  private readonly data: Buffer;

  constructor(width: number, height: number, bg: Rgb) {
    this.width = width;
    this.height = height;
    this.data = Buffer.alloc(width * height * 3);
    this.fillRect(0, 0, width, height, bg);
  }

  pixels(): Buffer {
    return this.data;
  }

  fillRect(x: number, y: number, w: number, h: number, color: Rgb): void {
    const x0 = Math.max(0, x);
    const y0 = Math.max(0, y);
    const x1 = Math.min(this.width, x + w);
    const y1 = Math.min(this.height, y + h);
    for (let py = y0; py < y1; py += 1) {
      for (let px = x0; px < x1; px += 1) {
        const at = (py * this.width + px) * 3;
        this.data[at] = color[0];
        this.data[at + 1] = color[1];
        this.data[at + 2] = color[2];
      }
    }
  }

  textWidth(text: string, scale: number): number {
    if (text.length === 0) return 0;
    return text.length * CHAR_ADVANCE * scale - scale;
  }

  drawText(x: number, y: number, text: string, scale: number, color: Rgb): void {
    let cx = x;
    for (const ch of text) {
      const rows = glyphRows(ch);
      for (let r = 0; r < CHAR_H; r += 1) {
        const row = rows[r]!;
        for (let c = 0; c < CHAR_W; c += 1) {
          if (row[c] === '1') {
            this.fillRect(cx + c * scale, y + r * scale, scale, scale, color);
          }
        }
      }
      cx += CHAR_ADVANCE * scale;
    }
  }

  drawTextCentered(cx: number, y: number, text: string, scale: number, color: Rgb): void {
    this.drawText(cx - Math.floor(this.textWidth(text, scale) / 2), y, text, scale, color);
  }

  wrapText(text: string, maxWidth: number, scale: number): string[] {
    const words = text.split(' ');
    const lines: string[] = [];
    let line = '';
    for (const word of words) {
      const next = line === '' ? word : `${line} ${word}`;
      if (this.textWidth(next, scale) <= maxWidth) {
        line = next;
      } else {
        if (line !== '') lines.push(line);
        line = word;
      }
    }
    if (line !== '') lines.push(line);
    return lines;
  }

  drawWrapped(x: number, y: number, text: string, scale: number, maxWidth: number, color: Rgb, lineHeight: number): void {
    const lines = this.wrapText(text, maxWidth, scale);
    lines.forEach((line, i) => this.drawText(x, y + i * lineHeight, line, scale, color));
  }
}

// ---------------------------------------------------------------- the day's news
// Six stories from Thursday 3 December 2026, each verified against a real
// source before it was put on the image:
//  1. Hormuz tanker mine - Reuters, via Just Security Early Edition 3 Dec 2026
//  2. Kyiv mall strike - BBC / Reuters, via Just Security Early Edition
//  3. Eisenkot / Netanyahu - Reuters, via Just Security Early Edition
//  4. El Nino record - UN World Meteorological Organization, via BBC
//  5. Nepal flood toll - BBC / AP, via Just Security Early Edition
//  6. Bitcoin slide - Investopedia, 3 Dec 2026 (CoinDesk)

interface Story {
  kicker: string;
  headline: string;
  label: string;
  accent: Rgb;
}

const STORIES: Story[] = [
  {
    kicker: 'MIDDLE EAST',
    headline: 'TANKER HITS MINE IN HORMUZ STRAIT',
    label: 'IRGC: BLAST ON SOUTHERN EXIT ROUTE',
    accent: [192, 57, 43],
  },
  {
    kicker: 'UKRAINE',
    headline: 'RUSSIAN STRIKE HITS KYIV MALL',
    label: 'MAYOR: 4 KILLED IN OBOLON DISTRICT',
    accent: [37, 99, 235],
  },
  {
    kicker: 'ISRAEL',
    headline: 'EISENKOT NEARS OUSTING NETANYAHU',
    label: 'ALLIES DEFY BENNETT, BACK COALITION',
    accent: [14, 116, 144],
  },
  {
    kicker: 'CLIMATE',
    headline: 'STRONGEST EL NINO SINCE THE 1950S',
    label: 'UN WEATHER AGENCY CONFIRMS RECORD',
    accent: [217, 119, 6],
  },
  {
    kicker: 'NEPAL',
    headline: 'NEPAL FLOOD TOLL RISES TO 5,366',
    label: '4,000 MISSING DECLARED DEAD',
    accent: [21, 128, 61],
  },
  {
    kicker: 'MARKETS',
    headline: 'BITCOIN SINKS 14% TO $52,000',
    label: 'FALL FOLLOWS NSA ENCRYPTION WARNING',
    accent: [124, 58, 237],
  },
];

// ---------------------------------------------------------------- layout

const W = 1024;
const H = 1024;
const PAPER: Rgb = [245, 241, 232];
const INK: Rgb = [20, 32, 46];
const NAVY: Rgb = [16, 38, 63];
const GOLD: Rgb = [217, 164, 65];
const CELL_BG: Rgb = [255, 255, 255];
const CELL_BORDER: Rgb = [216, 210, 196];
const RULE: Rgb = [227, 221, 207];
const LABEL_GREY: Rgb = [90, 100, 112];

function fitHeadline(cv: Canvas, text: string, maxWidth: number): { scale: number; lines: string[] } {
  const big = cv.wrapText(text, maxWidth, 5);
  if (big.length <= 2) return { scale: 5, lines: big };
  return { scale: 4, lines: cv.wrapText(text, maxWidth, 4) };
}

function drawStory(cv: Canvas, story: Story, index: number, x: number, y: number, w: number, h: number): void {
  const pad = 22;
  const inner = w - pad * 2;
  cv.fillRect(x, y, w, h, CELL_BORDER);
  cv.fillRect(x + 1, y + 1, w - 2, h - 2, CELL_BG);
  cv.fillRect(x + 1, y + 1, w - 2, 10, story.accent);
  const num = String(index + 1).padStart(2, '0');
  cv.drawText(x + w - pad - cv.textWidth(num, 4), y + 26, num, 4, story.accent);
  cv.drawText(x + pad, y + 30, story.kicker, 3, story.accent);
  const head = fitHeadline(cv, story.headline, inner);
  const lineHeight = head.scale * CHAR_H + 8;
  const blockH = head.lines.length * head.scale * CHAR_H + (head.lines.length - 1) * 8;
  // Centre the headline block between the kicker and the rule.
  const headY = y + 56 + Math.floor((192 - 56 - blockH) / 2);
  head.lines.forEach((line, i) => {
    cv.drawText(x + pad, headY + i * lineHeight, line, head.scale, INK);
  });
  cv.fillRect(x + pad, y + 192, inner, 2, RULE);
  cv.drawWrapped(x + pad, y + 202, story.label, 3, inner, LABEL_GREY, 26);
}

function draw(): Buffer {
  const cv = new Canvas(W, H, PAPER);
  // Date banner.
  cv.fillRect(28, 28, 968, 150, NAVY);
  cv.drawTextCentered(512, 52, '3 DECEMBER 2026', 8, [255, 255, 255]);
  cv.fillRect(132, 128, 760, 4, GOLD);
  cv.drawTextCentered(512, 142, 'THURSDAY \u2022 WORLD NEWS IN ONE IMAGE', 3, GOLD);
  // Six stories, two columns by three rows.
  const colW = 476;
  const rowH = 256;
  STORIES.forEach((story, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    drawStory(cv, story, i, 28 + col * (colW + 16), 196 + row * (rowH + 16), colW, rowH);
  });
  return encodePng(W, H, cv.pixels());
}

// ---------------------------------------------------------------- run

const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'entry.png'), draw());
