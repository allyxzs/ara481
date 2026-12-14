// ARA 481 · Contraste — a página é uma tabela de exame de vista de ótica:
// quadro branco emoldurado na parede, faixa duocromática vermelha/verde,
// linhas de letras de Snellen que encolhem, acuidade na margem e, ao lado,
// o bloco de receita onde o examinador troca as cores e lê o veredito.
// CSS/JS desenhados à mão, fontes do sistema, zero CDN, funciona offline.

import { PALETA_DEMO, relatorioDemo } from "./exemplo.ts";

export function gerarPagina(): string {
  const demo = relatorioDemo();
  const paletaJson = JSON.stringify(PALETA_DEMO);
  const resumoDemo =
    `${demo.aprovadosAA} de ${demo.linhas.length} pares da paleta da clínica passam no AA`;
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 481 · Contraste — exame de vista das suas cores</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh;
    font-family: Helvetica, Arial, sans-serif; color: #23232e;
    background:
      repeating-linear-gradient(90deg, rgba(0,0,0,.025) 0 2px, transparent 2px 72px),
      linear-gradient(180deg, #dfe8dd 0%, #cfdccf 62%, #b9c6b4 100%);
  }
  .parede { max-width: 1080px; margin: 0 auto; padding: 26px 18px 0; }
  header { display: flex; align-items: baseline; gap: 14px; flex-wrap: wrap; }
  header h1 {
    font-family: Georgia, "Times New Roman", serif; font-size: 30px;
    margin: 0; letter-spacing: .5px;
  }
  header h1 .num { color: #b00020; }
  header p { margin: 0; font-style: italic; color: #3c4a3c; }
  .sala {
    display: grid; grid-template-columns: minmax(0, 1fr) 308px;
    gap: 22px; align-items: start; margin-top: 18px;
  }
  @media (max-width: 840px) { .sala { grid-template-columns: 1fr; } }

  /* ---- o quadro de Snellen ---- */
  .quadro {
    position: relative; border: 10px solid #2b2118; border-radius: 4px;
    box-shadow: 0 18px 34px rgba(30,40,30,.35), inset 0 0 0 2px #574433;
    padding: 0 34px 18px; overflow: hidden;
    transition: background-color .25s ease;
  }
  .parafuso {
    position: absolute; width: 13px; height: 13px; border-radius: 50%;
    background: radial-gradient(circle at 35% 35%, #e8e2d4, #8a7d63 70%);
    box-shadow: inset 0 0 2px rgba(0,0,0,.6);
  }
  .parafuso::after {
    content: ""; position: absolute; left: 1px; right: 1px; top: 5.5px;
    height: 2px; background: #4c4232; transform: rotate(38deg);
  }
  .p1 { top: -8px; left: -8px; } .p2 { top: -8px; right: -8px; }
  .p3 { bottom: -8px; left: -8px; } .p4 { bottom: -8px; right: -8px; }
  .duocromo { display: flex; height: 16px; margin: 0 -34px 6px; }
  .duocromo .vermelho { flex: 1; background: #c62828; }
  .duocromo .verde { flex: 1; background: #2e7d32; }
  .linha {
    display: flex; align-items: center; justify-content: space-between;
    border-bottom: 1px solid rgba(128,128,128,.35); padding: 2px 0;
  }
  .linha:last-of-type { border-bottom: none; }
  .letras {
    font-family: Georgia, "Times New Roman", serif; font-weight: bold;
    letter-spacing: .22em; line-height: 1.12; text-align: center; flex: 1;
    transition: color .25s ease; user-select: none;
  }
  .acuidade {
    font-size: 11px; width: 44px; text-align: right; opacity: .75;
    font-variant-numeric: tabular-nums;
  }
  .rodape-quadro {
    display: flex; justify-content: space-between; margin-top: 8px;
    font-size: 11px; letter-spacing: .14em; text-transform: uppercase;
  }
  .linha-vermelha { height: 5px; background: #c62828; margin: 10px -34px 0; }
  .linha-verde { height: 5px; background: #2e7d32; margin: 3px -34px 0; }

  /* ---- bloco de receita ---- */
  .receita {
    background: linear-gradient(180deg, #fffdf4, #f7f1dc);
    border: 1px solid #d8cfae; border-radius: 3px;
    box-shadow: 0 10px 22px rgba(30,40,30,.28);
    padding: 16px 18px 18px; position: relative;
  }
  .receita::before {
    content: "Rx"; position: absolute; top: 6px; right: 14px;
    font-family: Georgia, serif; font-size: 34px; color: #b00020; opacity: .8;
  }
  .receita h2 {
    font-family: Georgia, serif; font-size: 18px; margin: 0 0 2px;
    border-bottom: 2px solid #b00020; padding-bottom: 6px;
  }
  .receita .clinica { font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: #77683f; }
  label { display: block; font-size: 12px; font-weight: bold; margin: 14px 0 5px; letter-spacing: .04em; }
  .campo-cor { display: flex; gap: 8px; align-items: center; }
  input[type="color"] {
    width: 52px; height: 38px; padding: 2px; border: 1px solid #b9ac83;
    background: #fff; cursor: pointer;
  }
  input[type="text"], select {
    flex: 1; min-width: 0; height: 38px; padding: 0 10px; font-size: 15px;
    font-family: "Courier New", monospace; border: 1px solid #b9ac83;
    background: #fffef8; color: #23232e;
  }
  select { font-family: Helvetica, Arial, sans-serif; width: 100%; }
  .visoes { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
  .visoes button, .aplicar {
    font: inherit; font-size: 12.5px; padding: 7px 10px; cursor: pointer;
    border: 1.5px solid #2b2118; border-radius: 999px; background: #fffef8;
  }
  .visoes button[aria-pressed="true"] { background: #2b2118; color: #f7f1dc; }
  .veredito { margin-top: 16px; text-align: center; }
  .razao {
    font-family: Georgia, serif; font-size: 44px; font-weight: bold; line-height: 1;
  }
  .carimbos { display: flex; gap: 8px; justify-content: center; margin-top: 10px; flex-wrap: wrap; }
  .carimbo {
    font-size: 12px; font-weight: bold; letter-spacing: .08em;
    border: 2.5px solid currentColor; border-radius: 4px; padding: 4px 9px;
    transform: rotate(-2deg); text-transform: uppercase;
  }
  .carimbo.ok { color: #00695c; }
  .carimbo.falha { color: #b00020; transform: rotate(1.5deg); opacity: .85; }
  .ajuste {
    margin-top: 14px; border-top: 1px dashed #b9ac83; padding-top: 12px;
    font-size: 13.5px; line-height: 1.5;
  }
  .ajuste .amostra {
    display: inline-block; width: 22px; height: 22px; vertical-align: -6px;
    border: 1px solid #8a7d63; margin: 0 4px;
  }
  .aplicar { margin-top: 8px; background: #00695c; color: #fff; border-color: #004d40; font-weight: bold; }
  .erro { color: #b00020; font-weight: bold; margin-top: 12px; min-height: 1.2em; }

  /* ---- caixa de lentes de prova ---- */
  .lentes {
    margin-top: 22px; background: linear-gradient(180deg, #5d4630, #453322);
    border-radius: 6px; padding: 14px 18px 16px; color: #f0e6d2;
    box-shadow: 0 14px 26px rgba(30,40,30,.35);
  }
  .lentes h2 { font-family: Georgia, serif; font-size: 16px; margin: 0 0 4px; }
  .lentes p { margin: 0 0 12px; font-size: 12.5px; color: #d9c9a8; }
  .fileira { display: flex; gap: 14px; flex-wrap: wrap; }
  .lente {
    width: 64px; text-align: center; background: none; border: none;
    color: inherit; cursor: pointer; font: inherit; padding: 0;
  }
  .lente .aro {
    width: 56px; height: 56px; margin: 0 auto; border-radius: 50%;
    border: 5px solid #c9a86a; box-shadow: inset 0 0 0 2px rgba(0,0,0,.35), 0 3px 6px rgba(0,0,0,.4);
    position: relative;
  }
  .lente .aro::after {
    content: ""; position: absolute; right: -14px; top: 24px;
    width: 12px; height: 5px; background: #c9a86a; border-radius: 2px;
  }
  .lente span { display: block; margin-top: 6px; font-size: 10.5px; font-family: "Courier New", monospace; }
  .lente:focus-visible .aro, .visoes button:focus-visible, .aplicar:focus-visible {
    outline: 3px solid #1565c0; outline-offset: 2px;
  }
  footer {
    margin-top: 20px; padding: 12px 0 26px; font-size: 12.5px; color: #3c4a3c;
    border-top: 1px solid rgba(60,74,60,.35);
  }
  code { font-family: "Courier New", monospace; }
</style>
</head>
<body>
<div class="parede">
  <header>
    <h1><span class="num">ARA 481</span> · Contraste</h1>
    <p>Se não dá pra ler da cadeira, não passa no exame.</p>
  </header>

  <div class="sala">
    <section class="quadro" id="quadro" aria-label="Tabela de Snellen com as cores escolhidas">
      <span class="parafuso p1"></span><span class="parafuso p2"></span>
      <span class="parafuso p3"></span><span class="parafuso p4"></span>
      <div class="duocromo"><div class="vermelho"></div><div class="verde"></div></div>
      <div class="linha"><div class="letras" style="font-size:96px">E</div><div class="acuidade">20/200</div></div>
      <div class="linha"><div class="letras" style="font-size:66px">F P</div><div class="acuidade">20/100</div></div>
      <div class="linha"><div class="letras" style="font-size:48px">T O Z</div><div class="acuidade">20/70</div></div>
      <div class="linha"><div class="letras" style="font-size:36px">L P E D</div><div class="acuidade">20/50</div></div>
      <div class="linha"><div class="letras" style="font-size:28px">P E C F D</div><div class="acuidade">20/40</div></div>
      <div class="linha"><div class="letras" style="font-size:21px">E D F C Z P</div><div class="acuidade">20/30</div></div>
      <div class="linha"><div class="letras" style="font-size:16px">F E L O P Z D</div><div class="acuidade">20/20</div></div>
      <div class="linha-vermelha"></div>
      <div class="linha-verde"></div>
      <div class="rodape-quadro"><span id="rotulo-par">#777777 sobre #FFFFFF</span><span>WCAG 2.1</span></div>
    </section>

    <aside class="receita" aria-label="Receita do exame">
      <div class="clinica">Ótica local · 127.0.0.1:4810</div>
      <h2>Receita do exame</h2>

      <label for="frente-texto">Cor das letras (frente)</label>
      <div class="campo-cor">
        <input type="color" id="frente-cor" value="#777777" aria-label="Escolher cor das letras">
        <input type="text" id="frente-texto" value="#777777" spellcheck="false">
      </div>

      <label for="fundo-texto">Cor do quadro (fundo)</label>
      <div class="campo-cor">
        <input type="color" id="fundo-cor" value="#FFFFFF" aria-label="Escolher cor do fundo">
        <input type="text" id="fundo-texto" value="#FFFFFF" spellcheck="false">
      </div>

      <label for="alvo">Alvo do exame</label>
      <select id="alvo">
        <option value="3">AA grande / componentes — 3:1</option>
        <option value="4.5" selected>AA texto normal — 4,5:1</option>
        <option value="7">AAA texto normal — 7:1</option>
      </select>

      <label>Olhar com a visão de quem tem…</label>
      <div class="visoes" id="visoes">
        <button type="button" data-visao="normal" aria-pressed="true">visão típica</button>
        <button type="button" data-visao="protanopia" aria-pressed="false">protanopia</button>
        <button type="button" data-visao="deuteranopia" aria-pressed="false">deuteranopia</button>
        <button type="button" data-visao="tritanopia" aria-pressed="false">tritanopia</button>
        <button type="button" data-visao="acromatopsia" aria-pressed="false">acromatopsia</button>
      </div>

      <div class="veredito" aria-live="polite">
        <div class="razao" id="razao">—</div>
        <div class="carimbos" id="carimbos"></div>
      </div>
      <div class="ajuste" id="ajuste"></div>
      <p class="erro" id="erro" role="alert"></p>
    </aside>
  </div>

  <section class="lentes" aria-label="Caixa de lentes de prova com a paleta da clínica">
    <h2>Caixa de lentes de prova — paleta da clínica</h2>
    <p>${resumoDemo}. Clique numa lente para pô-la nas letras; Alt+clique (ou clique com o botão direito) põe no fundo.</p>
    <div class="fileira" id="fileira"></div>
  </section>

  <footer>
    Tudo roda nesta máquina: o exame chama <code>POST /api/analise</code> no
    servidor local e nenhuma cor sai daqui. Também há
    <code>bin/ara481 analise "#777777" "#FFFFFF"</code>,
    <code>paleta</code>, <code>scan &lt;pasta&gt;</code> e <code>demo</code> no terminal.
  </footer>
</div>

<script>
"use strict";
var PALETA = ${paletaJson};
var estado = { visao: "normal", ultimo: null };

function el(id) { return document.getElementById(id); }
function fmt(v) { return v.toFixed(2).replace(".", ","); }

var fileira = el("fileira");
PALETA.forEach(function (hex) {
  var b = document.createElement("button");
  b.type = "button";
  b.className = "lente";
  b.title = hex + " — clique: letras · Alt+clique: fundo";
  b.innerHTML = '<div class="aro" style="background:' + hex + '"></div><span>' + hex + "</span>";
  b.addEventListener("click", function (ev) {
    if (ev.altKey) definirFundo(hex); else definirFrente(hex);
    examinar();
  });
  b.addEventListener("contextmenu", function (ev) {
    ev.preventDefault();
    definirFundo(hex);
    examinar();
  });
  fileira.appendChild(b);
});

function definirFrente(hex) { el("frente-texto").value = hex; el("frente-cor").value = hex; }
function definirFundo(hex) { el("fundo-texto").value = hex; el("fundo-cor").value = hex; }

function pintar() {
  var r = estado.ultimo;
  if (!r) return;
  var frente = r.analise.frente, fundo = r.analise.fundo;
  if (estado.visao !== "normal" && r.simulacoes[estado.visao]) {
    frente = r.simulacoes[estado.visao].frente;
    fundo = r.simulacoes[estado.visao].fundo;
  }
  el("quadro").style.backgroundColor = fundo;
  var letras = document.querySelectorAll(".letras");
  letras.forEach(function (n) { n.style.color = frente; });
  document.querySelectorAll(".acuidade, .rodape-quadro").forEach(function (n) {
    n.style.color = frente;
  });
  el("rotulo-par").textContent =
    r.analise.frente + " sobre " + r.analise.fundo +
    (estado.visao === "normal" ? "" : " · simulando " + estado.visao);
}

function carimbo(rotulo, ok) {
  return '<span class="carimbo ' + (ok ? "ok" : "falha") + '">' +
    rotulo + (ok ? " ✓" : " ✗") + "</span>";
}

function mostrar(r) {
  estado.ultimo = r;
  el("erro").textContent = "";
  el("razao").textContent = fmt(r.analise.razao) + ":1";
  el("carimbos").innerHTML =
    carimbo("AA", r.analise.aaNormal) +
    carimbo("AA grande", r.analise.aaGrande) +
    carimbo("AAA", r.analise.aaaNormal);
  var a = r.ajuste;
  var caixa = el("ajuste");
  if (a.direcao === "nenhuma") {
    caixa.innerHTML = "Sem ajuste: o par já atinge o alvo de " +
      fmt(a.alvo) + ":1. Pode assinar a receita.";
  } else if (!a.alcancavel) {
    caixa.innerHTML = "Nem escurecendo nem clareando só as letras se chega a " +
      fmt(a.alvo) + ":1 contra esse fundo — o melhor extremo é " +
      '<span class="amostra" style="background:' + a.ajustada + '"></span><code>' +
      a.ajustada + "</code> (" + fmt(a.razaoAjustada) + ":1). Troque o fundo também.";
  } else {
    caixa.innerHTML = "Ajuste mínimo: " + a.direcao + " as letras de <code>" +
      a.original + '</code> para <span class="amostra" style="background:' +
      a.ajustada + '"></span><code>' + a.ajustada + "</code> (" +
      Math.abs(a.deltaL).toFixed(1).replace(".", ",") +
      " pontos de luminosidade, mesmo matiz) e o par vai a " +
      fmt(a.razaoAjustada) + ":1." +
      '<br><button type="button" class="aplicar" id="aplicar">Aplicar o ajuste</button>';
    el("aplicar").addEventListener("click", function () {
      definirFrente(a.ajustada);
      examinar();
    });
  }
  pintar();
}

function examinar() {
  var corpo = {
    frente: el("frente-texto").value.trim(),
    fundo: el("fundo-texto").value.trim(),
    alvo: Number(el("alvo").value)
  };
  fetch("/api/analise", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corpo)
  }).then(function (resp) {
    return resp.json().then(function (dados) {
      if (!resp.ok) throw new Error(dados.erro || ("HTTP " + resp.status));
      mostrar(dados);
    });
  }).catch(function (e) {
    el("erro").textContent = "Não deu para examinar: " + e.message;
  });
}

["frente", "fundo"].forEach(function (lado) {
  el(lado + "-cor").addEventListener("input", function (ev) {
    el(lado + "-texto").value = ev.target.value.toUpperCase();
    examinar();
  });
  el(lado + "-texto").addEventListener("change", examinar);
});
el("alvo").addEventListener("change", examinar);
el("visoes").addEventListener("click", function (ev) {
  var botao = ev.target.closest("button[data-visao]");
  if (!botao) return;
  estado.visao = botao.getAttribute("data-visao");
  document.querySelectorAll("#visoes button").forEach(function (b) {
    b.setAttribute("aria-pressed", String(b === botao));
  });
  pintar();
});

examinar();
</script>
</body>
</html>
`;
}
