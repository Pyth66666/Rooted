"""Finishes ROOTED-pitch.pptx after pptxgenjs: unique shape ids, auto-playing clips, fade transitions.

pptxgenjs cannot set a video to start by itself or add slide transitions, so this edits the slide XML.
Usage: python postprocess.py ROOTED-pitch.pptx
"""
import re
import sys
import zipfile
import shutil
import subprocess
from pathlib import Path

deck = Path(sys.argv[1])
here = Path(__file__).parent
FADE = '<p:transition spd="med"><p:fade/></p:transition>'


def clip_ms(name):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(here / "assets" / name)],
                         capture_output=True, text=True, check=True).stdout
    return int(float(out) * 1000)


def autoplay(spid, ms):
    # "Start: Automatically" for one video, as PowerPoint writes it.
    return (
        '<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
        '<p:par><p:cTn id="2" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst>'
        '<p:par><p:cTn id="3" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
        '<p:par><p:cTn id="4" presetID="1" presetClass="mediacall" presetSubtype="0" fill="hold" nodeType="afterEffect"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
        f'<p:cmd type="call" cmd="playFrom(0.0)"><p:cBhvr><p:cTn id="5" dur="{ms}" fill="hold"/><p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl></p:cBhvr></p:cmd>'
        '</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>'
        f'<p:video><p:cMediaNode vol="80000"><p:cTn id="6" fill="hold" display="0"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst></p:cTn><p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl></p:cMediaNode></p:video>'
        '</p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>'
    )


CLIPS = {"Arrival clip": "arrive.mp4", "Kiosk clip": "kiosk.mp4"}
tmp = deck.with_suffix(".tmp.pptx")
with zipfile.ZipFile(deck) as zin, zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
    for item in zin.infolist():
        data = zin.read(item.filename)
        m = re.fullmatch(r"ppt/slides/slide(\d+)\.xml", item.filename)
        if m:
            n = int(m.group(1))
            xml = data.decode("utf-8")
            # Shape ids must be unique on a slide; the group root keeps id 1.
            counter = iter(range(2, 10000))
            first = [True]

            def renumber(mm):
                if first[0]:
                    first[0] = False
                    return mm.group(0)
                return f'<p:cNvPr id="{next(counter)}"'
            xml = re.sub(r'<p:cNvPr id="\d+"', renumber, xml)
            extra = ""
            if 5 <= n <= 11:  # the bottle sequence and the kiosk clip fade in
                extra += FADE
            for name, f in CLIPS.items():
                mm = re.search(rf'<p:cNvPr id="(\d+)" name="{name}"', xml)
                if mm:
                    extra += autoplay(mm.group(1), clip_ms(f))
            if extra:
                xml = xml.replace("</p:clrMapOvr>", "</p:clrMapOvr>" + extra, 1) if "</p:clrMapOvr>" in xml else xml.replace("</p:cSld>", "</p:cSld>" + extra, 1)
            data = xml.encode("utf-8")
        zout.writestr(item, data)
shutil.move(tmp, deck)
print("post-processed", deck)
