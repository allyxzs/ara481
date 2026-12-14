// ARA 481 · Contraste — núcleo de cor.
// WCAG 2.1 (luminância relativa e razão de contraste), simulação de
// daltonismo pelas matrizes de Machado, Oliveira & Fernandes (2009,
// severidade 1.0) e ajuste mínimo de luminosidade em HSL.
// Tudo local, determinístico e sem dependências.

export interface Cor {
  r: number; // 0–255
  g: number;
  b: number;
}

export interface Hsl {
  h: number; // 0–360
  s: number; // 0–1
  l: number; // 0–1
}

const NOMES: Record<string, string> = {
  preto: "#000000", branco: "#FFFFFF", vermelho: "#FF0000",
  verde: "#008000", azul: "#0000FF", amarelo: "#FFFF00",
  laranja: "#FFA500", roxo: "#800080", rosa: "#FFC0CB",
  cinza: "#808080", marrom: "#A52A2A", ciano: "#00FFFF",
  magenta: "#FF00FF", black: "#000000", white: "#FFFFFF",
  red: "#FF0000", green: "#008000", blue: "#0000FF",
  yellow: "#FFFF00", orange: "#FFA500", purple: "#800080",
  pink: "#FFC0CB", gray: "#808080", grey: "#808080",
  brown: "#A52A2A", cyan: "#00FFFF", teal: "#008080",
  navy: "#000080", silver: "#C0C0C0", lime: "#00FF00",
  olive: "#808000", maroon: "#800000", aqua: "#00FFFF",
  fuchsia: "#FF00FF", gold: "#FFD700", coral: "#FF7F50",
  salmon: "#FA8072", khaki: "#F0E68C", indigo: "#4B0082",
  violet: "#EE82EE", beige: "#F5F5DC", ivory: "#FFFFF0",
  turquoise: "#40E0D0", crimson: "#DC143C", tomato: "#FF6347",
  steelblue: "#4682B4", seagreen: "#2E8B57", slategray: "#708090",
  darkgray: "#A9A9A9", lightgray: "#D3D3D3", dimgray: "#696969",
  rebeccapurple: "#663399",
};

function limitar(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/** Converte HSL (h em graus, s/l em 0–1) para RGB 0–255. */
export function hslParaRgb(h: number, s: number, l: number): Cor {
  const hh = ((h % 360) + 360) % 360;
  const ss = limitar(s, 0, 1);
  const ll = limitar(l, 0, 1);
  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ll - c / 2;
  let r = 0, g = 0, b = 0;
  if (hh < 60) { r = c; g = x; }
  else if (hh < 120) { r = x; g = c; }
  else if (hh < 180) { g = c; b = x; }
  else if (hh < 240) { g = x; b = c; }
  else if (hh < 300) { r = x; b = c; }
  else { r = c; b = x; }
  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  };
}

/** Converte RGB 0–255 para HSL. */
export function rgbParaHsl(cor: Cor): Hsl {
  const r = cor.r / 255, g = cor.g / 255, b = cor.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return { h, s, l };
}

/**
 * Lê uma cor: #RGB, #RRGGBB, #RRGGBBAA (alfa composto sobre branco),
 * rgb()/rgba(), hsl()/hsla() ou nome conhecido (pt/en, subconjunto).
 * Devolve null para qualquer outra coisa — nunca chuta.
 */
