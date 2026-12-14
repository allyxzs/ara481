// ARA 481 · Contraste — paleta de exemplo embutida (a "clínica").
// Determinística: mesmos pares, mesmos números, em qualquer clone.

import {
  ajusteMinimo,
  analisarPaleta,
  analisarPar,
  confusoes,
  lerCor,
  type AnalisePar,
  type Ajuste,
  type Confusao,
  type Cor,
} from "./cores.ts";

export interface ParNomeado {
  rotulo: string;
  frente: string;
  fundo: string;
}

/** Paleta da clínica fictícia usada na demo e no gráfico. */
export const PALETA_DEMO: string[] = [
  "#1A1A2E", // tinta
  "#FFFFFF", // branco do consultório
  "#777777", // cinza do rodapé (o clássico quase-AA)
  "#B00020", // vermelho do carimbo
  "#00695C", // verde da receita
  "#F9A825", // âmbar do aviso
  "#1565C0", // azul do link
  "#F5F0E6", // papel da ficha
];

export const PARES_DEMO: ParNomeado[] = [
  { rotulo: "tinta no branco", frente: "#1A1A2E", fundo: "#FFFFFF" },
  { rotulo: "cinza do rodapé no branco", frente: "#777777", fundo: "#FFFFFF" },
  { rotulo: "vermelho do carimbo no branco", frente: "#B00020", fundo: "#FFFFFF" },
  { rotulo: "verde da receita no branco", frente: "#00695C", fundo: "#FFFFFF" },
  { rotulo: "âmbar do aviso no branco", frente: "#F9A825", fundo: "#FFFFFF" },
  { rotulo: "azul do link no papel", frente: "#1565C0", fundo: "#F5F0E6" },
  { rotulo: "branco no azul", frente: "#FFFFFF", fundo: "#1565C0" },
  { rotulo: "branco no vermelho", frente: "#FFFFFF", fundo: "#B00020" },
];

export interface LinhaDemo extends AnalisePar {
  rotulo: string;
  ajuste: Ajuste;
}

export interface RelatorioDemo {
  paleta: string[];
  linhas: LinhaDemo[];
  totalParesPaleta: number;
  paresQuePassamAA: number;
  confusoes: Confusao[];
  aprovadosAA: number;
  reprovadosAA: number;
}

function corOuErro(hex: string): Cor {
  const cor = lerCor(hex);
  if (!cor) throw new Error(`cor de exemplo inválida: ${hex}`);
  return cor;
}

/** Monta o relatório completo da demo (usado por CLI, API e gráfico). */
export function relatorioDemo(): RelatorioDemo {
  const linhas: LinhaDemo[] = PARES_DEMO.map((par) => {
    const frente = corOuErro(par.frente);
    const fundo = corOuErro(par.fundo);
    return {
      rotulo: par.rotulo,
      ...analisarPar(frente, fundo),
      ajuste: ajusteMinimo(frente, fundo, 4.5),
    };
  });
  const cores = PALETA_DEMO.map(corOuErro);
  const paleta = analisarPaleta(cores, 4.5);
  return {
    paleta: PALETA_DEMO,
    linhas,
    totalParesPaleta: paleta.totalPares,
    paresQuePassamAA: paleta.paresQuePassam,
    confusoes: confusoes(cores),
    aprovadosAA: linhas.filter((l) => l.aaNormal).length,
    reprovadosAA: linhas.filter((l) => !l.aaNormal).length,
  };
}

function fmt(v: number): string {
  return v.toFixed(2).replace(".", ",");
}

/** Texto da demo — a mesma saída no terminal, no README e nos assets. */
export function textoDemo(): string {
  const r = relatorioDemo();
  const linhas: string[] = [];
  linhas.push("ARA 481 · Contraste — exame da paleta da clínica");
  linhas.push(
    `${r.aprovadosAA} de ${r.linhas.length} pares passam no AA (4,5:1) · ` +
      `paleta de ${r.paleta.length} cores: ${r.paresQuePassamAA}/${r.totalParesPaleta} pares ordenados passam no AA`,
  );
  linhas.push("");
  for (const l of r.linhas) {
    const selo = l.aaaNormal
      ? "AAA ✓"
      : l.aaNormal
        ? "AA ✓"
        : l.aaGrande
          ? "só AA grande"
          : "REPROVADO";
    linhas.push(
      `${l.frente} sobre ${l.fundo}  ${fmt(l.razao)}:1  ${selo.padEnd(12)} ${l.rotulo}`,
    );
    if (!l.aaNormal) {
      linhas.push(
        `  ajuste mínimo: ${l.ajuste.original} → ${l.ajuste.ajustada} ` +
          `(${l.ajuste.direcao} ${Math.abs(l.ajuste.deltaL).toFixed(1).replace(".", ",")} pontos de luminosidade) = ${fmt(l.ajuste.razaoAjustada)}:1`,
      );
    }
  }
  linhas.push("");
  if (r.confusoes.length === 0) {
    linhas.push("Daltonismo: nenhum par da paleta se confunde nas simulações.");
  } else {
    linhas.push(`Daltonismo: ${r.confusoes.length} confusão(ões) nas simulações:`);
    for (const c of r.confusoes) {
      linhas.push(
        `  ${c.tipo}: ${c.a} × ${c.b} viram ${c.simuladaA} × ${c.simuladaB} ` +
          `(ΔE ${String(c.deltaEOriginal).replace(".", ",")} → ${String(c.deltaESimulado).replace(".", ",")})`,
      );
    }
  }
  return linhas.join("\n");
}
