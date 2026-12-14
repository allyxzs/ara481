# ARA 481 · Contraste

![Demonstração do ARA 481 Contraste: tabela de exame de vista emoldurada na parede, letras de Snellen mudando de cor a cada par da paleta da clínica, bloco de receita ao lado com a razão e os carimbos AA/AAA, e caixa de lentes de prova embaixo](assets/demo.gif)

<p align="center">
  <img src="assets/logo.svg" width="120" alt="Logo do ARA 481 Contraste: tabela de Snellen emoldurada com faixa duocromática vermelha e verde e linhas de letras que encolhem">
</p>

<p align="center"><strong>Se não dá pra ler da cadeira, não passa no exame.</strong></p>

O **Contraste** é um exame de vista para as cores da sua interface. Ele
mede a razão de contraste WCAG 2.1 entre frente e fundo, carimba
AA/AAA, simula como o par aparece para quem tem protanopia,
deuteranopia, tritanopia ou acromatopsia, aponta os pares de uma
paleta que se confundem nessas visões e — quando o par reprova —
prescreve o **ajuste mínimo**: a menor mexida na luminosidade, com o
mesmo matiz, que faz o par passar. Também varre o seu CSS local
procurando pares `color`/`background` na mesma regra.

Tudo roda **na sua máquina**: sem nuvem, sem rede, sem telemetria.
O servidor web escuta só em `127.0.0.1:4810` e nenhuma cor sai daqui.

Faz parte da família **ARA 4xx**: ferramentas de dev locais e privadas,
cada número um agente especialista que roda na sua máquina, sem mandar
seu código pra nuvem.