export function lerCor(texto: string): Cor | null {
  if (typeof texto !== "string") return null;
  const t = texto.trim().toLowerCase();
  if (t === "") return null;
  const nome = NOMES[t];
  const bruto = (nome ?? t).toLowerCase();

  const hex = bruto.match(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/);
  if (hex) {
    const h = hex[1] as string;
    if (h.length === 3) {
      return {
        r: parseInt(h[0] + h[0], 16),
        g: parseInt(h[1] + h[1], 16),
        b: parseInt(h[2] + h[2], 16),
      };
    }
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    if (h.length === 8) {
      const a = parseInt(h.slice(6, 8), 16) / 255;
      return comporSobreBranco(r, g, b, a);
    }
    return { r, g, b };
  }

  const rgb = bruto.match(
    /^rgba?\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*(?:[,/]\s*(0?\.\d+|1(?:\.0)?|0)\s*)?\)$/,
  );
  if (rgb) {
    const r = Number(rgb[1]), g = Number(rgb[2]), b = Number(rgb[3]);
    if (r > 255 || g > 255 || b > 255) return null;
    const a = rgb[4] === undefined ? 1 : Number(rgb[4]);
    return a >= 1 ? { r, g, b } : comporSobreBranco(r, g, b, a);
  }

  const hsl = bruto.match(
    /^hsla?\(\s*(\d{1,3}(?:\.\d+)?)(?:deg)?\s*[, ]\s*(\d{1,3}(?:\.\d+)?)%\s*[, ]\s*(\d{1,3}(?:\.\d+)?)%\s*(?:[,/]\s*(0?\.\d+|1(?:\.0)?|0)\s*)?\)$/,
  );
  if (hsl) {
    const cor = hslParaRgb(Number(hsl[1]), Number(hsl[2]) / 100, Number(hsl[3]) / 100);
    const a = hsl[4] === undefined ? 1 : Number(hsl[4]);
    return a >= 1 ? cor : comporSobreBranco(cor.r, cor.g, cor.b, a);
  }

  return null;
}

function comporSobreBranco(r: number, g: number, b: number, a: number): Cor {
  const alfa = limitar(a, 0, 1);
  return {
    r: Math.round(r * alfa + 255 * (1 - alfa)),
    g: Math.round(g * alfa + 255 * (1 - alfa)),
    b: Math.round(b * alfa + 255 * (1 - alfa)),
  };
}

/** Formata como #RRGGBB maiúsculo. */
export function paraHex(cor: Cor): string {
  const parte = (v: number): string =>
    limitar(Math.round(v), 0, 255).toString(16).padStart(2, "0").toUpperCase();
  return `#${parte(cor.r)}${parte(cor.g)}${parte(cor.b)}`;
}

function canalLinear(v255: number): number {
  const v = v255 / 255;
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

/** Luminância relativa WCAG 2.1, de 0 (preto) a 1 (branco). */
export function luminancia(cor: Cor): number {
  return (
    0.2126 * canalLinear(cor.r) +
    0.7152 * canalLinear(cor.g) +
    0.0722 * canalLinear(cor.b)
  );
}

/** Razão de contraste WCAG 2.1, de 1 a 21. Simétrica. */
export function contraste(a: Cor, b: Cor): number {
  const la = luminancia(a);
  const lb = luminancia(b);
  const claro = Math.max(la, lb);
  const escuro = Math.min(la, lb);
  return (claro + 0.05) / (escuro + 0.05);
}

export interface Veredito {
  razao: number;
  aaNormal: boolean; // ≥ 4.5
  aaGrande: boolean; // ≥ 3 (texto grande / componentes de UI)
  aaaNormal: boolean; // ≥ 7
  aaaGrande: boolean; // ≥ 4.5
  nivel: "AAA" | "AA" | "AA grande" | "reprovado";
}

/** Classifica uma razão nos limiares WCAG 2.1. */
export function veredito(razao: number): Veredito {
  const aaNormal = razao >= 4.5;
  const aaGrande = razao >= 3;
  const aaaNormal = razao >= 7;
  const aaaGrande = razao >= 4.5;
  const nivel = aaaNormal ? "AAA" : aaNormal ? "AA" : aaGrande ? "AA grande" : "reprovado";
  return { razao, aaNormal, aaGrande, aaaNormal, aaaGrande, nivel };
}

export interface AnalisePar {
  frente: string;
  fundo: string;
  razao: number;
  nivel: Veredito["nivel"];
  aaNormal: boolean;
  aaGrande: boolean;
  aaaNormal: boolean;
  aaaGrande: boolean;
  luminanciaFrente: number;
  luminanciaFundo: number;
}

function arredondar(v: number, casas: number): number {
  const f = 10 ** casas;
  return Math.round(v * f) / f;
}

/** Analisa um par frente/fundo já lido. */
export function analisarPar(frente: Cor, fundo: Cor): AnalisePar {
  const razao = contraste(frente, fundo);
  const v = veredito(razao);
  return {
    frente: paraHex(frente),
    fundo: paraHex(fundo),
    razao: arredondar(razao, 2),
    nivel: v.nivel,
    aaNormal: v.aaNormal,
    aaGrande: v.aaGrande,
    aaaNormal: v.aaaNormal,
    aaaGrande: v.aaaGrande,
    luminanciaFrente: arredondar(luminancia(frente), 4),
    luminanciaFundo: arredondar(luminancia(fundo), 4),
  };
}

// ---------------------------------------------------------------- daltonismo

export type TipoDaltonismo =
  | "protanopia"
  | "deuteranopia"
  | "tritanopia"
  | "acromatopsia";

export const TIPOS_DALTONISMO: TipoDaltonismo[] = [
  "protanopia",
  "deuteranopia",
  "tritanopia",
  "acromatopsia",
];

// Matrizes de Machado, Oliveira & Fernandes (2009), severidade 1.0,
// aplicadas direto sobre sRGB (como nas ferramentas usuais de simulação).
const MATRIZES: Record<Exclude<TipoDaltonismo, "acromatopsia">, number[][]> = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};

