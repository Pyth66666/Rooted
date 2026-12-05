"""Writes the 3D models the deck rotates: four shampoo bottles and a shelf bay, as .glb files.

Real sizes, in metres: a 400 ml bottle is 22.6 cm tall and 7.2 cm across (the same profile the
/pitch scene lathes). Geometry is built by pure functions and written as glTF 2.0 binary with no
dependencies, so PowerPoint (Insert > 3D Models) can load it.
Usage: python make_models.py   ->  assets/models/*.glb
"""
import json
import math
import struct
from pathlib import Path

OUT = Path(__file__).parent / "assets" / "models"

# Bottle profile (radius, height) in metres, from rooted/public/pitch/js/studio.js.
BODY = [(0, 0), (0.033, 0), (0.036, 0.012), (0.036, 0.17), (0.03, 0.2), (0.013, 0.214), (0.013, 0.226), (0, 0.226)]
LABEL = [(0.0368, 0.035), (0.0368, 0.155)]          # a wrap-around label band
CAP_R, CAP_Y0, CAP_Y1 = 0.019, 0.21, 0.244          # flip cap over the neck


def hexrgb(h):
    h = h.lstrip("#")
    return [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]


def lathe(profile, segs=64, closed_top=False):
    """Revolves (r, y) points around the y axis; returns positions, normals, indices."""
    pos, nrm, idx = [], [], []
    rows = len(profile)
    for j in range(segs + 1):
        a = 2 * math.pi * j / segs
        c, s = math.cos(a), math.sin(a)
        for i, (r, y) in enumerate(profile):
            # normal from the neighbouring profile points (perpendicular to the edge)
            p0 = profile[max(i - 1, 0)]
            p1 = profile[min(i + 1, rows - 1)]
            dr, dy = p1[0] - p0[0], p1[1] - p0[1]
            nr, ny = dy, -dr
            ln = math.hypot(nr, ny) or 1
            nr, ny = nr / ln, ny / ln
            pos.append((r * s, y, r * c))
            nrm.append((nr * s, ny, nr * c))
    for j in range(segs):
        for i in range(rows - 1):
            a = j * rows + i
            b = (j + 1) * rows + i
            idx += [a, b, a + 1, b, b + 1, a + 1]
    return pos, nrm, idx


def tube(r, y0, y1, segs=48):
    """A capped cylinder: side wall plus top and bottom discs."""
    return lathe([(0, y0), (r, y0), (r, y0), (r, y1), (r, y1), (0, y1)], segs)


def box(sx, sy, sz, cx=0.0, cy=0.0, cz=0.0):
    pos, nrm, idx = [], [], []
    faces = [((1, 0, 0), (0, 1, 0), (0, 0, 1)), ((-1, 0, 0), (0, 1, 0), (0, 0, -1)),
             ((0, 1, 0), (0, 0, 1), (1, 0, 0)), ((0, -1, 0), (0, 0, -1), (1, 0, 0)),
             ((0, 0, 1), (1, 0, 0), (0, 1, 0)), ((0, 0, -1), (-1, 0, 0), (0, 1, 0))]
    h = (sx / 2, sy / 2, sz / 2)
    for n, u, v in faces:
        base = len(pos)
        for du, dv in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            p = [cx, cy, cz]
            for k in range(3):
                p[k] += (n[k] + u[k] * du + v[k] * dv) * h[k]
            pos.append(tuple(p))
            nrm.append(n)
        idx += [base, base + 1, base + 2, base, base + 2, base + 3]
    return pos, nrm, idx


