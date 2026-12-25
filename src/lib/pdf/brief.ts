import type { jsPDF } from "jspdf";
import { SITE } from "../site";
import { toWinAnsi } from "./win-ansi";

/**
 * Le brief du client, sur une page A4 claire aux couleurs du jeu. Un seul dessin, deux
 * sorties : à l'écran (canvas, pour l'aperçu) et en PDF (vecteurs et vrai texte, donc
 * sélectionnable). jsPDF et les polices ne se chargent qu'à l'enregistrement.
 */
export type BriefBlock = {
  label: string;
  value: string;
  /** Encadré, en gras. */ strong?: boolean;
};

export type Brief = {
  title: string;
  /** Titre de la seconde page, quand les réponses sont longues. */
  continued: string;
  /** Type de projet. */
  type: string;
  /** Date du jour, écrite dans la langue du visiteur. */
  date: string;
  /** Colonne de gauche, dans l'ordre de lecture. */
  blocks: BriefBlock[];
  /** « Le cadre » : budget, délai, contraintes courtes. */
  frame: { title: string; items: BriefBlock[] };
  steps: Array<{ title: string; detail: string }>;
  author: string;
  role: string;
  subject: string;
  locale: string;
};

const C = {
  paper: "#f6ecd8",
  sand: "#ecdcb9",
  night: "#14223a",
  grey: "#52607a",
  ochre: "#e08a2c",
  gold: "#eab04c",
  rust: "#a5431f",
  teal: "#1f5d64",
  foam: "#7fa9b4",
  white: "#fffaf0",
} as const;

const PAGE = { width: 210, height: 297 } as const;
/** Marges, colonnes et limite basse du texte, en millimètres. */
const LEFT = 16;
const RIGHT = 187;
const FLOOR = 251;
const POINT = 72 / 25.4;

type XY = readonly [number, number];
type Face = "title" | "text" | "bold";
type Align = "left" | "right" | "center";
type Portrait = HTMLCanvasElement;

/** Les gestes communs au canvas et au PDF, en millimètres et en points. */
type Pen = {
  width(text: string, face: Face, size: number): number;
  text(
    text: string,
    x: number,
    y: number,
    face: Face,
    size: number,
    color: string,
    align?: Align,
  ): void;
  shape(points: readonly XY[], color: string): void;
  line(points: readonly XY[], color: string, width: number): void;
  disc(x: number, y: number, r: number, fill: string | null, border?: string, width?: number): void;
  image(image: Portrait, x: number, y: number, w: number, h: number): void;
  link(x: number, y: number, w: number, h: number, url: string): void;
  /** Nouvelle page ; absent à l'écran, où l'aperçu ne montre que la première. */
  page?: () => void;
};

const SCREEN_FONT: Record<Face, string> = {
  title: "400 {size}px Anton, sans-serif",
  text: "500 {size}px Archivo, sans-serif",
  bold: "700 {size}px Archivo, sans-serif",
};

function screenPen(canvas: HTMLCanvasElement, scale: number, fonts: Record<Face, string>): Pen {
  canvas.width = Math.round(PAGE.width * scale);
  canvas.height = Math.round(PAGE.height * scale);
  const c = canvas.getContext("2d")!;
  c.scale(scale, scale);
  const font = (face: Face, size: number) => {
    c.font = fonts[face].replace("{size}", String(size / POINT));
  };
  const trace = (points: readonly XY[]) => {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  };
  return {
    width: (text, face, size) => {
      font(face, size);
      return c.measureText(text).width;
    },
    text: (text, x, y, face, size, color, align = "left") => {
      font(face, size);
      c.fillStyle = color;
      c.textAlign = align;
      c.fillText(text, x, y);
    },
    shape: (points, color) => {
      trace(points);
      c.closePath();
      c.fillStyle = color;
      c.fill();
    },
    line: (points, color, width) => {
      trace(points);
      c.strokeStyle = color;
      c.lineWidth = width;
      c.lineJoin = c.lineCap = "round";
      c.stroke();
    },
    disc: (x, y, r, fill, border, width = 0.4) => {
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      if (fill) {
        c.fillStyle = fill;
        c.fill();
      }
      if (border) {
        c.strokeStyle = border;
        c.lineWidth = width;
        c.stroke();
      }
    },
    image: (image, x, y, w, h) => c.drawImage(image, x, y, w, h),
    link: () => undefined,
  };
}

const PDF_FONT: Record<Face, { name: string; file: string }> = {
  title: { name: "Anton", file: "anton" },
  text: { name: "Archivo", file: "archivo-500" },
  bold: { name: "ArchivoBold", file: "archivo-700" },
};

