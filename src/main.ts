#!/usr/bin/env node
// ARA 481 · Contraste — CLI.
//   demo | serve | grafico | analise | paleta | scan | help | --version
// 100% local: nenhuma cor, arquivo ou paleta sai desta máquina.

import {
  TIPOS_DALTONISMO,
  ajusteMinimo,
  analisarPaleta,
  analisarPar,
  lerCor,
  paraHex,
  simularDaltonismo,
  type Cor,
} from "./cores.ts";
import { relatorioDemo, textoDemo } from "./exemplo.ts";
import { gerarGrafico } from "./grafico.ts";
import { escanear } from "./scan.ts";
import { PORTA_PADRAO, servir } from "./servidor.ts";

export const VERSAO = "1.0.0";

const AJUDA = `ARA 481 · Contraste — exame de vista das suas cores (WCAG 2.1, local)

Uso:
  bin/ara481 demo [--json]                 exame da paleta da clínica embutida
  bin/ara481 analise <frente> <fundo> [--alvo 4.5] [--json]
                                           razão, selos AA/AAA, ajuste mínimo
                                           e simulação de daltonismo do par
  bin/ara481 paleta <cor> <cor> [...] [--alvo 4.5] [--json]
                                           todos os pares da paleta + confusões
  bin/ara481 scan <arquivo|pasta> [--alvo 4.5] [--json]
                                           pares color/background em CSS/HTML/JSX
  bin/ara481 grafico                       SVG do exame da demo (stdout)
  bin/ara481 serve [--porta 4810]          tabela de Snellen em 127.0.0.1:4810
  bin/ara481 help                          esta ajuda
  bin/ara481 --version                     versão

Cores aceitas: #RGB, #RRGGBB, #RRGGBBAA, rgb(), rgba(), hsl(), hsla()
e nomes comuns (vermelho, azul, red, steelblue...). Alfa é composto
sobre branco. Saída: 0 = passou no alvo · 1 = reprovou · 2 = uso errado.
Nada sai da máquina: sem rede, sem nuvem, sem telemetria.`;

function fmt(v: number): string {
  return v.toFixed(2).replace(".", ",");
}

interface Opcoes {
  posicionais: string[];
  alvo: number;
  json: boolean;
  porta: number;
}

function lerOpcoes(args: string[]): Opcoes | null {
  const op: Opcoes = { posicionais: [], alvo: 4.5, json: false, porta: PORTA_PADRAO };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i] as string;
    if (arg === "--json") op.json = true;
    else if (arg === "--alvo") {
      const valor = Number(args[++i]);
      if (!Number.isFinite(valor) || valor < 1 || valor > 21) return null;
      op.alvo = valor;
    } else if (arg === "--porta") {
      const valor = Number(args[++i]);
      if (!Number.isInteger(valor) || valor < 1 || valor > 65535) return null;
      op.porta = valor;
    } else if (arg.startsWith("--")) return null;
    else op.posicionais.push(arg);
  }
  return op;
}

function corOuErro(texto: string): Cor | null {
  const cor = lerCor(texto);
  if (!cor) console.error(`cor inválida: ${texto} (use #RRGGBB, rgb(), hsl() ou um nome conhecido)`);
  return cor;
}

function comandoAnalise(op: Opcoes): number {
  if (op.posicionais.length !== 2) {
    console.error("uso: bin/ara481 analise <frente> <fundo> [--alvo 4.5] [--json]");
    return 2;
  }
  const frente = corOuErro(op.posicionais[0] as string);
  const fundo = corOuErro(op.posicionais[1] as string);
  if (!frente || !fundo) return 2;
  const analise = analisarPar(frente, fundo);
  const ajuste = ajusteMinimo(frente, fundo, op.alvo);
  const simulacoes: Record<string, { frente: string; fundo: string }> = {};
  for (const tipo of TIPOS_DALTONISMO) {
    simulacoes[tipo] = {
      frente: paraHex(simularDaltonismo(frente, tipo)),
      fundo: paraHex(simularDaltonismo(fundo, tipo)),
    };
  }
  if (op.json) {
    console.log(JSON.stringify({ analise, ajuste, simulacoes }, null, 2));
  } else {
    const selo = (ok: boolean): string => (ok ? "✓" : "✗");
    console.log(`${analise.frente} sobre ${analise.fundo} — ${fmt(analise.razao)}:1 (${analise.nivel})`);
    console.log(
      `  AA normal (4,5:1) ${selo(analise.aaNormal)} · AA grande/UI (3:1) ${selo(analise.aaGrande)} · ` +
        `AAA normal (7:1) ${selo(analise.aaaNormal)} · AAA grande (4,5:1) ${selo(analise.aaaGrande)}`,
    );
    if (ajuste.direcao === "nenhuma") {
      console.log(`  ajuste: nenhum — já atinge o alvo de ${fmt(op.alvo)}:1`);
    } else if (!ajuste.alcancavel) {
      console.log(
        `  ajuste: inalcançável só mexendo na frente; melhor extremo ${ajuste.ajustada} = ${fmt(ajuste.razaoAjustada)}:1`,
      );
    } else {
      console.log(
        `  ajuste mínimo: ${ajuste.original} → ${ajuste.ajustada} (${ajuste.direcao} ` +
          `${Math.abs(ajuste.deltaL).toFixed(1).replace(".", ",")} pontos de luminosidade) = ${fmt(ajuste.razaoAjustada)}:1`,
      );
    }
    for (const tipo of TIPOS_DALTONISMO) {
      const s = simulacoes[tipo] as { frente: string; fundo: string };
      console.log(`  ${tipo.padEnd(14)} ${s.frente} sobre ${s.fundo}`);
    }
  }
  return analise.razao >= op.alvo ? 0 : 1;
}

