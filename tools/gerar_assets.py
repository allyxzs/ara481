#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460) do ARA 481 Contraste.

Os números e cores vêm da saída real de `bin/ara481 demo --json` —
nada é digitado à mão aqui. A cena é a tabela de exame de vista:
quadro de Snellen emoldurado na parede, bloco de receita ao lado e a
caixa de lentes de prova embaixo. Requer Pillow (só para os assets;
a ferramenta em si é TypeScript sem dependências).
"""

import json
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
LARGURA, ALTURA = 820, 460

SERIF_B = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
SANS_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"


def fonte(caminho, tamanho):
    return ImageFont.truetype(caminho, tamanho)


def hex_rgb(texto):
    texto = texto.lstrip("#")
    return tuple(int(texto[i:i + 2], 16) for i in (0, 2, 4))


def fmt(valor):
    return f"{valor:.2f}".replace(".", ",")


LINHAS_SNELLEN = [
    ("E", 64, "20/200"),
    ("F P", 44, "20/100"),
    ("T O Z", 33, "20/70"),
    ("L P E D", 25, "20/50"),
    ("P E C F D", 19, "20/40"),
    ("E D F C Z P", 15, "20/30"),
    ("F E L O P Z D", 11, "20/20"),
]


def desenhar_cena(demo, linha, rotulo_extra=""):
    img = Image.new("RGB", (LARGURA, ALTURA), (207, 220, 207))
    d = ImageDraw.Draw(img)
    # Parede com listras discretas.
    for x in range(0, LARGURA, 72):
        d.line([(x, 0), (x, ALTURA)], fill=(198, 212, 198), width=2)
    d.rectangle([0, ALTURA - 64, LARGURA, ALTURA], fill=(185, 198, 180))

    frente = hex_rgb(linha["frente"])
    fundo = hex_rgb(linha["fundo"])

    # Quadro de Snellen emoldurado.
    qx, qy, qw, qh = 28, 24, 500, 356
    d.rectangle([qx + 6, qy + 10, qx + qw + 6, qy + qh + 10], fill=(150, 165, 150))
    d.rectangle([qx, qy, qx + qw, qy + qh], fill=(43, 33, 24))
    d.rectangle([qx + 10, qy + 10, qx + qw - 10, qy + qh - 10], fill=fundo)
    # Faixa duocromática.
    meio = qx + qw // 2
    d.rectangle([qx + 10, qy + 10, meio, qy + 24], fill=(198, 40, 40))
    d.rectangle([meio, qy + 10, qx + qw - 10, qy + 24], fill=(46, 125, 50))
    # Parafusos nos cantos da moldura.
    for px, py in [(qx + 5, qy + 5), (qx + qw - 5, qy + 5),
                   (qx + 5, qy + qh - 5), (qx + qw - 5, qy + qh - 5)]:
        d.ellipse([px - 5, py - 5, px + 5, py + 5], fill=(201, 168, 106),
                  outline=(76, 66, 50))
        d.line([px - 4, py + 3, px + 4, py - 3], fill=(76, 66, 50), width=2)

    y = qy + 30
    for letras, tamanho, acuidade in LINHAS_SNELLEN:
        f = fonte(SERIF_B, tamanho)
        caixa = d.textbbox((0, 0), letras, font=f)
        largura_texto = caixa[2] - caixa[0]
        d.text((qx + (qw - largura_texto) / 2 - 14, y), letras, font=f, fill=frente)
        d.text((qx + qw - 58, y + tamanho // 3), acuidade,
               font=fonte(SANS, 10), fill=frente)
        y += tamanho + 9
        if letras != LINHAS_SNELLEN[-1][0]:
            d.line([(qx + 26, y - 5), (qx + qw - 26, y - 5)],
                   fill=(170, 170, 170), width=1)
    d.rectangle([qx + 10, qy + qh - 30, qx + qw - 10, qy + qh - 25],
                fill=(198, 40, 40))
    d.rectangle([qx + 10, qy + qh - 22, qx + qw - 10, qy + qh - 17],
                fill=(46, 125, 50))

    # Bloco de receita ao lado.
    rx, ry, rw, rh = 552, 24, 240, 356
    d.rectangle([rx + 5, ry + 8, rx + rw + 5, ry + rh + 8], fill=(150, 165, 150))
    d.rectangle([rx, ry, rx + rw, ry + rh], fill=(255, 253, 244),
                outline=(216, 207, 174), width=2)
    d.text((rx + 16, ry + 12), "ÓTICA LOCAL · :4810", font=fonte(SANS_B, 10),
           fill=(119, 104, 63))
    d.text((rx + 16, ry + 28), "Receita do exame", font=fonte(SERIF_B, 19),
           fill=(35, 35, 46))
    d.line([(rx + 16, ry + 56), (rx + rw - 16, ry + 56)], fill=(176, 0, 32), width=3)
    d.text((rx + rw - 34, ry + 8), "Rx", font=fonte(SERIF_B, 30), fill=(176, 0, 32))

    d.text((rx + 16, ry + 70), linha["rotulo"], font=fonte(SANS_B, 13),
           fill=(35, 35, 46))
    d.rectangle([rx + 16, ry + 94, rx + 44, ry + 122], fill=frente,
                outline=(138, 125, 99))
    d.text((rx + 52, ry + 100), linha["frente"], font=fonte(MONO, 14),
           fill=(35, 35, 46))
    d.text((rx + 16, ry + 128), "sobre", font=fonte(SANS, 12), fill=(90, 90, 100))
    d.rectangle([rx + 16, ry + 148, rx + 44, ry + 176], fill=fundo,
                outline=(138, 125, 99))
    d.text((rx + 52, ry + 154), linha["fundo"], font=fonte(MONO, 14),
           fill=(35, 35, 46))

    d.text((rx + 16, ry + 192), f"{fmt(linha['razao'])}:1",
           font=fonte(SERIF_B, 42), fill=(35, 35, 46))
    # Carimbos AA / AAA.
    for i, (rotulo, ok) in enumerate([
        ("AA ✓" if linha["aaNormal"] else "AA ✗", linha["aaNormal"]),
        ("AAA ✓" if linha["aaaNormal"] else "AAA ✗", linha["aaaNormal"]),
    ]):
        cor = (0, 105, 92) if ok else (176, 0, 32)
        cx = rx + 16 + i * 92
        d.rounded_rectangle([cx, ry + 248, cx + 82, ry + 276], radius=4,
                            outline=cor, width=3)
        f = fonte(SANS_B, 15)
        caixa = d.textbbox((0, 0), rotulo, font=f)
        d.text((cx + (82 - (caixa[2] - caixa[0])) / 2, ry + 254), rotulo,
               font=f, fill=cor)

    ajuste = linha["ajuste"]
    if ajuste["direcao"] != "nenhuma":
        d.text((rx + 16, ry + 290), "ajuste mínimo:", font=fonte(SANS, 12),
               fill=(90, 90, 100))
        d.rectangle([rx + 16, ry + 310, rx + 40, ry + 334],
                    fill=hex_rgb(ajuste["ajustada"]), outline=(138, 125, 99))
        d.text((rx + 48, ry + 314),
               f"{ajuste['ajustada']} = {fmt(ajuste['razaoAjustada'])}:1",
               font=fonte(MONO, 13), fill=(35, 35, 46))
    else:
        d.text((rx + 16, ry + 292), "sem ajuste: já passa", font=fonte(SANS, 13),
               fill=(0, 105, 92))
        d.text((rx + 16, ry + 312), "no alvo AA (4,5:1)", font=fonte(SANS, 13),
               fill=(0, 105, 92))

    # Caixa de lentes de prova embaixo, com a paleta da demo.
    lx, ly, lw, lh = 28, 394, LARGURA - 56, 50
    d.rounded_rectangle([lx, ly, lx + lw, ly + lh], radius=6, fill=(69, 51, 34))
    d.text((lx + 16, ly + 17), "lentes de prova", font=fonte(SERIF_B, 14),
           fill=(240, 230, 210))
    x = lx + 150
    for hex_cor in demo["paleta"]:
        d.ellipse([x, ly + 8, x + 34, ly + 42], fill=hex_rgb(hex_cor),
                  outline=(201, 168, 106), width=4)
        x += 58
    d.text((x + 2, ly + 17),
           f"{demo['aprovadosAA']}/{len(demo['linhas'])} pares no AA",
           font=fonte(SANS_B, 13), fill=(240, 230, 210))

    if rotulo_extra:
        d.text((qx + 14, qy + qh + 8), rotulo_extra, font=fonte(SANS_B, 12),
               fill=(60, 74, 60))
    return img


def main():
    saida = subprocess.run(
        [str(RAIZ / "bin" / "ara481"), "demo", "--json"],
        capture_output=True, text=True, check=True,
    )
    demo = json.loads(saida.stdout)
    linhas = demo["linhas"]
    assert len(linhas) == 8, linhas

    assets = RAIZ / "assets"
    assets.mkdir(exist_ok=True)

    # Print: o caso clássico, cinza #777777 reprovando por um fio.
    classico = next(l for l in linhas if l["frente"] == "#777777")
    print_img = desenhar_cena(demo, classico)
    print_img.save(assets / "print.png")
    print(f"print.png {print_img.size} — {classico['frente']} {fmt(classico['razao'])}:1")

    # GIF: o exame passa por todos os pares da clínica.
    quadros = [desenhar_cena(demo, linha) for linha in linhas]
    quadros[0].save(
        assets / "demo.gif",
        save_all=True,
        append_images=quadros[1:],
        duration=1100,
        loop=0,
    )
    print(f"demo.gif {quadros[0].size} — {len(quadros)} quadros")
    return 0


if __name__ == "__main__":
    sys.exit(main())