function pdfPen(doc: jsPDF): Pen {
  const rgb = (hex: string) =>
    [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
  const path = (points: readonly XY[], style: "F" | "S", closed: boolean) => {
    const steps = points.slice(1).map(([x, y], i) => [x - points[i]![0], y - points[i]![1]]);
    doc.lines(steps, points[0]![0], points[0]![1], [1, 1], style, closed);
  };
  const font = (face: Face, size: number) => {
    doc.setFont(PDF_FONT[face].name, "normal");
    doc.setFontSize(size);
  };
  return {
    width: (text, face, size) => {
      font(face, size);
      return doc.getTextWidth(text);
    },
    text: (text, x, y, face, size, color, align = "left") => {
      font(face, size);
      doc.setTextColor(...rgb(color));
      doc.text(text, x, y, { align });
    },
    shape: (points, color) => {
      doc.setFillColor(...rgb(color));
      path(points, "F", true);
    },
    line: (points, color, width) => {
      doc.setDrawColor(...rgb(color));
      doc.setLineWidth(width);
      doc.setLineJoin("round");
      doc.setLineCap("round");
      path(points, "S", false);
    },
    disc: (x, y, r, fill, border, width = 0.4) => {
      if (fill) doc.setFillColor(...rgb(fill));
      if (border) {
        doc.setDrawColor(...rgb(border));
        doc.setLineWidth(width);
      }
      doc.circle(x, y, r, fill && border ? "FD" : border ? "S" : "F");
    },
    image: (image, x, y, w, h) => {
      doc.addImage(image, "PNG", x, y, w, h, undefined, "FAST");
    },
    link: (x, y, w, h, url) => doc.link(x, y, w, h, { url }),
    page: () => {
      doc.addPage();
    },
  };
}

/** Retour à la ligne ; un mot plus long que la colonne est coupé. */
export function wrapText(text: string, width: (text: string) => number, max: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split(/\n+/)) {
    let line = "";
    for (let word of paragraph.trim().split(/\s+/)) {
      while (width(word) > max && word.length > 1) {
        let cut = word.length - 1;
        while (cut > 1 && width(word.slice(0, cut)) > max) cut--;
        if (line) lines.push(line);
        line = "";
        lines.push(word.slice(0, cut));
        word = word.slice(cut);
      }
      const longer = line ? `${line} ${word}` : word;
      if (line && width(longer) > max) {
        lines.push(line);
        line = word;
      } else line = longer;
    }
    if (line) lines.push(line);
  }
  return lines;
}

/** La bande de motifs du jeu : quarts de disque et triangles, une case sur quatre. */
function pattern(pen: Pen, x: number, size: number, count: number) {
  const quarter = (cx: number, cy: number, r: number, from: number): XY[] => [
    [cx, cy],
    ...Array.from({ length: 13 }, (_, i): XY => {
      const a = from + (i * Math.PI) / 24;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    }),
  ];
  for (let i = 0; i < count; i++) {
    const y = i * size;
    const end = y + size;
    const right = x + size;
    const kind = i % 4;
    const square: XY[] = [
      [x, y],
      [right, y],
      [right, end],
      [x, end],
    ];
    pen.shape(square, [C.ochre, C.night, C.paper, C.teal][kind]!);
    if (kind === 0) {
      pen.shape(quarter(x, end, size, -Math.PI / 2), C.night);
      pen.shape(quarter(x, end, size * 0.62, -Math.PI / 2), C.ochre);
    } else if (kind === 1) {
      pen.shape(
        [
          [x, y],
          [right, y],
          [x, end],
        ],
        C.gold,
      );
      pen.shape(
        [
          [right, y + size * 0.4],
          [right, end],
          [x + size * 0.4, end],
        ],
        C.rust,
      );
    } else if (kind === 2) {
      pen.shape(quarter(right, y, size, Math.PI / 2), C.rust);
      pen.shape(quarter(right, y, size * 0.6, Math.PI / 2), C.gold);
    } else {
      pen.shape(
        [
          [x, end],
          [x + size / 2, y + size * 0.3],
          [right, end],
        ],
        C.paper,
      );
      pen.disc(x + size / 2, y + size * 0.3, size * 0.15, C.gold);
    }
  }
}