function comandoPaleta(op: Opcoes): number {
  if (op.posicionais.length < 2) {
    console.error("uso: bin/ara481 paleta <cor> <cor> [...] [--alvo 4.5] [--json]");
    return 2;
  }
  const cores: Cor[] = [];
  for (const texto of op.posicionais) {
    const cor = corOuErro(texto);
    if (!cor) return 2;
    cores.push(cor);
  }
  const relatorio = analisarPaleta(cores, op.alvo);
  if (op.json) {
    console.log(JSON.stringify(relatorio, null, 2));
  } else {
    console.log(
      `paleta de ${cores.length} cores · ${relatorio.paresQuePassam}/${relatorio.totalPares} pares ordenados atingem ${fmt(op.alvo)}:1`,
    );
    for (const par of relatorio.pares) {
      console.log(
        `  ${par.frente} sobre ${par.fundo}  ${fmt(par.razao)}:1  ${par.passaAlvo ? "passa" : "reprova"} (${par.nivel})`,
      );
    }
    if (relatorio.confusoes.length > 0) {
      console.log(`confusões de daltonismo (${relatorio.confusoes.length}):`);
      for (const c of relatorio.confusoes) {
        console.log(
          `  ${c.tipo}: ${c.a} × ${c.b} viram ${c.simuladaA} × ${c.simuladaB} ` +
            `(ΔE ${String(c.deltaEOriginal).replace(".", ",")} → ${String(c.deltaESimulado).replace(".", ",")})`,
        );
      }
    } else {
      console.log("confusões de daltonismo: nenhuma nas simulações");
    }
  }
  return relatorio.paresQuePassam === relatorio.totalPares ? 0 : 1;
}

function comandoScan(op: Opcoes): number {
  if (op.posicionais.length !== 1) {
    console.error("uso: bin/ara481 scan <arquivo|pasta> [--alvo 4.5] [--json]");
    return 2;
  }
  let relatorio;
  try {
    relatorio = escanear(op.posicionais[0] as string, op.alvo);
  } catch {
    console.error(`não consegui ler: ${op.posicionais[0]}`);
    return 2;
  }
  if (op.json) {
    console.log(JSON.stringify(relatorio, null, 2));
  } else {
    console.log(
      `scan: ${relatorio.arquivosLidos} arquivo(s) lidos · ${relatorio.paresEncontrados} par(es) cor/fundo · ` +
        `${relatorio.paresQuePassam} atingem ${fmt(op.alvo)}:1`,
    );
    for (const a of relatorio.achados) {
      console.log(
        `  ${a.passaAlvo ? "✓" : "✗"} ${a.arquivo}:${a.linha} ${a.seletor} — ` +
          `${a.frente} sobre ${a.fundo} = ${fmt(a.razao)}:1 (${a.nivel})`,
      );
      if (!a.passaAlvo && a.ajuste.alcancavel) {
        console.log(`      ajuste mínimo da frente: ${a.ajuste.original} → ${a.ajuste.ajustada} = ${fmt(a.ajuste.razaoAjustada)}:1`);
      }
    }
    if (relatorio.paresEncontrados === 0) {
      console.log("  nenhum par color + background na mesma regra foi encontrado");
    }
  }
  return relatorio.paresQuePassam === relatorio.paresEncontrados ? 0 : 1;
}

export function main(args: string[]): number {
  const [comando, ...resto] = args;
  switch (comando) {
    case undefined:
    case "help":
    case "--help":
    case "-h":
      console.log(AJUDA);
      return 0;
    case "--version":
    case "-v":
      console.log(`ara481-contraste ${VERSAO}`);
      return 0;
    case "demo": {
      const op = lerOpcoes(resto);
      if (!op || op.posicionais.length > 0) {
        console.error("uso: bin/ara481 demo [--json]");
        return 2;
      }
      console.log(op.json ? JSON.stringify(relatorioDemo(), null, 2) : textoDemo());
      return 0;
    }
    case "grafico":
      process.stdout.write(gerarGrafico());
      return 0;
    case "serve": {
      const op = lerOpcoes(resto);
      if (!op || op.posicionais.length > 0) {
        console.error("uso: bin/ara481 serve [--porta 4810]");
        return 2;
      }
      servir(op.porta);
      return 0;
    }
    case "analise": {
      const op = lerOpcoes(resto);
      return op ? comandoAnalise(op) : 2;
    }
    case "paleta": {
      const op = lerOpcoes(resto);
      return op ? comandoPaleta(op) : 2;
    }
    case "scan": {
      const op = lerOpcoes(resto);
      return op ? comandoScan(op) : 2;
    }
    default:
      console.error(`comando desconhecido: ${comando}\n`);
      console.error(AJUDA);
      return 2;
  }
}

const executadoDireto =
  process.argv[1] !== undefined &&
  import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (executadoDireto) {
  process.exitCode = main(process.argv.slice(2));
}
