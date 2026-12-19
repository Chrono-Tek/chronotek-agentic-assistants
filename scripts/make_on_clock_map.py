#!/usr/bin/env python3
"""make_on_clock_map.py - "Who's on the clock" map. Needs make_gps_map.py in the same folder.

Input JSON (built from get_shift_board + get_timecard_location_tracks):
{"title": "Who's on the clock - <Team>", "subtitle": "<Company> - <Region> - as of 11:05 AM ET",
 "tzLabel": "ET",
 "locations": [{"name": "<Job>", "lat": .., "lon": .., "radius": <continuousTrackingRadiusMeters>}],
 "employees": [{"name": "<Employee>", "job": "<Job>", "jobIndex": 0, "lat": .., "lon": ..,
                "inside": true, "clockedIn": "9:00 AM", "onClock": "2h 15m", "schedEnd": "1:00 PM", "schedNote": null,
                "lastEvent": "Clock in", "lastEventTime": "9:00 AM"}],
   (Any Time / Any Day card: no scheduled end. Leave schedEnd empty and set schedNote, e.g. "Any Time 6h30m, 2h10m left".)
 "nextShifts": ["12:00 PM  <Employee> - <Job>"]}      # shown when nobody is on the clock
Blue pin = latest point inside the fence (fanned on fixed slots; real in-fence coordinates
never plotted). Orange pin = outside the fence or left job (actual recorded point).
Usage: python3 make_on_clock_map.py input.json --out /path/prefix
"""
import argparse, json, math, os, sys
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from make_gps_map import no_ids
from make_gps_map import (COL as BASE_COL, TILE, offset, world_px, m_per_px, font,
                          fetch_tile, hexrgb, draw_pin, label)

COL = dict(BASE_COL, blue="#1E88E5", orange="#FB8C00")


def place(model):
    """Assign display coordinates: fan in-fence employees on a ring around their Location."""
    locs = model["locations"]
    groups = {}
    for e in model["employees"]:
        if e.get("inside"):
            groups.setdefault(e["jobIndex"], []).append(e)
        else:
            e["plat"], e["plon"] = e["lat"], e["lon"]
    for i, es in groups.items():
        L = locs[i]; n = len(es)
        for k, e in enumerate(es):
            ang = math.radians(90 + 360.0 * k / max(n, 1)) if n > 1 else math.radians(180)
            r = 0.5 * L["radius"]
            e["plat"], e["plon"] = offset(L["lat"], L["lon"], r * math.cos(ang), r * math.sin(ang))
    return model


def bounds(model):
    lats, lons = [], []
    for L in model["locations"]:
        for de, dn in ((L["radius"], 0), (-L["radius"], 0), (0, L["radius"]), (0, -L["radius"])):
            a, b = offset(L["lat"], L["lon"], de, dn); lats.append(a); lons.append(b)
    for e in model["employees"]:
        lats.append(e["plat"]); lons.append(e["plon"])
    return min(lats), min(lons), max(lats), max(lons)


