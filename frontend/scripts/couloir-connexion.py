"""Fond de la page de connexion : couloir d'hôpital dessiné en perspective centrale, palette Hippo.

Usage : python scripts/couloir-connexion.py src/app/login/couloir.svg
"""
import sys

W, H = 1600, 1000
BX0, BX1, BY0, BY1 = 690, 910, 380, 545  # mur du fond


def lerp(a, b, t):
    return a + (b - a) * t


def P(s, u, v):
    """Point à la profondeur s (0 devant, 1 au fond), position latérale u (0 mur gauche, 1 mur droit), hauteur v (0 sol, 1 plafond)."""
    xl, xr = lerp(0, BX0, s), lerp(W, BX1, s)
    ysol, yplaf = lerp(H, BY1, s), lerp(0, BY0, s)
    return (lerp(xl, xr, u), lerp(ysol, yplaf, v))


def prof(d):
    """Profondeur perspective : d de 0 à l'infini → s de 0 vers 1."""
    return 1 - 1 / (1 + d)


def poly(pts, fill, stroke=None, sw=1, op=None):
    a = f' stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"' if stroke else ""
    o = f' opacity="{op}"' if op else ""
    return f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in pts)}" fill="{fill}"{a}{o}/>'


def line(p, q, stroke, sw=1, op=None):
    o = f' opacity="{op}"' if op else ""
    return f'<line x1="{p[0]:.1f}" y1="{p[1]:.1f}" x2="{q[0]:.1f}" y2="{q[1]:.1f}" stroke="{stroke}" stroke-width="{sw}"{o}/>'


out = []
# Surfaces
out.append(poly([(0, 0), (W, 0), (BX1, BY0), (BX0, BY0)], "#eef1f5"))  # plafond
out.append(poly([(0, 0), (BX0, BY0), (BX0, BY1), (0, H)], "#e3e8ee"))  # mur gauche
out.append(poly([(W, 0), (BX1, BY0), (BX1, BY1), (W, H)], "#dbe1e8"))  # mur droit
out.append(poly([(0, H), (BX0, BY1), (BX1, BY1), (W, H)], "#e8ebee"))  # sol
out.append(poly([(BX0, BY0), (BX1, BY0), (BX1, BY1), (BX0, BY1)], "#f1f3f6"))  # fond

# Carrelage du sol (diagonales perspectives + lignes transversales)
for i in range(1, 10):
    u = i / 10
    out.append(line(P(0, u, 0), P(1, u, 0), "#d6dce3", 1.2))
d = 0.0
while True:
    s = prof(d)
    if s > 0.93:
        break
    if d > 0:
        out.append(line(P(s, 0, 0), P(s, 1, 0), "#d6dce3", 1.2))
    d += 0.35

# Plafond : dalles et luminaires
for i in range(1, 8):
    out.append(line(P(0, i / 8, 1), P(1, i / 8, 1), "#e1e6ec", 1))
d = 0.0
k = 0
while True:
    s1, s2 = prof(d), prof(d + 0.22)
    if s2 > 0.95:
        break
    if d > 0:
        out.append(line(P(s1, 0, 1), P(s1, 1, 1), "#e1e6ec", 1))
    if k % 2 == 0:
        out.append(poly([P(s1, 0.4, 1), P(s1, 0.6, 1), P(s2, 0.6, 1), P(s2, 0.4, 1)], "#ffffff", "#d3dae2", 1.2))
    d += 0.22
    k += 1

# Plinthes
out.append(line(P(0, 0, 0.035), P(1, 0, 0.035), "#c9d0d8", 2))
out.append(line(P(0, 1, 0.035), P(1, 1, 0.035), "#c3cad3", 2))


def porte(cote, d0, d1, numero_bleu=True):
    u = 0 if cote == "g" else 1
    s0, s1 = prof(d0), prof(d1)
    cadre = [P(s0, u, 0), P(s0, u, 0.7), P(s1, u, 0.7), P(s1, u, 0)]
    out.append(poly(cadre, "#f6f7f9", "#c2cad4", 1.5))
    # poignée
    sp = lerp(s0, s1, 0.85 if cote == "g" else 0.15)
    out.append(line(P(sp, u, 0.36), P(lerp(sp, s1, 0.08), u, 0.36), "#9aa6b4", 2.2))
    if numero_bleu:
        a, b = lerp(s0, s1, 0.05), lerp(s0, s1, 0.32)
        out.append(poly([P(a, u, 0.76), P(b, u, 0.76), P(b, u, 0.82), P(a, u, 0.82)], "#2b4c7e"))


