"""Allège les polices Fontsource servies par le site.

Pour chaque police : sous-ensemble latin de Fontsource (plus les flèches du texte),
sans les instructions de hinting, et axe de graisse ramené aux graisses utilisées.
Les fichiers produits vont dans src/app/fonts/, avec la licence SIL OFL de chaque police.
Les icônes Tabler (licence MIT) de la Boussole sont réduites à celles que son moteur nomme.

Usage, après une mise à jour des paquets @fontsource :
    python3 -m pip install fonttools brotli
    python3 scripts/subset-fonts.py
"""

import json
import re
import shutil
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "app" / "fonts"

# (fichier produit, paquet, fichier source, plage de graisse à garder ou None si statique)
FONTS = [
    ("anton.woff2", "@fontsource/anton", "anton-latin-400-normal.woff2", None),
    ("archivo.woff2", "@fontsource-variable/archivo",
     "archivo-latin-wght-normal.woff2", (400, 700)),
    ("ibm-plex-mono.woff2", "@fontsource/ibm-plex-mono",
     "ibm-plex-mono-latin-500-normal.woff2", None),
]

# Flèches ← ↑ → ↓ : le texte du site en contient, le sous-ensemble latin seulement deux.
EXTRA_UNICODES = "U+2190-2193"

# Espace fine insécable (U+202F) de la typographie française, avant « : ; ? ! » et dans
# les guillemets : aucune de ces polices ne la dessine. Sans elle, chaque occurrence
# part chercher une police système, ce qui alourdit la mise en page. Elle reprend le
# glyphe de l'espace fine (U+2009), ou à défaut de l'espace.
NARROW_NBSP = 0x202F
NARROW_NBSP_SOURCES = (0x2009, 0x0020)


def add_narrow_nbsp(font: TTFont) -> None:
    cmap = font.getBestCmap()
    if NARROW_NBSP in cmap:
        return
    glyph = next(cmap[code] for code in NARROW_NBSP_SOURCES if code in cmap)
    for table in font["cmap"].tables:
        if table.isUnicode():
            table.cmap[NARROW_NBSP] = glyph

# Images de partage (next/og) : Satori ne lit ni le WOFF2 ni les polices variables,
# d'où des TTF statiques, une graisse chacun.
OG_FONTS = [
    ("anton-400.ttf", "@fontsource/anton", "anton-latin-400-normal.woff2", None),
    ("archivo-600.ttf", "@fontsource-variable/archivo", "archivo-latin-wght-normal.woff2", 600),
]

# Brief PDF (jsPDF) : les mêmes polices en TTF, téléchargées seulement à l'enregistrement.
PDF_OUT = ROOT / "public" / "jeu" / "polices"
PDF_FONTS = [
    ("anton.ttf", "@fontsource/anton", "anton-latin-400-normal.woff2", None),
    ("archivo-500.ttf", "@fontsource-variable/archivo", "archivo-latin-wght-normal.woff2", 500),
    ("archivo-700.ttf", "@fontsource-variable/archivo", "archivo-latin-wght-normal.woff2", 700),
]


def unicodes(package_dir: Path) -> list[int]:
    ranges = json.loads((package_dir / "unicode.json").read_text())["latin"]
    return subset.parse_unicodes(f"{ranges},{EXTRA_UNICODES}")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for output, package, source, weights in FONTS:
        package_dir = ROOT / "node_modules" / package
        font = TTFont(package_dir / "files" / source, recalcTimestamp=False)

        options = subset.Options()
        options.layout_features = ["*"]  # garde le crénage et les ligatures
        options.hinting = False
        options.desubroutinize = True
        subsetter = subset.Subsetter(options)
        subsetter.populate(unicodes=unicodes(package_dir))
        subsetter.subset(font)
        if weights is not None:
            font = instancer.instantiateVariableFont(font, {"wght": weights})
        add_narrow_nbsp(font)

        font.flavor = "woff2"
        font.save(OUT / output)

        license_name = output.replace(".woff2", "-OFL.txt")
        shutil.copyfile(package_dir / "LICENSE", OUT / license_name)
        before = (package_dir / "files" / source).stat().st_size
        after = (OUT / output).stat().st_size
        print(f"{output}: {before / 1024:.1f} Ko -> {after / 1024:.1f} Ko")


def static_fonts(out: Path, fonts: list) -> None:
    out.mkdir(parents=True, exist_ok=True)
    for output, package, source, weight in fonts:
        package_dir = ROOT / "node_modules" / package
        font = TTFont(package_dir / "files" / source, recalcTimestamp=False)
        if weight is not None:
            font = instancer.instantiateVariableFont(font, {"wght": weight})
        add_narrow_nbsp(font)
        font.flavor = None
        font.save(out / output)
        print(f"{out.name}/{output}: {(out / output).stat().st_size / 1024:.1f} Ko")


# Icônes de la Boussole : la police Tabler réduite aux noms cités dans le moteur du jeu
# (« ti-xxx » dans le balisage, ou le nom seul entre guillemets, choisi à la volée).
GAME = ROOT / "src" / "features" / "compass-game"
TABLER = ROOT / "node_modules" / "@tabler" / "icons-webfont"


def game_icons() -> None:
    css = (TABLER / "dist" / "tabler-icons.css").read_text()
    codes = dict(re.findall(r'\.ti-([a-z0-9-]+):before \{\s*content: "\\([0-9a-f]+)"', css))
    source = "\n".join(
        path.read_text() for path in sorted((GAME / "engine").iterdir()) if path.is_file()
    )
    cited = set(re.findall(r"\bti-([a-z0-9-]+)", source))
    cited |= set(re.findall(r"""["'`]([a-z][a-z0-9-]{2,})["'`]""", source))
    icons = {name: codes[name] for name in sorted(cited) if name in codes}

    font = TTFont(TABLER / "dist" / "fonts" / "tabler-icons.woff2", recalcTimestamp=False)
    options = subset.Options()
    options.hinting = False
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=[int(code, 16) for code in icons.values()])
    subsetter.subset(font)
    font.flavor = "woff2"
    font.save(GAME / "icons.woff2")

    rules = "\n".join(
        f'.ti-{name}::before {{\n  content: "\\{code}";\n}}' for name, code in icons.items()
    )
    (GAME / "icons.css").write_text(
        f"""/* Produit par scripts/subset-fonts.py : ne pas modifier à la main.
   Tabler Icons, licence MIT (https://tabler.io/icons). */
@font-face {{
  font-family: "Boussole Icons";
  src: url("./icons.woff2") format("woff2");
  font-display: block;
}}
.ti {{
  font-family: "Boussole Icons" !important;
  font-style: normal;
  font-weight: normal;
  font-variant: normal;
  text-transform: none;
  line-height: 1;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}}
{rules}
"""
    )
    size = (GAME / "icons.woff2").stat().st_size
    print(f"icons.woff2: {len(icons)} icônes, {size / 1024:.1f} Ko")


if __name__ == "__main__":
    main()
    game_icons()
    static_fonts(OUT / "og", OG_FONTS)
    static_fonts(PDF_OUT, PDF_FONTS)