# ---------- HTML ----------
HTML = """<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>html,body{{margin:0;height:100%;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif}}
#map{{position:absolute;inset:0}}
.hdr{{position:absolute;z-index:1000;top:10px;left:50px;background:#fff;padding:6px 10px;border-radius:6px;box-shadow:0 1px 4px rgba(0,0,0,.3);font-size:13px;max-width:420px}}
.hdr b{{font-size:14px}} .hdr .none{{margin-top:6px;font-weight:600;color:#B71C1C}} .hdr ul{{margin:4px 0 0 0;padding-left:16px}}
.legend{{background:#fff;padding:8px 10px;border-radius:6px;box-shadow:0 1px 4px rgba(0,0,0,.3);font-size:12px;line-height:20px}}
.legend svg{{vertical-align:middle;margin-right:6px}}
.pin{{background:none;border:none}} .lbl{{background:rgba(255,255,255,.9);border:1px solid #bbb;font-weight:600}}</style></head><body>
<div id="map"></div>
<div class="hdr"><b>{title}</b><br>{subtitle}{empty}</div>
<script>
const M={model};
const C={col};
function pinSvg(c,s){{s=s||30;return `<svg width="${{s*0.7}}" height="${{s}}" viewBox="0 0 21 30"><path d="M10.5 0C4.7 0 0 4.7 0 10.5 0 18.4 10.5 30 10.5 30S21 18.4 21 10.5C21 4.7 16.3 0 10.5 0z" fill="${{c}}" stroke="rgba(0,0,0,.35)" stroke-width="1"/><circle cx="10.5" cy="10.5" r="4" fill="rgba(0,0,0,.35)"/></svg>`}}
const map=L.map('map',{{zoomSnap:0.25}});
L.tileLayer('https://tile.openstreetmap.org/{{z}}/{{x}}/{{y}}.png',{{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}}).addTo(map);
const icon=c=>L.divIcon({{className:'pin',html:pinSvg(c),iconSize:[21,30],iconAnchor:[10.5,30],tooltipAnchor:[0,-28],popupAnchor:[0,-28]}});
M.locations.forEach(l=>{{
  L.circle([l.lat,l.lon],{{radius:l.radius,color:C.fence,weight:2,opacity:.8,fillColor:C.fence,fillOpacity:.22}})
   .bindTooltip(l.name+' geofence ('+l.radius+' m)',{{sticky:true}}).addTo(map);
  L.marker([l.lat,l.lon],{{icon:icon(C.green)}}).bindTooltip('<b>'+l.name+'</b><br>Location (jobsite)',{{direction:'top'}})
   .bindTooltip(l.name,{{permanent:true,direction:'right',offset:[8,-14],className:'lbl'}}).addTo(map);
}});
M.employees.forEach(e=>{{
  const tip=`<b>${{e.name}}</b><br>Job: ${{e.job}}<br>Clocked in: ${{e.clockedIn}} ${{M.tz}}<br>On the clock: ${{e.onClock}}<br>${{e.schedNote ? e.schedNote : 'Scheduled end: '+e.schedEnd+' '+M.tz}}<br>Last event: ${{e.lastEvent}} at ${{e.lastEventTime}} ${{M.tz}}<br>${{e.inside?'Inside the fence (pin placed in a fixed slot)':'Outside the fence / left job (actual recorded point)'}}`;
  L.marker([e.plat,e.plon],{{icon:icon(e.inside?C.blue:C.orange),zIndexOffset:500}}).bindTooltip(tip,{{direction:'top'}}).bindPopup(tip).addTo(map)
   .bindTooltip(e.name+' · '+e.onClock,{{permanent:true,direction:'right',offset:[8,-14],className:'lbl'}});
}});
const b=M.bounds; map.fitBounds([[b[0],b[1]],[b[2],b[3]]],{{paddingTopLeft:[40,110],paddingBottomRight:[40,40]}});
const lg=L.control({{position:'bottomright'}});
lg.onAdd=()=>{{const d=L.DomUtil.create('div','legend');d.innerHTML=
 pinSvg(C.green,18)+'Location (jobsite)<br>'+
 `<svg width="14" height="14"><circle cx="7" cy="7" r="6" fill="${{C.fence}}" fill-opacity=".3" stroke="${{C.fence}}"/></svg>`+'Geofence (tracking radius)<br>'+
 pinSvg(C.blue,18)+'On the clock, inside the fence<br>'+
 pinSvg(C.orange,18)+'On the clock, outside the fence or left job';return d}};
lg.addTo(map);
</script></body></html>"""


def write_html(model, path):
    payload = dict(locations=model["locations"], employees=model["employees"], bounds=list(bounds(model)), tz=model.get("tzLabel", "ET"))
    empty = ""
    if not model["employees"]:
        nx = "".join(f"<li>{s}</li>" for s in model.get("nextShifts", []))
        empty = '<div class="none">Nobody on the clock</div>' + (f"Next shifts today:<ul>{nx}</ul>" if nx else "")
    open(path, "w").write(HTML.format(title=model["title"], subtitle=model["subtitle"], empty=empty,
                                      model=json.dumps(payload), col=json.dumps(COL)))


