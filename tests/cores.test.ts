// Testes do núcleo de cor do ARA 481 · Contraste.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ajusteMinimo,
  analisarPaleta,
  analisarPar,
  confusoes,
  contraste,
  deltaE,
  hslParaRgb,
  lerCor,
  luminancia,
  paraHex,
  rgbParaHsl,
  simularDaltonismo,
  veredito,
  type Cor,
} from "../src/cores.ts";

function cor(hex: string): Cor {
  const c = lerCor(hex);
  assert.ok(c, `cor deveria ser válida: ${hex}`);
  return c;
}

test("lê hex curto, longo e com alfa sobre branco", () => {
  assert.deepEqual(lerCor("#777"), { r: 119, g: 119, b: 119 });
  assert.deepEqual(lerCor("#1A1A2E"), { r: 26, g: 26, b: 46 });
  assert.deepEqual(lerCor("#00000080"), { r: 127, g: 127, b: 127 });
  assert.equal(paraHex(cor("#f9a825")), "#F9A825");
});

test("lê rgb(), hsl() e nomes em português e inglês", () => {
  assert.deepEqual(lerCor("rgb(176, 0, 32)"), cor("#B00020"));
  assert.deepEqual(lerCor("rgba(0, 0, 0, 0.5)"), { r: 128, g: 128, b: 128 });
  assert.deepEqual(lerCor("hsl(0, 100%, 50%)"), cor("#FF0000"));
  assert.deepEqual(lerCor("vermelho"), cor("#FF0000"));
  assert.deepEqual(lerCor("steelblue"), cor("#4682B4"));
});

test("recusa cor inválida sem chutar", () => {
  for (const invalida of ["", "#12", "#GGGGGG", "rgb(300, 0, 0)", "azul-esverdeado", "url(x)"]) {
    assert.equal(lerCor(invalida), null, invalida);
  }
});

test("luminância: preto 0, branco 1", () => {
  assert.equal(luminancia(cor("#000000")), 0);
  assert.ok(Math.abs(luminancia(cor("#FFFFFF")) - 1) < 1e-9);
});

test("contraste conhecido: preto/branco 21, igual 1, simétrico", () => {
  assert.ok(Math.abs(contraste(cor("#000000"), cor("#FFFFFF")) - 21) < 1e-9);
  assert.equal(contraste(cor("#1565C0"), cor("#1565C0")), 1);
  assert.equal(
    contraste(cor("#B00020"), cor("#FFFFFF")),
    contraste(cor("#FFFFFF"), cor("#B00020")),
  );
});

test("âncoras WCAG: #777777 reprova AA, #767676 passa", () => {
  const reprova = analisarPar(cor("#777777"), cor("#FFFFFF"));
  assert.equal(reprova.razao, 4.48);
  assert.equal(reprova.aaNormal, false);
  assert.equal(reprova.aaGrande, true);
  assert.equal(reprova.nivel, "AA grande");
  const passa = analisarPar(cor("#767676"), cor("#FFFFFF"));
  assert.equal(passa.razao, 4.54);
  assert.equal(passa.aaNormal, true);
  assert.equal(passa.nivel, "AA");
});

test("veredito nos limiares exatos", () => {
  assert.equal(veredito(7).nivel, "AAA");
  assert.equal(veredito(4.5).nivel, "AA");
  assert.equal(veredito(3).nivel, "AA grande");
  assert.equal(veredito(2.99).nivel, "reprovado");
  assert.equal(veredito(4.5).aaaGrande, true);
});

test("HSL ida e volta preserva a cor", () => {
  for (const hex of ["#B00020", "#00695C", "#F9A825", "#1565C0", "#777777"]) {
    const original = cor(hex);
    const hsl = rgbParaHsl(original);
    assert.deepEqual(hslParaRgb(hsl.h, hsl.s, hsl.l), original, hex);
  }
});