class Glb:
    def __init__(self):
        self.bin = bytearray()
        self.g = {"asset": {"version": "2.0", "generator": "ROOTED make_models.py"},
                  "scene": 0, "scenes": [{"nodes": []}], "nodes": [], "meshes": [],
                  "materials": [], "accessors": [], "bufferViews": [], "buffers": []}
        self.mats = {}

    def _view(self, data, target):
        while len(self.bin) % 4:
            self.bin.append(0)
        self.g["bufferViews"].append({"buffer": 0, "byteOffset": len(self.bin), "byteLength": len(data), "target": target})
        self.bin += data
        return len(self.g["bufferViews"]) - 1

    def material(self, colour, rough=0.4, name=None):
        key = (colour, rough)
        if key not in self.mats:
            self.g["materials"].append({"name": name or colour, "pbrMetallicRoughness": {
                "baseColorFactor": hexrgb(colour) + [1.0], "metallicFactor": 0.0, "roughnessFactor": rough}})
            self.mats[key] = len(self.g["materials"]) - 1
        return self.mats[key]

    def mesh(self, name, parts):
        """parts: list of ((pos, nrm, idx), material index)."""
        prims = []
        for (pos, nrm, idx), mat in parts:
            pv = self._view(struct.pack(f"<{len(pos) * 3}f", *[c for p in pos for c in p]), 34962)
            nv = self._view(struct.pack(f"<{len(nrm) * 3}f", *[c for p in nrm for c in p]), 34962)
            iv = self._view(struct.pack(f"<{len(idx)}I", *idx), 34963)
            acc = self.g["accessors"]
            lo = [min(p[k] for p in pos) for k in range(3)]
            hi = [max(p[k] for p in pos) for k in range(3)]
            acc.append({"bufferView": pv, "componentType": 5126, "count": len(pos), "type": "VEC3", "min": lo, "max": hi})
            acc.append({"bufferView": nv, "componentType": 5126, "count": len(nrm), "type": "VEC3"})
            acc.append({"bufferView": iv, "componentType": 5125, "count": len(idx), "type": "SCALAR"})
            n = len(acc)
            prims.append({"attributes": {"POSITION": n - 3, "NORMAL": n - 2}, "indices": n - 1, "material": mat})
        self.g["meshes"].append({"name": name, "primitives": prims})
        return len(self.g["meshes"]) - 1

    def node(self, name, mesh, t=(0, 0, 0)):
        self.g["nodes"].append({"name": name, "mesh": mesh, "translation": list(t)})
        self.g["scenes"][0]["nodes"].append(len(self.g["nodes"]) - 1)

    def save(self, path):
        while len(self.bin) % 4:
            self.bin.append(0)
        self.g["buffers"] = [{"byteLength": len(self.bin)}]
        js = json.dumps(self.g, separators=(",", ":")).encode()
        js += b" " * (-len(js) % 4)
        total = 12 + 8 + len(js) + 8 + len(self.bin)
        path.write_bytes(struct.pack("<III", 0x46546C67, 2, total) + struct.pack("<II", len(js), 0x4E4F534A) + js
                         + struct.pack("<II", len(self.bin), 0x004E4942) + bytes(self.bin))


def bottle_mesh(glb, name, body, cap, label):
    return glb.mesh(name, [
        (lathe(BODY), glb.material(body, 0.28)),
        (lathe(LABEL), glb.material(label, 0.7)),
        (tube(CAP_R, CAP_Y0, CAP_Y1), glb.material(cap, 0.4)),
    ])


# The four bottles of the trial-and-error sequence, one colour each.
BOTTLES = {
    "bottle-packaging": ("#c46f5a", "#f3f0ea", "#f6f2e9"),        # pretty pack
    "bottle-reviews": ("#5f7f8e", "#2f3330", "#e9dcc0"),          # five stars online
    "bottle-recommended": ("#9fb2a6", "#f3f0ea", "#2f4a3a"),      # a friend swore by it
    "bottle-claims": ("#e6d9b8", "#b8653a", "#3e4a52"),           # "clinically proven"
    "bottle-rooted": ("#f6f2e9", "#2f4a3a", "#2f4a3a"),           # the match
}


def shelf(glb):
    """One 1.2 m shelf bay: three boards, two uprights, bottles in muted colours."""
    wood = glb.material("#efe9df", 0.6, "shelf")
    edge = glb.material("#b9b2a5", 0.5, "edge")
    W, D = 1.2, 0.36
    parts = [(box(0.03, 1.5, D, -W / 2, 0.75, 0), edge), (box(0.03, 1.5, D, W / 2, 0.75, 0), edge),
             (box(W, 1.5, 0.02, 0, 0.75, -D / 2), wood)]
    for y in (0.1, 0.55, 1.0):
        parts.append((box(W, 0.025, D, 0, y, 0), wood))
        parts.append((box(W, 0.05, 0.012, 0, y + 0.012, D / 2), edge))
    glb.node("Shelf", glb.mesh("Shelf", parts))
    cols = ["#e8e1d3", "#cdd6cf", "#d9c4b4", "#c7b7c9", "#a9b8c2", "#e6d9b8", "#8fa294", "#cfa99a", "#9aa7ae", "#b59f8a", "#7d8f86", "#e3cfc6"]
    caps = ["#f3f0ea", "#2f3330", "#c8bfae", "#6e7f74"]
    labels = ["#f6f2e9", "#2f4a3a", "#b8664f", "#e9dcc0"]
    meshes = {}
    k = 0
    for row, y in enumerate((0.1125, 0.5625, 1.0125)):
        for i in range(13):
            x = -W / 2 + 0.07 + i * 0.0815
            key = (cols[k % len(cols)], caps[k % 4], labels[(k // 3) % 4])
            if key not in meshes:
                meshes[key] = bottle_mesh(glb, f"Bottle {len(meshes)}", *key)
            glb.node(f"Bottle r{row} {i}", meshes[key], (x, y, 0.02 + (k % 3) * 0.04))
            k += 7
    return glb


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, cols in BOTTLES.items():
        g = Glb()
        g.node(name, bottle_mesh(g, name, *cols))
        g.save(OUT / f"{name}.glb")
    shelf(Glb()).save(OUT / "shelf.glb")
    for f in sorted(OUT.glob("*.glb")):
        print(f.name, f.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
