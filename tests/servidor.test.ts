// Testes do servidor local do ARA 481 · Contraste (200/400/404/405).
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { criarServidor } from "../src/servidor.ts";

const servidor = criarServidor();
let base = "";

before(async () => {
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  const endereco = servidor.address() as AddressInfo;
  base = `http://127.0.0.1:${endereco.port}`;
});

after(async () => {
  await new Promise<void>((resolve) => servidor.close(() => resolve()));
});

test("GET / entrega a tabela de Snellen sem CDN", async () => {
  const resp = await fetch(`${base}/`);
  assert.equal(resp.status, 200);
  const html = await resp.text();
  assert.match(html, /ARA 481/);
  assert.match(html, /F E L O P Z D/);
  assert.match(html, /20\/20/);
  assert.doesNotMatch(html, /https?:\/\/(?!127\.0\.0\.1)/);
});

test("GET /api/saude e /api/demo", async () => {
  const saude = await fetch(`${base}/api/saude`);
  assert.equal(saude.status, 200);
  const dadosSaude = (await saude.json()) as { ok: boolean; porta: number };
  assert.equal(dadosSaude.ok, true);
  assert.equal(dadosSaude.porta, 4810);

  const demo = await fetch(`${base}/api/demo`);
  assert.equal(demo.status, 200);
  const dados = (await demo.json()) as { aprovadosAA: number; linhas: unknown[] };
  assert.equal(dados.aprovadosAA, 6);
  assert.equal(dados.linhas.length, 8);
});

test("POST /api/analise devolve razão, ajuste e simulações", async () => {
  const resp = await fetch(`${base}/api/analise`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ frente: "#777777", fundo: "#FFFFFF", alvo: 4.5 }),
  });
  assert.equal(resp.status, 200);
  const dados = (await resp.json()) as {
    analise: { razao: number; aaNormal: boolean };
    ajuste: { ajustada: string };
    simulacoes: Record<string, { frente: string }>;
  };
  assert.equal(dados.analise.razao, 4.48);
  assert.equal(dados.analise.aaNormal, false);
  assert.equal(dados.ajuste.ajustada, "#767676");
  assert.equal(dados.simulacoes["protanopia"]?.frente, "#777777");
});

test("POST /api/paleta e /api/daltonismo", async () => {
  const paleta = await fetch(`${base}/api/paleta`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cores: ["#000000", "#FFFFFF", "#777777"] }),
  });
  assert.equal(paleta.status, 200);
  const dadosPaleta = (await paleta.json()) as { totalPares: number; paresQuePassam: number };
  assert.equal(dadosPaleta.totalPares, 6);
  assert.equal(dadosPaleta.paresQuePassam, 4);

  const daltonismo = await fetch(`${base}/api/daltonismo`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cores: ["#B00020", "#00695C"] }),
  });
  assert.equal(daltonismo.status, 200);
  const dados = (await daltonismo.json()) as {
    simuladas: Record<string, string[]>;
    confusoes: { tipo: string }[];
  };
  assert.equal(dados.simuladas["acromatopsia"]?.length, 2);
  assert.ok(dados.confusoes.some((c) => c.tipo === "acromatopsia"));
});

test("400 para JSON inválido, cor inválida e alvo fora da faixa", async () => {
  const naoJson = await fetch(`${base}/api/analise`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "isto não é json",
  });
  assert.equal(naoJson.status, 400);

  const corRuim = await fetch(`${base}/api/analise`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ frente: "banana", fundo: "#FFFFFF" }),
  });
  assert.equal(corRuim.status, 400);
  const erro = (await corRuim.json()) as { erro: string };
  assert.match(erro.erro, /cor inválida/);

  const alvoRuim = await fetch(`${base}/api/analise`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ frente: "#000", fundo: "#FFF", alvo: 99 }),
  });
  assert.equal(alvoRuim.status, 400);

  const paletaCurta = await fetch(`${base}/api/paleta`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cores: ["#000000"] }),
  });
  assert.equal(paletaCurta.status, 400);
});

test("404 para rota desconhecida e 405 para método errado", async () => {
  const naoAchou = await fetch(`${base}/api/oculos`);
  assert.equal(naoAchou.status, 404);

  const metodoErrado = await fetch(`${base}/api/analise`);
  assert.equal(metodoErrado.status, 405);
  assert.equal(metodoErrado.headers.get("allow"), "POST");

  const postNaRaiz = await fetch(`${base}/`, { method: "POST", body: "{}" });
  assert.equal(postNaRaiz.status, 405);
});

test("GET /api/grafico.svg entrega SVG", async () => {
  const resp = await fetch(`${base}/api/grafico.svg`);
  assert.equal(resp.status, 200);
  assert.match(resp.headers.get("content-type") ?? "", /image\/svg\+xml/);
  assert.match(await resp.text(), /<svg/);
});
