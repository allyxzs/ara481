// ARA 481 · Contraste — varredura de arquivos locais.
// Procura regras CSS (e estilos inline) que declaram cor de texto e
// cor de fundo juntas, e mede o contraste de cada par. Só lê o disco;
// nada é executado e nada sai da máquina.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";
import {
  ajusteMinimo,
  analisarPar,
  lerCor,
  type Ajuste,
} from "./cores.ts";

const EXTENSOES = new Set([
  ".css", ".scss", ".less", ".html", ".htm", ".vue", ".svelte",
  ".ts", ".tsx", ".js", ".jsx", ".mjs",
]);
const IGNORAR = new Set(["node_modules", ".git", "dist", "build", "coverage"]);
const MAX_ARQUIVOS = 2000;
const MAX_BYTES = 2_000_000;

export interface AchadoScan {
  arquivo: string;
  linha: number;
  seletor: string;
  frente: string;
  fundo: string;
  razao: number;
  nivel: string;
  passaAlvo: boolean;
  ajuste: Ajuste;
}

export interface RelatorioScan {
  alvo: number;
  arquivosLidos: number;
  paresEncontrados: number;
  paresQuePassam: number;
  achados: AchadoScan[];
}

const RE_COR =
  /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/;

function extrairDeclaracao(bloco: string, propriedades: string[]): string | null {
  for (const prop of propriedades) {
    // (^|[;{]) evita casar "border-color" quando procuramos "color".
    const re = new RegExp(
      `(?:^|[;{])\\s*${prop}\\s*:\\s*([^;}]+)`,
      "i",
    );
    const m = bloco.match(re);
    if (m) {
      const valor = (m[1] as string).trim();
      const cor = valor.match(RE_COR);
      if (cor) return cor[0];
      // Nome de cor solto, ex.: color: red
      const nome = valor.match(/^[a-zA-Z]+$/);
      if (nome && lerCor(nome[0])) return nome[0];
    }
  }
  return null;
}

function linhaDe(texto: string, indice: number): number {
  let linha = 1;
  for (let i = 0; i < indice && i < texto.length; i++) {
    if (texto[i] === "\n") linha++;
  }
  return linha;
}

/** Extrai pares cor/fundo de um texto CSS/HTML/JSX. */
export function paresDoTexto(
  texto: string,
): { seletor: string; frenteTexto: string; fundoTexto: string; linha: number }[] {
  const pares: { seletor: string; frenteTexto: string; fundoTexto: string; linha: number }[] = [];
  // Blocos { ... } sem aninhamento (regras CSS e objetos de estilo simples).
  const reBloco = /([^{}]+)\{([^{}]*)\}/g;
  let m: RegExpExecArray | null;
  while ((m = reBloco.exec(texto)) !== null) {
    const bloco = m[2] as string;
    const frente = extrairDeclaracao(bloco, ["color"]);
    const fundo = extrairDeclaracao(bloco, ["background-color", "background"]);
    if (frente && fundo) {
      const seletorBruto = (m[1] as string).trim().split("\n").pop()?.trim() ?? "";
      const deslocamento = seletorBruto
        ? (m[1] as string).lastIndexOf(seletorBruto)
        : 0;
      pares.push({
        seletor: seletorBruto.slice(0, 60) || "(sem seletor)",
        frenteTexto: frente,
        fundoTexto: fundo,
        linha: linhaDe(texto, m.index + Math.max(0, deslocamento)),
      });
    }
  }
  // Estilos inline: style="color: X; background: Y"
  const reInline = /style\s*=\s*"([^"]*)"|style\s*=\s*'([^']*)'/g;
  while ((m = reInline.exec(texto)) !== null) {
    const bloco = (m[1] ?? m[2] ?? "") as string;
    const frente = extrairDeclaracao(`;${bloco}`, ["color"]);
    const fundo = extrairDeclaracao(`;${bloco}`, ["background-color", "background"]);
    if (frente && fundo) {
      pares.push({
        seletor: "(style inline)",
        frenteTexto: frente,
        fundoTexto: fundo,
        linha: linhaDe(texto, m.index),
      });
    }
  }
  return pares;
}

function listarArquivos(alvo: string): string[] {
  const info = statSync(alvo);
  if (info.isFile()) return [alvo];
  const achados: string[] = [];
  const pilha = [alvo];
  while (pilha.length > 0 && achados.length < MAX_ARQUIVOS) {
    const dir = pilha.pop() as string;
    let entradas: string[];
    try {
      entradas = readdirSync(dir).sort();
    } catch {
      continue;
    }
    for (const nome of entradas) {
      if (IGNORAR.has(nome)) continue;
      const caminho = join(dir, nome);
      let st;
      try {
        st = statSync(caminho);
      } catch {
        continue;
      }
      if (st.isDirectory()) pilha.push(caminho);
      else if (EXTENSOES.has(extname(nome).toLowerCase())) achados.push(caminho);
    }
  }
  return achados.sort();
}

/** Varre um arquivo ou diretório e mede cada par cor/fundo achado. */
export function escanear(alvo: string, razaoAlvo = 4.5): RelatorioScan {
  const arquivos = listarArquivos(alvo);
  const achados: AchadoScan[] = [];
  let lidos = 0;
  for (const arquivo of arquivos) {
    let texto: string;
    try {
      const st = statSync(arquivo);
      if (st.size > MAX_BYTES) continue;
      texto = readFileSync(arquivo, "utf8");
    } catch {
      continue;
    }
    lidos++;
    const exibicao =
      arquivos.length === 1 && statSync(alvo).isFile()
        ? arquivo
        : relative(process.cwd(), arquivo) || arquivo;
    for (const par of paresDoTexto(texto)) {
      const frente = lerCor(par.frenteTexto);
      const fundo = lerCor(par.fundoTexto);
      if (!frente || !fundo) continue;
      const analise = analisarPar(frente, fundo);
      achados.push({
        arquivo: exibicao,
        linha: par.linha,
        seletor: par.seletor,
        frente: analise.frente,
        fundo: analise.fundo,
        razao: analise.razao,
        nivel: analise.nivel,
        passaAlvo: analise.razao >= razaoAlvo,
        ajuste: ajusteMinimo(frente, fundo, razaoAlvo),
      });
    }
  }
  achados.sort((a, b) => a.razao - b.razao);
  return {
    alvo: razaoAlvo,
    arquivosLidos: lidos,
    paresEncontrados: achados.length,
    paresQuePassam: achados.filter((a) => a.passaAlvo).length,
    achados,
  };
}
