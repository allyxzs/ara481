// Testes de CLI, demo, gráfico e scan do ARA 481 · Contraste.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { relatorioDemo, textoDemo } from "../src/exemplo.ts";
import { gerarGrafico } from "../src/grafico.ts";
import { escanear, paresDoTexto } from "../src/scan.ts";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const BIN = join(RAIZ, "bin", "ara481");

function rodar(args: string[]): { saida: string; codigo: number } {
  try {
    const saida = execFileSync(BIN, args, { cwd: RAIZ, encoding: "utf8" });
    return { saida, codigo: 0 };
  } catch (e) {
    const erro = e as { stdout?: string; status?: number };
    return { saida: erro.stdout ?? "", codigo: erro.status ?? 1 };
  }
}

test("demo é determinística e traz as âncoras", () => {
  assert.equal(textoDemo(), textoDemo());
  const r = relatorioDemo();
  assert.equal(r.linhas.length, 8);
  assert.equal(r.aprovadosAA, 6);
  assert.equal(r.reprovadosAA, 2);
  assert.equal(r.totalParesPaleta, 56);
  assert.equal(r.paresQuePassamAA, 18);
  const cinza = r.linhas.find((l) => l.frente === "#777777");
  assert.equal(cinza?.razao, 4.48);
  assert.equal(cinza?.ajuste.ajustada, "#767676");
  const ambar = r.linhas.find((l) => l.frente === "#F9A825");
  assert.equal(ambar?.razao, 1.97);
  assert.equal(ambar?.ajuste.ajustada, "#A76905");
  assert.equal(r.confusoes.length, 5);
  assert.match(textoDemo(), /6 de 8 pares passam no AA/);
});

test("CLI demo, help e --version", () => {
  const demo = rodar(["demo"]);
  assert.equal(demo.codigo, 0);
  assert.match(demo.saida, /ARA 481 · Contraste/);
  assert.match(demo.saida, /17,06:1/);
  const ajuda = rodar(["help"]);
  assert.equal(ajuda.codigo, 0);
  assert.match(ajuda.saida, /analise/);
  assert.match(ajuda.saida, /127\.0\.0\.1:4810/);
  assert.match(rodar(["--version"]).saida, /ara481-contraste 1\.0\.0/);
  assert.equal(rodar(["comando-que-nao-existe"]).codigo, 2);
});

test("CLI analise: passa 0, reprova 1, cor inválida 2", () => {
  const passa = rodar(["analise", "#1A1A2E", "#FFFFFF"]);
  assert.equal(passa.codigo, 0);
  assert.match(passa.saida, /17,06:1 \(AAA\)/);
  const reprova = rodar(["analise", "#777777", "#FFFFFF"]);
  assert.equal(reprova.codigo, 1);
  assert.match(reprova.saida, /4,48:1/);
  assert.match(reprova.saida, /#767676/);
  assert.equal(rodar(["analise", "não-é-cor", "#FFFFFF"]).codigo, 2);
  const json = rodar(["analise", "#777777", "#FFFFFF", "--json"]);
  const dados = JSON.parse(json.saida) as {
    analise: { razao: number };
    ajuste: { ajustada: string };
    simulacoes: Record<string, unknown>;
  };
  assert.equal(dados.analise.razao, 4.48);
  assert.equal(dados.ajuste.ajustada, "#767676");
  assert.ok("deuteranopia" in dados.simulacoes);
});

test("CLI paleta conta os pares e sai 1 se algum reprova", () => {
  const r = rodar(["paleta", "#000000", "#FFFFFF"]);
  assert.equal(r.codigo, 0);
  assert.match(r.saida, /2\/2 pares/);
  assert.equal(rodar(["paleta", "#777777", "#FFFFFF"]).codigo, 1);
  assert.equal(rodar(["paleta", "#000000"]).codigo, 2);
});

test("gráfico gerado bate byte a byte com assets/grafico.svg", () => {
  const svg = gerarGrafico();
  assert.equal(svg, gerarGrafico());
  const emDisco = readFileSync(join(RAIZ, "assets", "grafico.svg"), "utf8");
  assert.equal(svg, emDisco);
  assert.match(svg, /AA 4,5/);
  assert.match(svg, /4,48:1/);
  const viaCli = rodar(["grafico"]);
  assert.equal(viaCli.codigo, 0);
  assert.equal(viaCli.saida, emDisco);
});

test("scan acha os pares do exemplo com arquivo:linha", () => {
  const r = escanear(join(RAIZ, "exemplo"), 4.5);
  assert.equal(r.arquivosLidos, 1);
  assert.equal(r.paresEncontrados, 6);
  assert.equal(r.paresQuePassam, 4);
  const aviso = r.achados[0];
  assert.equal(aviso?.seletor, ".aviso");
  assert.equal(aviso?.razao, 1.97);
  assert.equal(aviso?.passaAlvo, false);
  assert.ok((aviso?.linha ?? 0) > 1);
  const rodape = r.achados.find((a) => a.seletor === ".rodape");
  assert.equal(rodape?.ajuste.ajustada, "#767676");
});

test("scan lê style inline e ignora regra sem fundo", () => {
  const pares = paresDoTexto(
    `<p style="color: #777777; background-color: #FFFFFF">oi</p>` +
      `.so-cor { color: #FF0000; } .so-fundo { background: #000; }`,
  );
  assert.equal(pares.length, 1);
  assert.equal(pares[0]?.seletor, "(style inline)");
  assert.equal(pares[0]?.frenteTexto, "#777777");
});

test("CLI scan do exemplo sai 1 (há reprovados) e relata", () => {
  const r = rodar(["scan", "exemplo"]);
  assert.equal(r.codigo, 1);
  assert.match(r.saida, /6 par\(es\) cor\/fundo/);
  assert.match(r.saida, /\.aviso/);
  assert.equal(rodar(["scan", "pasta-que-nao-existe-481"]).codigo, 2);
});