/** La mer de circuits, en clair : une lame sarcelle et ses pistes. */
function sea(pen: Pen, y: number, w: number) {
  const top: XY[] = [
    [0, y + 5],
    [22, y + 5],
    [27, y],
    [62, y],
    [68, y + 6],
    [96, y + 6],
    [101, y + 1],
    [142, y + 1],
    [148, y + 7],
    [w, y + 7],
  ];
  pen.shape([...top, [w, y + 24], [0, y + 24]], C.teal);
  pen.line(top, C.foam, 0.7);
  const traces: Array<[number, number, number, boolean]> = [
    [4.2, 6, 58, true],
    [8.2, 12, 84, true],
    [12.2, 2, 46, true],
    [4.2, 74, 134, false],
    [8.2, 108, 176, true],
    [12.2, 62, 128, false],
    [16.2, 20, 70, false],
    [16.2, 118, 186, false],
    [4.4, 150, 192, true],
  ];
  for (const [dy, from, to, bent] of traces) {
    const at = y + 5 + dy;
    const middle = (from + to) / 2;
    const line: XY[] = bent
      ? [
          [from, at],
          [middle, at],
          [middle + 2.4, at + 2.4],
          [to, at + 2.4],
        ]
      : [
          [from, at],
          [to, at],
        ];
    pen.line(line, "#5d9aa3", 0.45);
    for (const end of [line[0]!, line[line.length - 1]!]) {
      pen.disc(end[0], end[1], 0.95, C.teal, "#a9cdd1");
    }
  }
}

function footer(pen: Pen, brief: Brief) {
  const y = 262;
  pen.line(
    [
      [LEFT, y - 7],
      [RIGHT, y - 7],
    ],
    C.night,
    0.5,
  );
  brief.steps.forEach((step, i) => {
    const x = LEFT + i * 58;
    pen.disc(x + 4, y + 2.4, 4, C.night);
    pen.text(String(i + 1), x + 4, y + 4.2, "title", 12, C.gold, "center");
    pen.text(step.title, x + 11, y + 1.6, "bold", 9.6, C.night);
    pen.text(step.detail, x + 11, y + 6.2, "text", 8.8, C.grey);
  });
  pen.shape(
    [
      [0, 276],
      [196, 276],
      [196, PAGE.height],
      [0, PAGE.height],
    ],
    C.night,
  );
  pen.text(brief.author, LEFT, 285, "title", 15, C.paper);
  pen.text(brief.role, LEFT, 290.6, "text", 9, "#c9d3e3");
  const whatsapp = `WhatsApp ${SITE.whatsappDisplay}`;
  const first = pen.width(whatsapp, "bold", 10);
  const second = pen.width(SITE.email, "text", 9.6);
  pen.text(whatsapp, RIGHT, 284.6, "bold", 10, C.gold, "right");
  pen.link(RIGHT - first, 280, first, 6, `https://wa.me/${SITE.whatsapp}`);
  pen.text(SITE.email, RIGHT, 290.6, "text", 9.6, C.paper, "right");
  pen.link(RIGHT - second, 286.6, second, 6, `mailto:${SITE.email}`);
}

type Laid = BriefBlock & {
  bold: boolean;
  size: number;
  leading: number;
  lines: string[];
  height: number;
};