# ---------- PNG ----------
def write_png(model, path, W=900, H=900, cache="/tmp/osm_tile_cache"):
    empty = not model["employees"]
    nxt = model.get("nextShifts", []) if empty else []
    hdr_h = 70 + (34 + 20 * (len(nxt) + (1 if nxt else 0)) if empty else 0)
    pad_x, pad_top, pad_bot = 110, hdr_h + 70, 150
    s0, w0, n0, e0 = bounds(model)
    zoom = 19
    while zoom > 2:
        x1, y1 = world_px(n0, w0, zoom); x2, y2 = world_px(s0, e0, zoom)
        if (x2 - x1) <= W - 2 * pad_x and (y2 - y1) <= H - pad_top - pad_bot:
            break
        zoom -= 1
    x1, y1 = world_px(n0, w0, zoom); x2, y2 = world_px(s0, e0, zoom)
    ox = (x1 + x2) / 2 - W / 2
    oy = (y1 + y2) / 2 - (pad_top + (H - pad_bot)) / 2
    img = Image.new("RGB", (W, H), (230, 230, 230))
    for tx in range(int(ox // TILE), int((ox + W) // TILE) + 1):
        for ty in range(int(oy // TILE), int((oy + H) // TILE) + 1):
            img.paste(fetch_tile(zoom, tx, ty, cache), (int(tx * TILE - ox), int(ty * TILE - oy)))
    SS = 3
    ov = Image.new("RGBA", (W * SS, H * SS), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)

    def px(lat, lon):
        x, y = world_px(lat, lon, zoom); return (x - ox) * SS, (y - oy) * SS

    for L in model["locations"]:
        cx, cy = px(L["lat"], L["lon"]); rr = L["radius"] / m_per_px(L["lat"], zoom) * SS
        d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=hexrgb(COL["fence"], 60),
                  outline=hexrgb(COL["fence"], 200), width=2 * SS)
    for L in model["locations"]:
        x, y = px(L["lat"], L["lon"]); draw_pin(d, x, y, COL["green"], 1.1 * SS)
    # in-fence pins: fan on a ring of at least 30 px so they never hide each other or the green pin
    for i, L in enumerate(model["locations"]):
        es = [e for e in model["employees"] if e["inside"] and e["jobIndex"] == i]
        cx, cy = px(L["lat"], L["lon"]); rr = L["radius"] / m_per_px(L["lat"], zoom) * SS
        ring = max(0.5 * rr, 30 * SS)
        # fan toward the side the labels will go (right unless that runs off the frame)
        lblw = max([ImageDraw.Draw(Image.new("RGB", (1, 1))).textlength(f"{e['name']} · {e['onClock']}", font(13, True)) for e in es] or [0])
        L["_right"] = cx / SS + max(rr / SS, 30) + 22 + lblw < W - 10
        base = 0 if L["_right"] else 180
        for k, e in enumerate(es):
            ang = math.radians(base + ((k - (len(es) - 1) / 2) * 40 if len(es) > 1 else 0))
            e["_px"] = (cx + ring * math.cos(ang), cy + 14 * SS - ring * math.sin(ang))
    for e in model["employees"]:
        if "_px" not in e:
            e["_px"] = px(e["plat"], e["plon"])
    for e in sorted(model["employees"], key=lambda e: e["_px"][1]):
        x, y = e["_px"]; draw_pin(d, x, y, COL["blue" if e["inside"] else "orange"], 1.1 * SS)
    ov = ov.resize((W, H), Image.LANCZOS)
    img = Image.alpha_composite(img.convert("RGBA"), ov)
    d = ImageDraw.Draw(img)
    f = font(14, True); fs = font(13, True)

    # Location names: above the fence circle
    for L in model["locations"]:
        x, y = px(L["lat"], L["lon"]); x /= SS; y /= SS
        rr = L["radius"] / m_per_px(L["lat"], zoom)
        label(d, x, y - max(rr, 30) - 10, L["name"], f, anchor="md")

    # Employee labels: per-Location stacks with leader lines; outside pins labelled beside the pin
    used = []
    for i, L in enumerate(model["locations"]):
        es = [e for e in model["employees"] if e["inside"] and e["jobIndex"] == i]
        if not es:
            continue
        x, y = px(L["lat"], L["lon"]); x /= SS; y /= SS
        rr = L["radius"] / m_per_px(L["lat"], zoom)
        lx = x + max(rr, 30) + 22
        right = L["_right"]
        if not right:
            lx = x - max(rr, 30) - 22
        y0 = y - (len(es) - 1) * 10
        for k, e in enumerate(sorted(es, key=lambda e: e["_px"][1])):
            ex, ey = e["_px"]; ex /= SS; ey /= SS
            ly = y0 + k * 20
            d.line([(ex + (8 if right else -8), ey - 22), (lx + (-2 if right else 2), ly)], fill=(60, 60, 60, 200), width=1)
            label(d, lx + (4 if right else -4), ly, f"{e['name']} · {e['onClock']}", fs, anchor="lm" if right else "rm")
    for e in model["employees"]:
        if e["inside"]:
            continue
        ex, ey = e["_px"]; ex /= SS; ey /= SS
        label(d, ex + 14, ey - 20, f"{e['name']} · {e['onClock']}", fs)

    # header (+ "Nobody on the clock" note and next shifts)
    title, sub = model["title"], model["subtitle"]
    lines = [(title, font(17, True), (20, 20, 20)), (sub, font(14), (60, 60, 60))]
    if empty:
        lines.append(("Nobody on the clock", font(15, True), (183, 28, 28)))
        if nxt:
            lines.append(("Next shifts today:", font(13, True), (40, 40, 40)))
            lines += [(s, font(13), (40, 40, 40)) for s in nxt]
    wbox = max(d.textlength(t, fo) for t, fo, _ in lines) + 24
    hbox = 12 + sum(26 if fo.size >= 15 else 21 for t, fo, _ in lines) + 8
    d.rounded_rectangle([12, 12, 12 + wbox, 12 + hbox], 8, fill=(255, 255, 255, 240), outline=(180, 180, 180, 255))
    yy = 20
    for t, fo, c in lines:
        d.text((24, yy), t, font=fo, fill=c); yy += 26 if fo.size >= 15 else 21

    # legend: bottom-right
    items = [("green", "Location (jobsite)"), ("fence", "Geofence (tracking radius)"),
             ("blue", "On the clock, inside the fence"), ("orange", "On the clock, outside fence / left job")]
    lf = font(12); lw = max(d.textlength(t, lf) for _, t in items) + 44
    lx0 = W - lw - 12; ly0 = H - 22 - len(items) * 20 - 16
    d.rounded_rectangle([lx0, ly0, lx0 + lw, H - 26], 8, fill=(255, 255, 255, 235), outline=(180, 180, 180, 255))
    for i, (k, t) in enumerate(items):
        yy = ly0 + 10 + i * 20 + 8
        if k == "fence":
            d.ellipse([lx0 + 12, yy - 7, lx0 + 26, yy + 7], fill=hexrgb(COL[k], 80), outline=hexrgb(COL[k], 160))
        else:
            draw_pin(d, lx0 + 19, yy + 8, COL[k], 0.55)
        d.text((lx0 + 34, yy), t, font=lf, fill=(20, 20, 20), anchor="lm")
    d.text((W - 6, H - 6), "© OpenStreetMap contributors", font=font(11), fill=(60, 60, 60), anchor="rd",
           stroke_width=2, stroke_fill=(255, 255, 255))
    img.convert("RGB").save(path)
    return zoom


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("input_json"); ap.add_argument("--out", required=True); ap.add_argument("--size", type=int, default=900)
    a = ap.parse_args()
    raw = json.load(open(a.input_json))
    # Displayed text never carries Chronotek IDs.
    for k in ("title", "subtitle"): raw[k] = no_ids(raw.get(k, ""))
    for L in raw.get("locations", []): L["name"] = no_ids(L.get("name", ""))
    for e in raw.get("employees", []):
        for k in ("name", "job", "lastEvent"): 
            if k in e: e[k] = no_ids(e[k])
    raw["nextShifts"] = [no_ids(x) for x in raw.get("nextShifts", [])]
    model = place(raw)
    if not model.get("locations"):
        sys.exit("input needs at least one location (job pin + tracking radius)")
    write_html(model, a.out + ".html")
    z = write_png(model, a.out + ".png", a.size, a.size)
    print(json.dumps({"files": [a.out + ".png", a.out + ".html"], "png_zoom": z,
                      "on_clock": len(model["employees"])}, indent=2))


if __name__ == "__main__":
    main()
