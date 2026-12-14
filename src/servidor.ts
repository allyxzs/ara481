// ARA 481 · Contraste — servidor local, só em 127.0.0.1:4810.
// API JSON com 200/400/404/405. Nenhuma cor sai da máquina.

import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import {
  TIPOS_DALTONISMO,
  ajusteMinimo,
  analisarPaleta,
  analisarPar,
  confusoes,
  lerCor,
  paraHex,
  simularDaltonismo,
  type Cor,
  type TipoDaltonismo,
} from "./cores.ts";
import { relatorioDemo } from "./exemplo.ts";
import { gerarGrafico } from "./grafico.ts";
import { gerarPagina } from "./pagina.ts";

export const PORTA_PADRAO = 4810;
const MAX_CORPO = 64 * 1024;

function responderJson(res: ServerResponse, status: number, dados: unknown): void {
  const corpo = JSON.stringify(dados);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(corpo),
  });
  res.end(corpo);
}

function erro(res: ServerResponse, status: number, mensagem: string): void {
  responderJson(res, status, { erro: mensagem });
}

function lerCorpo(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const partes: Buffer[] = [];
    let total = 0;
    req.on("data", (pedaco: Buffer) => {
      total += pedaco.length;
      if (total > MAX_CORPO) {
        reject(new Error("corpo grande demais"));
        req.destroy();
        return;
      }
      partes.push(pedaco);
    });
    req.on("end", () => resolve(Buffer.concat(partes).toString("utf8")));
    req.on("error", reject);
  });
}

async function lerJson(req: IncomingMessage, res: ServerResponse): Promise<unknown | null> {
  let texto: string;
  try {
    texto = await lerCorpo(req);
  } catch {
    erro(res, 400, "corpo da requisição grande demais ou ilegível");
    return null;
  }
  try {
    return JSON.parse(texto) as unknown;
  } catch {
    erro(res, 400, "corpo não é JSON válido");
    return null;
  }
}

function alvoValido(valor: unknown): number | null {
  if (valor === undefined) return 4.5;
  if (typeof valor !== "number" || !Number.isFinite(valor)) return null;
  if (valor < 1 || valor > 21) return null;
  return valor;
}

function corDoCampo(
  dados: Record<string, unknown>,
  campo: string,
  res: ServerResponse,
): Cor | null {
  const bruto = dados[campo];
  if (typeof bruto !== "string" || bruto.trim() === "") {
    erro(res, 400, `campo "${campo}" é obrigatório e deve ser uma cor (ex.: "#777777")`);
    return null;
  }
  const cor = lerCor(bruto);
  if (!cor) {
    erro(res, 400, `cor inválida em "${campo}": ${bruto}`);
    return null;
  }
  return cor;
}

function coresDoCampo(
  dados: Record<string, unknown>,
  res: ServerResponse,
): Cor[] | null {
  const bruto = dados["cores"];
  if (!Array.isArray(bruto) || bruto.length < 2 || bruto.length > 64) {
    erro(res, 400, 'campo "cores" deve ser uma lista de 2 a 64 cores');
    return null;
  }
  const cores: Cor[] = [];
  for (const item of bruto) {
    if (typeof item !== "string" || !lerCor(item)) {
      erro(res, 400, `cor inválida na lista: ${String(item)}`);
      return null;
    }
    cores.push(lerCor(item) as Cor);
  }
  return cores;
}

const ROTAS: Record<string, string[]> = {
  "/": ["GET"],
  "/api/saude": ["GET"],
  "/api/demo": ["GET"],
  "/api/grafico.svg": ["GET"],
  "/api/analise": ["POST"],
  "/api/paleta": ["POST"],
  "/api/daltonismo": ["POST"],
};

async function tratar(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const url = new URL(req.url ?? "/", "http://127.0.0.1");
  const caminho = url.pathname;
  const metodo = req.method ?? "GET";
  const metodos = ROTAS[caminho];
  if (!metodos) {
    erro(res, 404, `rota não encontrada: ${caminho}`);
    return;
  }
  if (!metodos.includes(metodo)) {
    res.setHeader("Allow", metodos.join(", "));
    erro(res, 405, `método ${metodo} não permitido em ${caminho}; use ${metodos.join(" ou ")}`);
    return;
  }

  if (caminho === "/") {
    const html = gerarPagina();
    res.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Length": Buffer.byteLength(html),
    });
    res.end(html);
    return;
  }
  if (caminho === "/api/saude") {
    responderJson(res, 200, { ok: true, agente: "ara481-contraste", porta: PORTA_PADRAO });
    return;
  }
  if (caminho === "/api/demo") {
    responderJson(res, 200, relatorioDemo());
    return;
  }
  if (caminho === "/api/grafico.svg") {
    const svg = gerarGrafico();
    res.writeHead(200, {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Content-Length": Buffer.byteLength(svg),
    });
    res.end(svg);
    return;
  }

  const dadosBrutos = await lerJson(req, res);
  if (dadosBrutos === null) return;
  if (typeof dadosBrutos !== "object" || Array.isArray(dadosBrutos)) {
    erro(res, 400, "corpo deve ser um objeto JSON");
    return;
  }
  const dados = dadosBrutos as Record<string, unknown>;
  const alvo = alvoValido(dados["alvo"]);
  if (alvo === null) {
    erro(res, 400, 'campo "alvo" deve ser um número entre 1 e 21');
    return;
  }

  if (caminho === "/api/analise") {
    const frente = corDoCampo(dados, "frente", res);
    if (!frente) return;
    const fundo = corDoCampo(dados, "fundo", res);
    if (!fundo) return;
    const simulacoes: Record<string, { frente: string; fundo: string }> = {};
    for (const tipo of TIPOS_DALTONISMO) {
      simulacoes[tipo] = {
        frente: paraHex(simularDaltonismo(frente, tipo)),
        fundo: paraHex(simularDaltonismo(fundo, tipo)),
      };
    }
    responderJson(res, 200, {
      analise: analisarPar(frente, fundo),
      ajuste: ajusteMinimo(frente, fundo, alvo),
      simulacoes,
    });
    return;
  }

  if (caminho === "/api/paleta") {
    const cores = coresDoCampo(dados, res);
    if (!cores) return;
    responderJson(res, 200, analisarPaleta(cores, alvo));
    return;
  }

  // /api/daltonismo
  const cores = coresDoCampo(dados, res);
  if (!cores) return;
  const simuladas: Record<string, string[]> = {};
  for (const tipo of TIPOS_DALTONISMO as TipoDaltonismo[]) {
    simuladas[tipo] = cores.map((c) => paraHex(simularDaltonismo(c, tipo)));
  }
  responderJson(res, 200, {
    cores: cores.map(paraHex),
    simuladas,
    confusoes: confusoes(cores),
  });
}

/** Cria o servidor (sem escutar) — os testes sobem numa porta livre. */
export function criarServidor(): Server {
  return createServer((req, res) => {
    tratar(req, res).catch(() => {
      if (!res.headersSent) erro(res, 400, "requisição não pôde ser processada");
      else res.end();
    });
  });
}

/** Sobe o servidor só em 127.0.0.1 na porta dada (padrão 4810). */
export function servir(porta = PORTA_PADRAO): Server {
  const servidor = criarServidor();
  servidor.listen(porta, "127.0.0.1", () => {
    console.log(`ARA 481 · Contraste — tabela de exame em http://127.0.0.1:${porta}/`);
    console.log("Só nesta máquina (127.0.0.1). Ctrl+C encerra a consulta.");
  });
  return servidor;
}