test("ajuste mínimo do cinza clássico: #777777 → #767676", () => {
  const ajuste = ajusteMinimo(cor("#777777"), cor("#FFFFFF"), 4.5);
  assert.equal(ajuste.ajustada, "#767676");
  assert.equal(ajuste.direcao, "escurecer");
  assert.equal(ajuste.alcancavel, true);
  assert.ok(ajuste.razaoAjustada >= 4.5);
  assert.ok(Math.abs(ajuste.deltaL) < 1, "o ajuste é de um fio");
});

test("ajuste mínimo clareia contra fundo escuro e preserva matiz", () => {
  const ajuste = ajusteMinimo(cor("#1565C0"), cor("#1A1A2E"), 4.5);
  assert.equal(ajuste.direcao, "clarear");
  assert.ok(ajuste.razaoAjustada >= 4.5);
  const antes = rgbParaHsl(cor("#1565C0"));
  const depois = rgbParaHsl(cor(ajuste.ajustada));
  assert.ok(Math.abs(antes.h - depois.h) < 2, "matiz preservado");
});

test("par que já passa não é ajustado", () => {
  const ajuste = ajusteMinimo(cor("#1A1A2E"), cor("#FFFFFF"), 4.5);
  assert.equal(ajuste.direcao, "nenhuma");
  assert.equal(ajuste.ajustada, "#1A1A2E");
  assert.equal(ajuste.deltaL, 0);
});

test("alvo inalcançável é dito com honestidade", () => {
  // Contra um cinza médio, nem preto nem branco chegam a 7:1.
  const ajuste = ajusteMinimo(cor("#808080"), cor("#777777"), 7);
  assert.equal(ajuste.alcancavel, false);
  assert.ok(ajuste.razaoAjustada < 7);
  assert.ok(ajuste.razaoAjustada > ajuste.razaoOriginal);
});

test("daltonismo: cinza e branco não mudam; vermelho escurece na protanopia", () => {
  for (const tipo of ["protanopia", "deuteranopia", "tritanopia", "acromatopsia"] as const) {
    assert.deepEqual(simularDaltonismo(cor("#777777"), tipo), cor("#777777"), tipo);
    assert.deepEqual(simularDaltonismo(cor("#FFFFFF"), tipo), cor("#FFFFFF"), tipo);
  }
  const vermelhoProtan = simularDaltonismo(cor("#FF0000"), "protanopia");
  assert.ok(vermelhoProtan.r < 80, `vermelho vira escuro: ${paraHex(vermelhoProtan)}`);
  const acroma = simularDaltonismo(cor("#1565C0"), "acromatopsia");
  assert.equal(acroma.r, acroma.g);
  assert.equal(acroma.g, acroma.b);
});

test("deltaE: zero para a mesma cor, grande para preto × branco", () => {
  assert.equal(deltaE(cor("#B00020"), cor("#B00020")), 0);
  assert.ok(deltaE(cor("#000000"), cor("#FFFFFF")) > 99);
});

test("confusões: vermelho × verde somem na acromatopsia", () => {
  const achadas = confusoes([cor("#B00020"), cor("#00695C"), cor("#FFFFFF")]);
  const acroma = achadas.find(
    (c) => c.tipo === "acromatopsia" && c.a === "#B00020" && c.b === "#00695C",
  );
  assert.ok(acroma, "deveria apontar a confusão vermelho/verde");
  assert.ok(acroma.deltaESimulado < acroma.deltaEOriginal);
});

test("paleta: pares ordenados, contagem e melhor/pior", () => {
  const relatorio = analisarPaleta(
    [cor("#000000"), cor("#FFFFFF"), cor("#777777")],
    4.5,
  );
  assert.equal(relatorio.totalPares, 6);
  assert.equal(relatorio.melhorPar?.razao, 21);
  assert.equal(relatorio.piorPar?.frente, "#777777");
  assert.equal(relatorio.piorPar?.fundo, "#FFFFFF");
  // preto/branco nos dois sentidos + preto/cinza + cinza/preto passam.
  assert.equal(relatorio.paresQuePassam, 4);
  const razoes = relatorio.pares.map((p) => p.razao);
  assert.deepEqual(razoes, [...razoes].sort((a, b) => b - a));
});
