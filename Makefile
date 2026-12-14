# Makefile do ARA 481 Contraste — contraste WCAG em TypeScript.
# Node 22+ com type stripping nativo: sem build, sem dependências.

.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara481 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara481 demo

grafico:
	./bin/ara481 grafico > assets/grafico.svg

serve:
	./bin/ara481 serve

assets:
	python3 tools/gerar_assets.py

check: test
	./bin/ara481 grafico > /tmp/ara481-grafico-check.svg
	diff assets/grafico.svg /tmp/ara481-grafico-check.svg
	./bin/ara481 demo > /dev/null

clean:
	rm -rf node_modules dist