function draw(pen: Pen, brief: Brief, portrait: Portrait | null): void {
  const wrap = (text: string, face: Face, size: number, max: number) =>
    wrapText(text, (part) => pen.width(part, face, size), max);

  const columnWidth = 106;
  const frameWidth = 52;
  const frameX = RIGHT - frameWidth;

  const lay = (size: number, width: number): Laid[] =>
    brief.blocks.map((block) => {
      const bold = Boolean(block.strong) && block.value.length < 170;
      const actual = bold ? size + 2.5 : size;
      const leading = actual * 0.49;
      const lines = wrap(
        block.value,
        bold ? "bold" : "text",
        actual,
        block.strong ? width - 10 : width,
      );
      const height = block.strong
        ? lines.length * leading + 14.5 + size * 0.35
        : 6 + lines.length * leading + size * 0.55;
      return { ...block, bold, size: actual, leading, lines, height };
    });
  const layFrame = (size: number) => {
    const actual = Math.min(size, 12.5);
    const items = brief.frame.items.map((item) => {
      const face: Face = item.strong ? "bold" : "text";
      const own = item.strong ? actual : actual - 1;
      return { ...item, face, own, lines: wrap(item.value, face, own, frameWidth - 12) };
    });
    const height = items.reduce((sum, i) => sum + 10.4 + i.lines.length * actual * 0.46, 17);
    return { size: actual, items, height };
  };

  // Peu de texte : il respire en grand. Beaucoup : bandeau et corps se resserrent, puis une
  // seconde page prend la suite. Rien n'est coupé.
  let size = 10.5;
  let banner = 78;
  search: for (const height of [108, 92, 78]) {
    for (const candidate of [15.5, 14, 12.5, 11.5, 10.5]) {
      if (height < 108 && candidate > 12.5) continue;
      size = candidate;
      banner = height;
      const column = lay(size, columnWidth).reduce((sum, block) => sum + block.height, 0);
      if (Math.max(column, layFrame(size).height - 7) + banner + 14 <= FLOOR) break search;
    }
  }
  let column = lay(size, columnWidth);
  const frame = layFrame(size);

  const sheet = () => {
    pen.shape(
      [
        [0, 0],
        [PAGE.width, 0],
        [PAGE.width, PAGE.height],
        [0, PAGE.height],
      ],
      C.paper,
    );
  };
  sheet();

  // Bandeau : sable, soleil, vague, et Cheikh en tenue du projet.
  pen.shape(
    [
      [0, 0],
      [PAGE.width, 0],
      [PAGE.width, banner],
      [0, banner],
    ],
    C.sand,
  );
  const sun = banner * 0.36;
  pen.disc(150, banner * 0.47, sun, C.ochre);
  pen.disc(150, banner * 0.47, sun + 2.4, null, C.ochre, 0.35);
  sea(pen, banner - 20, 196);
  if (portrait) {
    const h = banner * 0.92;
    const w = (h * portrait.width) / portrait.height;
    pen.image(portrait, 150 - w * 0.43, banner - 6 - h, w, h);
  }
  pen.text(SITE.name, LEFT, 17, "title", 17, C.night);
  const brandWidth = pen.width(SITE.name, "title", 17);
  pen.text(brief.date, LEFT + brandWidth + 5, 16.8, "text", 9.5, C.grey);

  let titleSize = 48;
  let titleLines = wrap(brief.title, "title", titleSize, 98);
  const room = banner * (banner > 100 ? 0.44 : 0.29);
  while (
    titleSize > 22 &&
    (titleLines.length > 2 || titleLines.length * titleSize * 0.385 > room)
  ) {
    titleSize -= 1;
    titleLines = wrap(brief.title, "title", titleSize, 98);
  }
  let y = Math.max(banner * 0.23 + titleSize * 0.32, 23 + titleSize * 0.33);
  for (const line of titleLines) {
    pen.text(line, LEFT, y, "title", titleSize, C.night);
    y += titleSize * 0.4;
  }
  pen.text(
    brief.type,
    LEFT,
    y + 9 - titleSize * 0.4,
    "bold",
    brief.type.length > 26 ? 13 : 16,
    C.rust,
  );
  pattern(pen, 196, 14, 22);

  // À droite, le cadre.
  const top = banner + 8;
  const tall = Math.max(frame.height, 60);
  pen.shape(
    [
      [frameX, top],
      [RIGHT - 5, top],
      [RIGHT, top + 5],
      [RIGHT, top + tall],
      [frameX + 5, top + tall],
      [frameX, top + tall - 5],
    ],
    C.gold,
  );
  let right = top + 11;
  pen.text(brief.frame.title, frameX + 6, right, "title", 18, C.night);
  right += 8;
  for (const item of frame.items) {
    pen.text(item.label, frameX + 6, right, "bold", 9.4, "#7a3315");
    right += 5.4;
    for (const line of item.lines) {
      pen.text(line, frameX + 6, right, item.face, item.own, C.night);
      right += frame.size * 0.46;
    }
    right += 5;
  }

  // À gauche, le projet.
  let left = banner + 14;
  let width = columnWidth;
  const write = (block: Laid) => {
    if (block.strong) {
      const z = left - 3.4;
      const h = block.height - size * 0.35 - 1;
      const edge = LEFT + width;
      pen.shape(
        [
          [LEFT, z],
          [edge, z],
          [edge, z + h - 4],
          [edge - 4, z + h],
          [LEFT, z + h],
        ],
        C.white,
      );
      pen.shape(
        [
          [LEFT, z],
          [LEFT + 1.8, z],
          [LEFT + 1.8, z + h],
          [LEFT, z + h],
        ],
        C.ochre,
      );
      pen.text(block.label, LEFT + 6, left + 3.4, "bold", 10, C.rust);
      let line = left + 4.6 + block.leading * 1.02;
      for (const text of block.lines) {
        pen.text(text, LEFT + 6, line, block.bold ? "bold" : "text", block.size, C.night);
        line += block.leading;
      }
    } else {
      pen.text(block.label, LEFT, left, "bold", 10, C.rust);
      let line = left + 1.4 + block.leading * 0.95;
      for (const text of block.lines) {
        pen.text(text, LEFT, line, "text", block.size, C.night);
        line += block.leading;
      }
    }
    left += block.height;
  };
  for (let i = 0; i < column.length; i++) {
    if (left + column[i]!.height > FLOOR) {
      if (!pen.page) break;
      footer(pen, brief);
      pen.page();
      sheet();
      pattern(pen, 196, 14, 22);
      pen.text(SITE.name, LEFT, 17, "title", 17, C.night);
      pen.text(brief.continued, LEFT + brandWidth + 5, 16.8, "text", 9.5, C.grey);
      left = 34;
      width = RIGHT - LEFT;
      size = 11.5;
      column = lay(size, width);
    }
    write(column[i]!);
  }
  footer(pen, brief);
}