/** Simula como a cor aparece para o tipo de daltonismo dado. */
export function simularDaltonismo(cor: Cor, tipo: TipoDaltonismo): Cor {
  if (tipo === "acromatopsia") {
    // Cinza pela luminância percebida (Rec. 601 sobre sRGB).
    const y = Math.round(0.299 * cor.r + 0.587 * cor.g + 0.114 * cor.b);
    return { r: y, g: y, b: y };
  }
  const m = MATRIZES[tipo];
  const aplicar = (linha: number[]): number =>
    limitar(
      Math.round(
        (linha[0] as number) * cor.r +
          (linha[1] as number) * cor.g +
          (linha[2] as number) * cor.b,
      ),
      0,
      255,
    );
  return {
    r: aplicar(m[0] as number[]),
    g: aplicar(m[1] as number[]),
    b: aplicar(m[2] as number[]),
  };
}

/** Converte para CIELAB (D65), para medir distância percebida. */
export function paraLab(cor: Cor): { l: number; a: number; b: number } {
  const r = canalLinear(cor.r);
  const g = canalLinear(cor.g);
  const b = canalLinear(cor.b);
  // sRGB -> XYZ (D65)
  const x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047;
  const y = r * 0.2126 + g * 0.7152 + b * 0.0722;
  const z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;
  const f = (t: number): number =>
    t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const fx = f(x), fy = f(y), fz = f(z);
  return { l: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
}

/** Distância ΔE76 (CIE76) entre duas cores: < ~2,3 mal se percebe. */
export function deltaE(a: Cor, b: Cor): number {
  const la = paraLab(a);
  const lb = paraLab(b);
  return Math.hypot(la.l - lb.l, la.a - lb.a, la.b - lb.b);
}

export interface Confusao {
  tipo: TipoDaltonismo;
  a: string;
  b: string;
  simuladaA: string;
  simuladaB: string;
  deltaEOriginal: number;
  deltaESimulado: number;
}

/**
 * Pares da paleta que ficam parecidos demais sob simulação:
 * ΔE simulado abaixo do limiar mas ΔE original acima dele
 * (ou seja: a distinção existia e a simulação a apagou).
 */
export function confusoes(
  cores: Cor[],
  limiar = 12,
): Confusao[] {
  const achadas: Confusao[] = [];
  for (const tipo of TIPOS_DALTONISMO) {
    for (let i = 0; i < cores.length; i++) {
      for (let j = i + 1; j < cores.length; j++) {
        const a = cores[i] as Cor;
        const b = cores[j] as Cor;
        const sa = simularDaltonismo(a, tipo);
        const sb = simularDaltonismo(b, tipo);
        const dOriginal = deltaE(a, b);
        const dSimulado = deltaE(sa, sb);
        if (dSimulado < limiar && dOriginal >= limiar) {
          achadas.push({
            tipo,
            a: paraHex(a),
            b: paraHex(b),
            simuladaA: paraHex(sa),
            simuladaB: paraHex(sb),
            deltaEOriginal: arredondar(dOriginal, 1),
            deltaESimulado: arredondar(dSimulado, 1),
          });
        }
      }
    }
  }
  return achadas;
}

// ------------------------------------------------------------ ajuste mínimo

export interface Ajuste {
  original: string;
  ajustada: string;
  razaoOriginal: number;
  razaoAjustada: number;
  alvo: number;
  alcancavel: boolean;
  /** Variação de luminosidade HSL, em pontos percentuais (com sinal). */
  deltaL: number;
  direcao: "escurecer" | "clarear" | "nenhuma";
}

/**
 * Ajuste mínimo: mexe só na luminosidade (HSL) da cor da frente,
 * preservando matiz e saturação, até atingir o alvo contra o fundo.
 * Varre os dois sentidos em passos de 0,1 ponto e fica com o menor
 * |ΔL| que passa; se nem preto nem branco (naquele matiz) alcançam,
 * devolve o extremo melhor e marca alcancavel=false.
 */
export function ajusteMinimo(frente: Cor, fundo: Cor, alvo = 4.5): Ajuste {
  const razaoOriginal = contraste(frente, fundo);
  const base: Ajuste = {
    original: paraHex(frente),
    ajustada: paraHex(frente),
    razaoOriginal: arredondar(razaoOriginal, 2),
    razaoAjustada: arredondar(razaoOriginal, 2),
    alvo,
    alcancavel: razaoOriginal >= alvo,
    deltaL: 0,
    direcao: "nenhuma",
  };
  if (razaoOriginal >= alvo) return base;

  const hsl = rgbParaHsl(frente);
  let melhor: { cor: Cor; razao: number; delta: number } | null = null;
  for (let passo = 1; passo <= 1000; passo++) {
    const delta = passo / 1000;
    for (const sinal of [-1, 1]) {
      const l = hsl.l + sinal * delta;
      if (l < 0 || l > 1) continue;
      const candidata = hslParaRgb(hsl.h, hsl.s, l);
      const razao = contraste(candidata, fundo);
      if (razao >= alvo) {
        // Primeiro passo que passa, no menor |ΔL|, já é o mínimo.
        return {
          ...base,
          ajustada: paraHex(candidata),
          razaoAjustada: arredondar(razao, 2),
          alcancavel: true,
          deltaL: arredondar(sinal * delta * 100, 1),
          direcao: sinal < 0 ? "escurecer" : "clarear",
        };
      }
      if (!melhor || razao > melhor.razao) {
        melhor = { cor: candidata, razao, delta: sinal * delta };
      }
    }
  }
  // Inalcançável mexendo só na frente: entrega o melhor extremo.
  const extremo = melhor as { cor: Cor; razao: number; delta: number };
  return {
    ...base,
    ajustada: paraHex(extremo.cor),
    razaoAjustada: arredondar(extremo.razao, 2),
    alcancavel: false,
    deltaL: arredondar(extremo.delta * 100, 1),
    direcao: extremo.delta < 0 ? "escurecer" : "clarear",
  };
}

// ------------------------------------------------------------------- paleta

export interface ParPaleta extends AnalisePar {
  passaAlvo: boolean;
}

export interface RelatorioPaleta {
  cores: string[];
  alvo: number;
  totalPares: number;
  paresQuePassam: number;
  pares: ParPaleta[];
  melhorPar: ParPaleta | null;
  piorPar: ParPaleta | null;
  confusoes: Confusao[];
}

/** Todos os pares ordenados (frente ≠ fundo) da paleta, do melhor ao pior. */
export function analisarPaleta(cores: Cor[], alvo = 4.5): RelatorioPaleta {
  const pares: ParPaleta[] = [];
  for (let i = 0; i < cores.length; i++) {
    for (let j = 0; j < cores.length; j++) {
      if (i === j) continue;
      const analise = analisarPar(cores[i] as Cor, cores[j] as Cor);
      pares.push({ ...analise, passaAlvo: analise.razao >= alvo });
    }
  }
  pares.sort((a, b) => b.razao - a.razao);
  return {
    cores: cores.map(paraHex),
    alvo,
    totalPares: pares.length,
    paresQuePassam: pares.filter((p) => p.passaAlvo).length,
    pares,
    melhorPar: pares[0] ?? null,
    piorPar: pares[pares.length - 1] ?? null,
    confusoes: confusoes(cores),
  };
}
