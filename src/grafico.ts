// ARA 481 · Contraste — gráfico SVG gerado pelo próprio código.
// Uma linha por par da demo: amostra com letras na cor da frente sobre
// o fundo, barra da razão (escala raiz quadrada, para o 21:1 não
// esmagar os pares perto do limiar) e as marcas AA 4,5 e AAA 7.
// Saída determinística, conferida byte a byte no CI.

import { relatorioDemo } from "./exemplo.ts";

function esc(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function n(v: number): string {
  return v.toFixed(1);
}

export function gerarGrafico(): string {
  const relatorio = relatorioDemo();
  const largura = 820;
  const altura = 460;
  const xBarra = 330;
  const larguraBarra = 360;
  const escala = (razao: number): number =>
    (Math.sqrt(Math.min(razao, 21)) / Math.sqrt(21)) * larguraBarra;

  const partes: string[] = [];
  partes.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}" role="img" aria-label="Razões de contraste dos pares da demo do ARA 481 Contraste">`,
  );
  partes.push(`<rect width="${largura}" height="${altura}" fill="#F5F0E6"/>`);
  partes.push(
    `<rect x="24" y="20" width="${largura - 48}" height="${altura - 40}" fill="#FFFFFF" stroke="#1A1A2E" stroke-width="3"/>`,
  );
  // Faixa duocromática da ótica: metade vermelha, metade verde.
  partes.push(`<rect x="24" y="20" width="${(largura - 48) / 2}" height="10" fill="#B00020"/>`);
  partes.push(
    `<rect x="${24 + (largura - 48) / 2}" y="20" width="${(largura - 48) / 2}" height="10" fill="#00695C"/>`,
  );
  partes.push(
    `<text x="48" y="66" font-family="Georgia, 'Times New Roman', serif" font-size="26" font-weight="bold" fill="#1A1A2E">ARA 481 · Contraste — exame da paleta da clínica</text>`,
  );
  partes.push(
    `<text x="48" y="90" font-family="Helvetica, Arial, sans-serif" font-size="13" fill="#444455">Razão WCAG 2.1 de cada par (barra em escala de raiz quadrada, teto 21:1)</text>`,
  );

  const y0 = 118;
  const passo = 38;
  relatorio.linhas.forEach((linha, i) => {
    const y = y0 + i * passo;
    // Amostra: letras de Snellen na cor da frente sobre o fundo.
    partes.push(
      `<rect x="48" y="${y - 20}" width="86" height="30" fill="${linha.fundo}" stroke="#CCCCCC"/>`,
    );
    partes.push(
      `<text x="91" y="${y + 2}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="19" font-weight="bold" letter-spacing="3" fill="${linha.frente}">EFP</text>`,
    );
    partes.push(
      `<text x="146" y="${y - 2}" font-family="Helvetica, Arial, sans-serif" font-size="12" fill="#1A1A2E">${esc(linha.rotulo)}</text>`,
    );
    partes.push(
      `<text x="146" y="${y + 13}" font-family="'Courier New', monospace" font-size="11" fill="#666677">${linha.frente} sobre ${linha.fundo}</text>`,
    );
    // Barra da razão.
    const corBarra = linha.aaNormal ? "#00695C" : linha.aaGrande ? "#F9A825" : "#B00020";
    partes.push(
      `<rect x="${xBarra}" y="${y - 14}" width="${larguraBarra}" height="16" fill="#EEEEF2"/>`,
    );
    partes.push(
      `<rect x="${xBarra}" y="${y - 14}" width="${n(escala(linha.razao))}" height="16" fill="${corBarra}"/>`,
    );
    partes.push(
      `<text x="${xBarra + larguraBarra + 12}" y="${y}" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="bold" fill="#1A1A2E">${linha.razao.toFixed(2).replace(".", ",")}:1</text>`,
    );
  });

  // Linhas de limiar sobre as barras.
  const yTopo = y0 - 26;
  const yBase = y0 + (relatorio.linhas.length - 1) * passo + 16;
  for (const [valor, rotulo, cor] of [
    [4.5, "AA 4,5", "#B00020"],
    [7, "AAA 7", "#1565C0"],
  ] as [number, string, string][]) {
    const x = xBarra + escala(valor);
    partes.push(
      `<line x1="${n(x)}" y1="${yTopo}" x2="${n(x)}" y2="${yBase}" stroke="${cor}" stroke-width="2" stroke-dasharray="5 4"/>`,
    );
    partes.push(
      `<text x="${n(x)}" y="${yBase + 18}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="12" font-weight="bold" fill="${cor}">${rotulo}</text>`,
    );
  }
  partes.push(
    `<text x="48" y="${altura - 34}" font-family="Helvetica, Arial, sans-serif" font-size="12" fill="#666677">${relatorio.aprovadosAA} de ${relatorio.linhas.length} pares passam no AA · gerado por bin/ara481 grafico, sem rede</text>`,
  );
  partes.push("</svg>");
  return partes.join("\n") + "\n";
}