![Print da tabela de Snellen com o cinza clássico #777777 sobre branco: 4,48:1, carimbos AA e AAA reprovados e o ajuste mínimo #767676 = 4,54:1 na receita](assets/print.png)

## O exame, em resumo

| Medida | Como é feita |
| --- | --- |
| Razão de contraste | Luminância relativa WCAG 2.1: `(L_claro + 0,05) / (L_escuro + 0,05)`, de 1:1 a 21:1 |
| Selos | AA texto normal ≥ 4,5:1 · AA grande/componentes ≥ 3:1 · AAA normal ≥ 7:1 · AAA grande ≥ 4,5:1 |
| Ajuste mínimo | Varre a luminosidade HSL da frente em passos de 0,1 ponto, nos dois sentidos, preservando matiz e saturação; fica com o menor \|ΔL\| que atinge o alvo |
| Daltonismo | Matrizes de Machado, Oliveira & Fernandes (2009), severidade 1,0, para protanopia/deuteranopia/tritanopia; acromatopsia pela luminância percebida |
| Confusões | Pares da paleta cujo ΔE (CIE76) cai abaixo de 12 sob simulação, mas era ≥ 12 na visão típica — a distinção existia e a simulação apagou |

Cores aceitas: `#RGB`, `#RRGGBB`, `#RRGGBBAA`, `rgb()`, `rgba()`,
`hsl()`, `hsla()` e nomes comuns em português e inglês (`vermelho`,
`azul`, `steelblue`…). Alfa é composto sobre branco — documentado,
não escondido. Cor que ele não reconhece, ele recusa: nunca chuta.

## A demo, com os números de verdade

`bin/ara481 demo` examina a paleta de uma clínica fictícia (tinta,
branco, o cinza do rodapé, vermelho do carimbo, verde da receita,
âmbar do aviso, azul do link e papel da ficha):

```
ARA 481 · Contraste — exame da paleta da clínica
6 de 8 pares passam no AA (4,5:1) · paleta de 8 cores: 18/56 pares ordenados passam no AA

#1A1A2E sobre #FFFFFF  17,06:1  AAA ✓        tinta no branco
#777777 sobre #FFFFFF  4,48:1  só AA grande cinza do rodapé no branco
  ajuste mínimo: #777777 → #767676 (escurecer 0,2 pontos de luminosidade) = 4,54:1
#B00020 sobre #FFFFFF  7,33:1  AAA ✓        vermelho do carimbo no branco
#00695C sobre #FFFFFF  6,61:1  AA ✓         verde da receita no branco
#F9A825 sobre #FFFFFF  1,97:1  REPROVADO    âmbar do aviso no branco
  ajuste mínimo: #F9A825 → #A76905 (escurecer 22,4 pontos de luminosidade) = 4,50:1
#1565C0 sobre #F5F0E6  5,06:1  AA ✓         azul do link no papel
#FFFFFF sobre #1565C0  5,75:1  AA ✓         branco no azul
#FFFFFF sobre #B00020  7,33:1  AAA ✓        branco no vermelho

Daltonismo: 5 confusão(ões) nas simulações:
  protanopia: #1A1A2E × #B00020 viram #161C2F × #141721 (ΔE 78,6 → 7)
  protanopia: #777777 × #00695C viram #777777 × #5C5C5C (ΔE 31,1 → 11)
  tritanopia: #00695C × #1565C0 viram #006F65 × #007980 (ΔE 68 → 11,4)
  acromatopsia: #B00020 × #00695C viram #383838 × #484848 (ΔE 97,5 → 7,1)
  acromatopsia: #00695C × #1565C0 viram #484848 × #575757 (ΔE 68 → 6,4)
```

Repare no caso clássico: `#777777` sobre branco dá **4,48:1** e
reprova no AA por um fio; escurecer 0,2 ponto de luminosidade leva a
`#767676` e **4,54:1** — o menor ajuste possível, e é exatamente o
que a receita prescreve.

![Gráfico do exame da demo: uma linha por par, com amostra de letras na cor da frente, barra da razão e as linhas de limiar AA 4,5 e AAA 7](assets/grafico.svg)

O gráfico acima é `assets/grafico.svg`, gerado pelo próprio código
(`bin/ara481 grafico`) e conferido **byte a byte** nos testes e no CI.

## Como rodar

Requer **Node ≥ 22.18** (TypeScript com type stripping nativo: sem
build, sem `npm install`, zero dependências).

```sh
bin/ara481 demo                                   # exame da paleta da clínica
bin/ara481 analise "#777777" "#FFFFFF"            # um par, com ajuste e simulações
bin/ara481 analise "#1565C0" "#1A1A2E" --alvo 7   # mirando o AAA
bin/ara481 paleta "#1A1A2E" "#FFFFFF" "#B00020" "#00695C"
bin/ara481 scan exemplo                           # pares color/background do CSS
bin/ara481 scan ./src --alvo 4.5 --json           # sua pasta, em JSON
bin/ara481 grafico > assets/grafico.svg           # regenera o gráfico
bin/ara481 serve                                  # tabela de Snellen em 127.0.0.1:4810
bin/ara481 help
```

Códigos de saída pensados para CI: **0** = passou no alvo,
**1** = reprovou, **2** = uso errado (cor inválida, comando
desconhecido…). `analise`, `paleta`, `scan` e `demo` aceitam
`--json`; `analise`, `paleta` e `scan` aceitam `--alvo`.

### Um par, na íntegra

```
$ bin/ara481 analise "#777777" "#FFFFFF"
#777777 sobre #FFFFFF — 4,48:1 (AA grande)
  AA normal (4,5:1) ✗ · AA grande/UI (3:1) ✓ · AAA normal (7:1) ✗ · AAA grande (4,5:1) ✗
  ajuste mínimo: #777777 → #767676 (escurecer 0,2 pontos de luminosidade) = 4,54:1
  protanopia     #777777 sobre #FFFFFF
  deuteranopia   #777777 sobre #FFFFFF
  tritanopia     #777777 sobre #FFFFFF
  acromatopsia   #777777 sobre #FFFFFF
```

(Cinza sobre branco não muda em simulação nenhuma — o problema dele
é só contraste mesmo.)

### Scan do seu CSS

O `scan` lê arquivos `.css`, `.scss`, `.less`, `.html`, `.vue`,
`.svelte`, `.ts`, `.tsx`, `.js`, `.jsx` e `.mjs` da pasta indicada
(ignora `node_modules`, `.git`, `dist`, `build`, `coverage`) e mede
cada regra que declara `color` e `background`/`background-color`
juntas — inclusive `style="..."` inline. No exemplo embutido:

```
$ bin/ara481 scan exemplo
scan: 1 arquivo(s) lidos · 6 par(es) cor/fundo · 4 atingem 4,50:1
  ✗ exemplo/clinica.css:14 .aviso — #F9A825 sobre #FFFFFF = 1,97:1 (reprovado)
      ajuste mínimo da frente: #F9A825 → #A76905 = 4,50:1
  ✗ exemplo/clinica.css:8 .rodape — #777777 sobre #FFFFFF = 4,48:1 (AA grande)
      ajuste mínimo da frente: #777777 → #767676 = 4,54:1
  ✓ exemplo/clinica.css:31 .link-ficha — #1565C0 sobre #F5F0E6 = 5,06:1 (AA)
  ✓ exemplo/clinica.css:25 .carimbo — #B00020 sobre #F5F0E6 = 6,45:1 (AA)
  ✓ exemplo/clinica.css:20 .botao-receita — #FFFFFF sobre #00695C = 6,61:1 (AA)
  ✓ exemplo/clinica.css:3 body — #1A1A2E sobre #FFFFFF = 17,06:1 (AAA)
```

## A tabela de exame (web)

`bin/ara481 serve` sobe a ótica em <http://127.0.0.1:4810/> — só
nesta máquina, sem fontes nem CDN externos, funciona offline:

- o **quadro de Snellen** emoldurado na parede, com faixa
  duocromática vermelha/verde, parafusos nos cantos e linhas de
  letras que encolhem de 20/200 a 20/20 — as letras vestem a cor da
  frente e o quadro, a do fundo;
- o **bloco de receita** ao lado: escolha as cores (seletor ou hex),
  o alvo do exame e a visão simulada; a razão e os carimbos AA/AAA
  atualizam na hora, e o ajuste mínimo vem com botão *Aplicar*;
- a **caixa de lentes de prova** embaixo, com a paleta da clínica:
  clique põe a lente nas letras, Alt+clique (ou botão direito) põe
  no fundo.

### API JSON

| Rota | Método | O que devolve |
| --- | --- | --- |
| `/` | GET | a tabela de Snellen (HTML) |
| `/api/saude` | GET | `{ ok, agente, porta }` |
| `/api/demo` | GET | o relatório completo da demo |
| `/api/grafico.svg` | GET | o gráfico SVG da demo |
| `/api/analise` | POST | `{ frente, fundo, alvo? }` → razão, selos, ajuste mínimo e simulações |
| `/api/paleta` | POST | `{ cores, alvo? }` → todos os pares ordenados, contagem e confusões |
| `/api/daltonismo` | POST | `{ cores }` → cores simuladas nos 4 tipos + confusões |

Erros são JSON com `{ "erro": "..." }`: **400** para JSON/cor/alvo
inválidos, **404** para rota desconhecida e **405** (com `Allow`)
para método errado.

```sh
curl -s http://127.0.0.1:4810/api/analise \
  -H 'Content-Type: application/json' \
  -d '{"frente":"#777777","fundo":"#FFFFFF"}'
# → analise.razao 4.48 · ajuste.ajustada "#767676" · simulacoes nos 4 tipos
```

## Testes

```sh
make test        # ou: node --test tests/*.test.ts
make check       # testes + gráfico byte a byte + demo
make demo        # o exame da clínica
make assets      # regenera print.png e demo.gif (requer Pillow)
```

São **31 testes** em três arquivos — núcleo de cor (âncoras WCAG
conhecidas: preto/branco 21:1, `#777777` 4,48 reprova, `#767676`
4,54 passa), CLI/demo/gráfico/scan e servidor (200/400/404/405) —
todos com a stdlib do Node, sem dependências. A demo é determinística
e não depende de git, relógio nem mtime: o mesmo exame em qualquer
clone.

## Estrutura

```
bin/ara481            lançador (sh → node src/main.ts)
src/cores.ts          leitura de cor, WCAG, daltonismo, ΔE, ajuste mínimo, paleta
src/exemplo.ts        paleta da clínica e o relatório da demo
src/scan.ts           varredura de pares color/background em arquivos locais
src/grafico.ts        SVG determinístico do exame
src/pagina.ts         a tabela de Snellen (HTML/CSS/JS à mão, offline)
src/servidor.ts       servidor 127.0.0.1:4810 e API JSON
src/main.ts           CLI: demo · analise · paleta · scan · grafico · serve · help
exemplo/clinica.css   CSS de exemplo para o scan
tests/                cores · cli · servidor
tools/gerar_assets.py print.png e demo.gif a partir da saída real da demo (Pillow)
assets/               logo.svg · grafico.svg · print.png · demo.gif
```

## Limitações honestas

- **WCAG 2.1, não APCA.** A razão é a clássica das diretrizes
  atuais; o modelo APCA (WCAG 3, ainda rascunho) pode discordar em
  pares com fundo escuro. Se um dia ele virar norma, entra como modo
  novo — não como troca silenciosa.
- **O ajuste mexe só na frente.** Se nem preto nem branco naquele
  matiz alcançam o alvo contra o fundo, ele diz `inalcançável`,
  entrega o melhor extremo e sugere trocar o fundo também. Não
  inventa um matiz novo pela suas costas.
- **Alfa é composto sobre branco.** `#00000080` vira o cinza que ele
  seria sobre uma página branca; sobre outro fundo, o número muda.
  Informe a cor já composta se o fundo real for outro.
- **Daltonismo é simulação, não diagnóstico.** Matrizes de Machado
  et al. (2009) em severidade máxima (dicromacia); anomalias leves
  enxergam mais distinção do que a simulação mostra.
- **O scan é textual, não um motor CSS.** Ele casa `color` +
  `background` na mesma regra ou no mesmo `style` inline; não resolve
  cascata, herança, variáveis `var(--x)` nem temas. Par que só existe
  depois da cascata, ele não vê — e não finge que viu.
- **Nomes de cor são um subconjunto** (os comuns em pt/en), não os
  148 nomes CSS. Hex, `rgb()` e `hsl()` cobrem o resto.

## Licença

MIT © 2026 allyxzs — veja [LICENSE](LICENSE).