/** Nom de fichier : « brief-ceexfolio-awa-ndiaye.pdf ». */
export function briefFileName(prefix: string, name: string): string {
  const slug = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return `${prefix}${slug ? `-${slug}` : ""}.pdf`;
}

/** Une pose d'une planche, découpée pour le bandeau. */
export type PortraitSource = { url: string; columns: number; rows: number; pose: number };

const portraits = new Map<string, Promise<Portrait | null>>();

function loadPortrait({ url, columns, rows, pose }: PortraitSource): Promise<Portrait | null> {
  const key = `${url}#${pose}`;
  let portrait = portraits.get(key);
  if (!portrait) {
    portrait = new Promise((resolve) => {
      const image = new Image();
      image.onload = () => {
        const w = image.width / columns;
        const h = image.height / rows;
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas
          .getContext("2d")
          ?.drawImage(
            image,
            w * (pose % columns),
            h * Math.floor(pose / columns),
            w,
            h,
            0,
            0,
            w,
            h,
          );
        resolve(canvas);
      };
      image.onerror = () => resolve(null);
      image.src = url;
    });
    portraits.set(key, portrait);
  }
  return portrait;
}

/** next/font renomme les polices : le canvas demande leur vrai nom à la page. */
function pageFonts(): Record<Face, string> {
  const style = getComputedStyle(document.documentElement);
  const title = style.getPropertyValue("--font-anton").trim() || "Anton";
  const text = style.getPropertyValue("--font-archivo").trim() || "Archivo";
  return {
    title: SCREEN_FONT.title.replace("Anton", title),
    text: SCREEN_FONT.text.replace("Archivo", text),
    bold: SCREEN_FONT.bold.replace("Archivo", text),
  };
}

/** Dessine l'aperçu ; `scale` : pixels par millimètre. */
export async function previewBrief(
  canvas: HTMLCanvasElement,
  brief: Brief,
  portrait: PortraitSource,
  scale: number,
): Promise<void> {
  const fonts = pageFonts();
  await Promise.all(
    Object.values(fonts).map((font) => document.fonts.load(font.replace("{size}", "20"))),
  ).catch(() => undefined);
  const image = await loadPortrait(portrait);
  draw(screenPen(canvas, scale, fonts), brief, image);
}

async function fontData(file: string): Promise<string> {
  const response = await fetch(`/jeu/polices/${file}.ttf`);
  if (!response.ok) throw new Error(`Police absente : ${file}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(binary);
}

const clean = (block: BriefBlock): BriefBlock => ({ ...block, value: toWinAnsi(block.value) });

export async function saveBrief(
  brief: Brief,
  portrait: PortraitSource,
  fileName: string,
): Promise<void> {
  const [{ jsPDF }, image, ...fonts] = await Promise.all([
    import("jspdf"),
    loadPortrait(portrait),
    ...Object.values(PDF_FONT).map((font) => fontData(font.file)),
  ]);
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  Object.values(PDF_FONT).forEach((font, i) => {
    doc.addFileToVFS(`${font.file}.ttf`, fonts[i] as string);
    doc.addFont(`${font.file}.ttf`, font.name, "normal");
  });
  doc.setProperties({ title: brief.title, author: SITE.name, subject: brief.subject });
  doc.setLanguage(brief.locale === "fr" ? "fr" : "en-US");
  const printable: Brief = {
    ...brief,
    title: toWinAnsi(brief.title),
    continued: toWinAnsi(brief.continued),
    blocks: brief.blocks.map(clean),
    frame: { ...brief.frame, items: brief.frame.items.map(clean) },
  };
  draw(pdfPen(doc), printable, image);
  doc.save(fileName);
}