def banc(d0, d1, cote="g"):
    """Rangée de sièges contre le mur : dossier, assise vue de dessus, face avant, pieds."""
    sgn = 1 if cote == "g" else -1
    u0 = 0 if cote == "g" else 1
    s0, s1 = prof(d0), prof(d1)
    du = 0.17 * sgn
    ud = u0 + 0.03 * sgn
    out.append(poly([P(s0, ud, 0.19), P(s1, ud, 0.19), P(s1, ud, 0.4), P(s0, ud, 0.4)], "#86b1ad", "#6f9995", 1))
    out.append(poly([P(s0, ud, 0.19), P(s1, ud, 0.19), P(s1, u0 + du, 0.19), P(s0, u0 + du, 0.19)], "#a9ccc8", "#6f9995", 1))
    out.append(poly([P(s0, u0 + du, 0.19), P(s1, u0 + du, 0.19), P(s1, u0 + du, 0.15), P(s0, u0 + du, 0.15)], "#78a39f"))
    for s in (lerp(s0, s1, 0.06), lerp(s0, s1, 0.94)):
        out.append(line(P(s, u0 + du * 0.9, 0.15), P(s, u0 + du * 0.9, 0), "#aab4bf", 3))
        out.append(line(P(s, ud, 0.19), P(s, ud, 0), "#c3cad3", 2))
    # séparations entre les sièges
    for t in (1 / 3, 2 / 3):
        s = lerp(s0, s1, t)
        out.append(line(P(s, ud, 0.19), P(s, ud, 0.4), "#6f9995", 1))
        out.append(line(P(s, ud, 0.19), P(s, u0 + du, 0.19), "#86b1ad", 1))


# Arêtes des murs
for a, b in (((0, 0), (BX0, BY0)), ((W, 0), (BX1, BY0)), ((0, H), (BX0, BY1)), ((W, H), (BX1, BY1))):
    out.append(line(a, b, "#cdd4dc", 1.5))

def panneau(d0, d1):
    s0, s1 = prof(d0), prof(d1)
    out.append(poly([P(s0, 1, 0.3), P(s1, 1, 0.3), P(s1, 1, 0.82), P(s0, 1, 0.82)], "#2b4c7e"))
    out.append(poly([P(s0, 1, 0.66), P(s1, 1, 0.66), P(s1, 1, 0.7), P(s0, 1, 0.7)], "#8fa9cc"))


# Du plus lointain au plus proche, pour que les objets proches recouvrent les autres.
elements = [
    (0.05, lambda: porte("g", 0.05, 0.42)),
    (0.5, lambda: banc(0.5, 1.05, "g")),
    (1.2, lambda: porte("g", 1.2, 1.55)),
    (2.2, lambda: porte("g", 2.2, 2.6)),
    (3.6, lambda: porte("g", 3.6, 4.2, False)),
    (0.12, lambda: porte("d", 0.12, 0.5)),
    (0.78, lambda: panneau(0.78, 0.9)),
    (1.25, lambda: banc(1.25, 1.75, "d")),
    (2.0, lambda: porte("d", 2.0, 2.4)),
    (3.3, lambda: porte("d", 3.3, 3.9, False)),
]
for _, dessiner in sorted(elements, key=lambda e: -e[0]):
    dessiner()

# Ouverture lumineuse au fond
out.append(poly([(765, 420), (835, 420), (835, BY1), (765, BY1)], "#ffffff", "#d0d7df", 1.2))
out.append(poly([(778, 432), (822, 432), (822, 470), (778, 470)], "#e7f0f8"))

svg = (
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid slice">'
    + "".join(out)
    + "</svg>\n"
)
open(sys.argv[1], "w", encoding="utf-8", newline="\n").write(svg)
print(len(svg), "octets")
