# Changelog — ARA 481 · Contraste

## 1.0.0 — 2026-12-14

- Primeira versão: exame de contraste WCAG 2.1 entre cores, 100% local.
- CLI `demo`, `analise`, `paleta`, `scan`, `grafico`, `serve` e `help`,
  com `--json`, `--alvo` e códigos de saída 0/1/2.
- Ajuste mínimo de luminosidade (HSL) preservando matiz e saturação.
- Simulação de protanopia, deuteranopia, tritanopia e acromatopsia
  (matrizes de Machado et al. 2009) com detecção de confusões por ΔE.
- Scan de pares `color`/`background` em CSS, HTML e JSX locais.
- Tabela de exame de vista de ótica (letras de Snellen) em
  `127.0.0.1:4810`, com API JSON 200/400/404/405 e zero CDN.
- Gráfico SVG determinístico gerado pelo próprio código e conferido
  byte a byte nos testes e no CI.
