"""Turns ROOTED-interactive.base.pptx into the finished interactive deck, using PowerPoint itself.

pptxgenjs cannot write these, so PowerPoint adds them from interactive-plan.json:
  - 3D models (assets/models/*.glb) in place of the "3D ..." frames, turned to the planned angle;
  - Morph or Fade transitions, and slides that move on by themselves;
  - click animations (fly, zoom, wheel, wipe) and 3D effects (Arrive, Turntable, Swing);
  - slide links on the kiosk tiles (next / back / skip to result / try again).
Needs PowerPoint for Microsoft 365 or 2019+ (3D models and Morph).
Usage: python finish_interactive.py   ->  ROOTED-interactive.pptx
"""
import json
import time
import re
import zipfile
from pathlib import Path

import win32com.client

HERE = Path(__file__).parent.resolve()
BASE = HERE / "ROOTED-interactive.base.pptx"
OUT = HERE / "ROOTED-interactive.pptx"
MODELS = HERE / "assets" / "models"

MORPH, FADE = 3954, 3849  # ppEffectMorphByObject, ppEffectFadeSmoothly
EFFECTS = {"appear": 1, "fly": 2, "fade": 10, "wheel": 21, "wipe": 22, "zoom": 23, "spin": 61,
           "arrive": 151, "turntable": 152, "swing": 153, "jump": 154}
TRIGGERS = {"click": 1, "with": 2, "after": 3}
DIRS = {"bottom": 11, "top": 10, "left": 4, "right": 2}
NEXT, PREV, HYPERLINK = 1, 2, 7
EMPHASIS_LOOP = {"turntable", "swing", "spin"}


def place_model(slide, m):
    ph = slide.Shapes(m["ph"])
    print("  model", m["ph"], m["file"], flush=True)
    left, top, w, h, z = ph.Left, ph.Top, ph.Width, ph.Height, ph.ZOrderPosition
    cx, cy = left + w / 2, top + h / 2
    ph.Delete()
    for attempt in range(4):  # PowerPoint sometimes rejects an insert while the last one is still loading
        try:
            shp = slide.Shapes.Add3DModel(str(MODELS / m["file"]), 0, -1, left, top, w, h)
            break
        except Exception:
            if attempt == 3:
                raise
            time.sleep(2)
    shp.Name = m["name"]
    rx, ry, rz = m["rot"]
    m3 = shp.Model3D
    m3.IncrementRotationX(rx)
    m3.IncrementRotationY(ry)
    m3.IncrementRotationZ(rz)
    m3.AutoFit = -1
    # Fit inside the planned frame, centred on it.
    k = min(w / shp.Width, h / shp.Height)
    shp.LockAspectRatio = -1
    shp.Width = shp.Width * k
    shp.Left, shp.Top = cx - shp.Width / 2, cy - shp.Height / 2
    while shp.ZOrderPosition > z:
        shp.ZOrder(3)  # msoSendBackward
    return shp


def add_effect(slide, a):
    seq = slide.TimeLine.MainSequence
    shp = slide.Shapes(a["name"])
    eff = seq.AddEffect(shp, EFFECTS[a["effect"]], 0, TRIGGERS[a["trigger"]])
    if a.get("dir"):
        try:
            eff.EffectParameters.Direction = DIRS[a["dir"]]
        except Exception:
            pass
    t = eff.Timing
    if a.get("dur"):
        t.Duration = a["dur"]
    if a.get("delay"):
        t.TriggerDelayTime = a["delay"]
    if a.get("repeat") and a["effect"] in EMPHASIS_LOOP:
        t.RepeatCount = a["repeat"]
    if a["effect"] in ("spin", "turntable"):
        t.SmoothStart = 0
        t.SmoothEnd = 0


def unique_ids(src, dst):
    """pptxgenjs repeats shape ids on a slide, which PowerPoint refuses; number them again."""
    with zipfile.ZipFile(src) as zin, zipfile.ZipFile(dst, "w", zipfile.ZIP_DEFLATED) as zout:
        for item in zin.infolist():
            data = zin.read(item.filename)
            if re.fullmatch(r"ppt/slides/slide\d+\.xml", item.filename):
                counter = iter(range(2, 100000))
                first = [True]

                def renumber(mm):
                    if first[0]:  # the slide's group root keeps id 1
                        first[0] = False
                        return mm.group(0)
                    return f'<p:cNvPr id="{next(counter)}"'
                data = re.sub(r'<p:cNvPr id="\d+"', renumber, data.decode("utf-8")).encode("utf-8")
            zout.writestr(item, data)


def main():
    plan = json.loads((HERE / "interactive-plan.json").read_text(encoding="utf-8"))["slides"]
    fixed = HERE / "ROOTED-interactive.ids.pptx"
    unique_ids(BASE, fixed)
    app = win32com.client.gencache.EnsureDispatch("PowerPoint.Application")
    pres = app.Presentations.Open(str(fixed), False, False, False)
    try:
        for p in plan:
            slide = pres.Slides(p["n"])
            for m in p["models"]:
                place_model(slide, m)
            tr = slide.SlideShowTransition
            if p["transition"] == "morph":
                tr.EntryEffect = MORPH
                tr.Duration = 1.1
            elif p["transition"] == "fade":
                tr.EntryEffect = FADE
                tr.Duration = 0.7
            if p["advanceAfter"]:
                tr.AdvanceOnTime = -1
                tr.AdvanceTime = p["advanceAfter"]
            for a in p["anims"]:
                add_effect(slide, a)
            for ln in p["links"]:
                act = slide.Shapes(ln["name"]).ActionSettings(1)  # ppMouseClick
                if ln["action"] == "next":
                    act.Action = NEXT
                elif ln["action"] == "prev":
                    act.Action = PREV
                else:
                    target = pres.Slides(ln["action"]["slide"])
                    act.Action = HYPERLINK
                    act.Hyperlink.Address = ""
                    act.Hyperlink.SubAddress = f"{target.SlideID},{target.SlideIndex},Slide {target.SlideIndex}"
            print(f"slide {p['n']}: {len(p['models'])} models, {len(p['anims'])} effects, {len(p['links'])} links, {p['transition'] or '-'}", flush=True)
        pres.SaveAs(str(OUT))
        print("saved", OUT)
    finally:
        pres.Close()
        fixed.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
