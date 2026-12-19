#!/usr/bin/env python3
"""make_gps_map.py - Chronotek-style GPS map for a GPS issue card.

Input : saved get_timecard_location_tracks response (full or just "data").
Output: <out>.html (Leaflet, hover tooltips) and <out>.png (static, OSM tiles).
Green pin = Location; purple circle = continuousTrackingRadiusMeters (only radius shown).
In-fence clock in/out -> red pin at a fixed slot. Out-of-fence -> red pin at the
actual spot + accuracy circle, gray placeholder in the slot. --plot-other draws the
other points (e.g. Left Jobsite path) as orange dots.

Usage: python3 make_gps_map.py tracks.json --out /path/prefix \
         --title "<Employee> - <Job>" --subtitle "<Day, Date>" --tz-label ET
Set MAP_TILE_CONTACT (an email or URL) so OSM tile requests identify you.
"""
import argparse, io, json, math, os, sys, datetime as dt
import re as _re
# Chronotek IDs stay out of displayed text (owner rule): strip UUIDs and bare hex IDs or prefixes (8+ hex chars with a digit and a letter), with any label word in front.
_IDRX=_re.compile(r'(?:\b(?:timecard|alert|team|job|employee|schedule|location|travel|card)\s*(?:id)?\s*[:#]?\s*)?(?:\b[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}\b|\b(?=[0-9a-fA-F]*\d)(?=[0-9a-fA-F]*[a-fA-F])[0-9a-fA-F]{8,}\b)',_re.I)
def no_ids(s):
  if not isinstance(s,str): return s
  t=_IDRX.sub('',s); t=_re.sub(r'\(\s*\)|\[\s*\]','',t); t=_re.sub(r'\s+([,;:)\]])',r'\1',t)
  return _re.sub(r'\s{2,}',' ',t).strip(' ,;:-–')
from PIL import Image, ImageDraw, ImageFont
import requests

UA = "ChronotekSupervisorMaps/1.0" + (f" (contact: {os.environ['MAP_TILE_CONTACT']})" if os.environ.get("MAP_TILE_CONTACT") else "")
TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png"
TILE = 256
COL = {"red": "#E53935", "gray": "#8E8E93", "green": "#7CC242",
       "fence": "#8C7CF0", "acc": "#E53935"}
# fixed slots, as fractions of the geofence radius west (-) / north (+) of the Location
SLOT = {"clockin": (-0.27, 0.0), "clockout": (-0.13, 0.0)}
EVENT_LABEL = {"clockin": "Clock in", "clockout": "Clock out"}


# ---------- geo helpers ----------
def haversine(lat1, lon1, lat2, lon2):
    R = 6371008.8
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(math.sqrt(a))


def offset(lat, lon, east_m, north_m):
    dlat = north_m / 111320.0
    dlon = east_m / (111320.0 * math.cos(math.radians(lat)))
    return lat + dlat, lon + dlon


def world_px(lat, lon, z):
    n = TILE * 2 ** z
    x = (lon + 180) / 360 * n
    s = math.sin(math.radians(lat))
    y = (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * n
    return x, y


def m_per_px(lat, z):
    return 156543.03392 * math.cos(math.radians(lat)) / 2 ** z


def fmt_time(local_iso):
    t = dt.datetime.fromisoformat(local_iso[:26])
    return t.strftime("%-I:%M %p")


# ---------- model ----------
def build_model(raw, tz_label="ET"):
    data = raw.get("data", raw)
    g = data["geofence"]
    if "latitude" not in g and isinstance(g.get("jobsite"), dict):  # coords may nest under geofence.jobsite
        g = dict(g, latitude=g["jobsite"]["latitude"], longitude=g["jobsite"]["longitude"],
                 locationName=g.get("locationName") or g["jobsite"].get("name"))
    clat, clon = g["latitude"], g["longitude"]
    R = g["continuousTrackingRadiusMeters"]  # the only radius to display
    markers, others, events = [], [], []
    for tr in data.get("locationTracks", []):
        key = (tr.get("trackType") or {}).get("key", "")
        res = (tr.get("trackResult") or {})
        dist = haversine(clat, clon, tr["latitude"], tr["longitude"])
        tlocal = fmt_time(tr["locationTimeLocal"]) if tr.get("locationTimeLocal") else "?"
        info = {"type": (tr.get("trackType") or {}).get("name", key), "key": key,
                "result": res.get("name"), "resultKey": res.get("key"),
                "timeLocal": tlocal, "distance_m": round(dist), "accuracy_m": tr.get("accuracy")}
        if key in SLOT:
            outside = (res.get("key") == "notlocatedatjob") if res.get("key") else dist > R
            info["outside"] = outside
            sx, sy = SLOT[key]
            slat, slon = offset(clat, clon, sx * R, sy * R)
            label = f"{EVENT_LABEL[key]} – {tlocal} {tz_label}"
            if outside:
                markers.append(dict(kind="red", lat=tr["latitude"], lon=tr["longitude"],
                                    acc=tr.get("accuracy"), tip=label, short=f"{EVENT_LABEL[key]} {tlocal}"))
                markers.append(dict(kind="gray", lat=slat, lon=slon,
                                    tip=f"{EVENT_LABEL[key]} not at jobsite",
                                    short=f"{EVENT_LABEL[key]} not at jobsite", slot=key))
            else:
                markers.append(dict(kind="red", lat=slat, lon=slon, tip=label,
                                    short=f"{EVENT_LABEL[key]} {tlocal}", slot=key))
            events.append(info)
        else:
            others.append(dict(info, lat=tr["latitude"], lon=tr["longitude"]))
    markers.append(dict(kind="green", lat=clat, lon=clon, tip="Location (jobsite)", short="Location"))
    return dict(center=(clat, clon), radius=R, geofence=g, markers=markers,
                events=events, others=others, tz=tz_label)


def bounds(model, pad_frac=0.12):
    clat, clon = model["center"]; R = model["radius"]
    n, _ = offset(clat, clon, 0, R); s, _ = offset(clat, clon, 0, -R)
    _, e = offset(clat, clon, R, 0); _, w = offset(clat, clon, -R, 0)
    lats = [n, s]; lons = [e, w]
    for m in model["markers"]:
        if m["kind"] == "red" and "slot" not in m:
            lats.append(m["lat"]); lons.append(m["lon"])
    if model.get("plot_other"):
        for o in model["others"]:
            lats.append(o["lat"]); lons.append(o["lon"])
    return min(lats), min(lons), max(lats), max(lons)


# ---------- HTML ----------
HTML = """<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>html,body{{margin:0;height:100%;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif}}
#map{{position:absolute;inset:0}}
.hdr{{position:absolute;z-index:1000;top:10px;left:50px;background:#fff;padding:6px 10px;border-radius:6px;box-shadow:0 1px 4px rgba(0,0,0,.3);font-size:13px}}
.hdr b{{font-size:14px}}
.legend{{background:#fff;padding:8px 10px;border-radius:6px;box-shadow:0 1px 4px rgba(0,0,0,.3);font-size:12px;line-height:20px}}
.legend svg{{vertical-align:middle;margin-right:6px}}
.pin{{background:none;border:none}}</style></head><body>
<div id="map"></div>
<div class="hdr"><b>{title}</b><br>{subtitle}</div>
<script>
const M={model};
function pinSvg(c,s){{s=s||30;return `<svg width="${{s*0.7}}" height="${{s}}" viewBox="0 0 21 30"><path d="M10.5 0C4.7 0 0 4.7 0 10.5 0 18.4 10.5 30 10.5 30S21 18.4 21 10.5C21 4.7 16.3 0 10.5 0z" fill="${{c}}" stroke="rgba(0,0,0,.35)" stroke-width="1"/><circle cx="10.5" cy="10.5" r="4" fill="rgba(0,0,0,.35)"/></svg>`}}
const C={col};
const map=L.map('map',{{zoomSnap:0.25}});
L.tileLayer('https://tile.openstreetmap.org/{{z}}/{{x}}/{{y}}.png',{{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}}).addTo(map);
L.circle(M.center,{{radius:M.radius,color:C.fence,weight:2,opacity:.8,fillColor:C.fence,fillOpacity:.22}})
 .bindTooltip('Geofence (tracking radius '+M.radius+' m)',{{sticky:true}}).addTo(map);
const order={{green:0,red:1,gray:2}};
M.markers.slice().sort((a,b)=>order[a.kind]-order[b.kind]).forEach(m=>{{
  if(m.acc&&m.kind==='red'&&!m.slot) L.circle([m.lat,m.lon],{{radius:m.acc,color:C.acc,weight:1,opacity:.35,fillColor:C.acc,fillOpacity:.18,interactive:false}}).addTo(map);
  const icon=L.divIcon({{className:'pin',html:pinSvg(C[m.kind]),iconSize:[21,30],iconAnchor:[10.5,30],tooltipAnchor:[0,-28],popupAnchor:[0,-28]}});
  L.marker([m.lat,m.lon],{{icon,zIndexOffset:{{green:0,red:200,gray:400}}[m.kind]}}).bindTooltip(m.tip,{{direction:'top'}}).bindPopup(m.tip).addTo(map);
}});
(M.plotOther?M.others:[]).forEach(o=>L.circleMarker([o.lat,o.lon],{{radius:4,color:'#555',fillOpacity:.6}}).bindTooltip(o.type+' – '+o.timeLocal).addTo(map));
map.fitBounds([[M.bounds[0],M.bounds[1]],[M.bounds[2],M.bounds[3]]],{{paddingTopLeft:[40,90],paddingBottomRight:[40,40]}});
const lg=L.control({{position:M.legendPos}});
lg.onAdd=()=>{{const d=L.DomUtil.create('div','legend');d.innerHTML=
 pinSvg(C.green,18)+'Location (jobsite)<br>'+
 `<svg width="14" height="14"><circle cx="7" cy="7" r="6" fill="${{C.fence}}" fill-opacity=".3" stroke="${{C.fence}}"/></svg>`+'Geofence ('+M.radius+' m)<br>'+
 pinSvg(C.red,18)+'Clock event (outside fence: actual spot)<br>'+
 pinSvg(C.gray,18)+'Clock event not at jobsite (placeholder)<br>'+
 `<svg width="14" height="14"><circle cx="7" cy="7" r="6" fill="${{C.acc}}" fill-opacity=".2" stroke="${{C.acc}}" stroke-opacity=".4"/></svg>`+'GPS accuracy';return d}};
lg.addTo(map);
</script></body></html>"""


def write_html(model, path, title, subtitle, plot_other=False):
    payload = dict(center=list(model["center"]), radius=model["radius"],
                   markers=model["markers"], others=model["others"] if plot_other else [],
                   plotOther=plot_other, bounds=list(bounds(model)),
                   legendPos='bottomleft' if model['center'][1] > (bounds(model)[1] + bounds(model)[3]) / 2 else 'bottomright')
    html = HTML.format(title=title, subtitle=subtitle, model=json.dumps(payload), col=json.dumps(COL))
    open(path, "w").write(html)


# ---------- PNG ----------
def font(size, bold=False):
    for p in ["/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf" % ("-Bold" if bold else "")]:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def fetch_tile(z, x, y, cache):
    os.makedirs(cache, exist_ok=True)
    fp = os.path.join(cache, f"{z}_{x}_{y}.png")
    if not os.path.exists(fp):
        r = requests.get(TILE_URL.format(z=z, x=x, y=y), headers={"User-Agent": UA}, timeout=20)
        r.raise_for_status()
        open(fp, "wb").write(r.content)
    return Image.open(fp).convert("RGB")


def hexrgb(h, a=255):
    h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (a,)


def draw_pin(d, x, y, color, s):
    # tip at (x, y); s = scale
    r = 10.5 * s
    cx, cy = x, y - 30 * s + r
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=hexrgb(color), outline=(0, 0, 0, 90), width=max(1, int(s)))
    d.polygon([(x, y), (cx - r * 0.86, cy + r * 0.5), (cx + r * 0.86, cy + r * 0.5)], fill=hexrgb(color))
    d.ellipse([cx - 4 * s, cy - 4 * s, cx + 4 * s, cy + 4 * s], fill=(0, 0, 0, 90))


def label(d, x, y, text, f, anchor="lm"):
    d.text((x, y), text, font=f, fill=(20, 20, 20, 255), anchor=anchor,
           stroke_width=3, stroke_fill=(255, 255, 255, 255))


def write_png(model, path, title, subtitle, W=900, H=900, cache="/tmp/osm_tile_cache",
              pad_x=70, pad_top=125, pad_bot=40):
    # pad_top leaves room for the header box and the pin height above the topmost point
    s0, w0, n0, e0 = bounds(model, 0)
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

    clat, clon = model["center"]
    mpp = m_per_px(clat, zoom)
    cx, cy = px(clat, clon); rr = model["radius"] / mpp * SS
    d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=hexrgb(COL["fence"], 60), outline=hexrgb(COL["fence"], 200), width=2 * SS)
    for m in model["markers"]:
        if m["kind"] == "red" and "slot" not in m and m.get("acc"):
            x, y = px(m["lat"], m["lon"]); ar = max(m["acc"] / mpp * SS, 6 * SS)
            d.ellipse([x - ar, y - ar, x + ar, y + ar], fill=hexrgb(COL["acc"], 50), outline=hexrgb(COL["acc"], 100), width=SS)
    if model.get("plot_other") and model["others"]:
        pts = [px(o["lat"], o["lon"]) for o in model["others"]]
        if len(pts) > 1:
            d.line(pts, fill=(230, 120, 20, 220), width=3 * SS)
        for (x, y) in pts:
            d.ellipse([x - 7 * SS, y - 7 * SS, x + 7 * SS, y + 7 * SS], fill=(230, 120, 20, 255), outline=(255, 255, 255, 255), width=2 * SS)
    order = {"green": 0, "red": 1, "gray": 2}
    pins = sorted(model["markers"], key=lambda m: order[m["kind"]])
    for m in pins:
        x, y = px(m["lat"], m["lon"]); draw_pin(d, x, y, COL[m["kind"]], 1.1 * SS)
    ov = ov.resize((W, H), Image.LANCZOS)
    img = Image.alpha_composite(img.convert("RGBA"), ov)
    d = ImageDraw.Draw(img)
    f = font(14, True)
    # labels: outside pins -> right of pin; slot pins -> stacked to the left/below the cluster
    slot_rows = 0
    pins = [m for m in pins if "slot" not in m] + sorted([m for m in pins if "slot" in m], key=lambda m: m["lon"])
    for m in pins:
        x, y = px(m["lat"], m["lon"]); x /= SS; y /= SS
        if m["kind"] == "green":
            label(d, x + 14, y - 20, "Location", f)
        elif "slot" not in m:
            label(d, x + 14, y - 20, m["short"] + " " + model["tz"], f)
        else:
            # slot labels go below the fixed-slot cluster, one row each, with a leader line
            ly = cy / SS + 18 + slot_rows * 20
            lx = cx / SS - 30
            d.line([(x, y + 2), (lx + 2, ly)], fill=(60, 60, 60, 200), width=1)
            label(d, lx + 6, ly, (m["short"] + (" " + model["tz"] if m["kind"] == "red" else "")), font(13, True))
            slot_rows += 1
    if model.get("plot_other"):
        for o in model["others"]:
            x, y = px(o["lat"], o["lon"]); x /= SS; y /= SS
            label(d, x + 12, y - 9, f"{o['type']} {o['timeLocal']}", font(13, True))
    # header
    d.rounded_rectangle([12, 12, 12 + max(d.textlength(title, font(17, True)), d.textlength(subtitle, font(14))) + 24, 70],
                        8, fill=(255, 255, 255, 235), outline=(180, 180, 180, 255))
    d.text((24, 20), title, font=font(17, True), fill=(20, 20, 20)); d.text((24, 45), subtitle, font=font(14), fill=(60, 60, 60))
    # legend
    items = [("green", "Location (jobsite)"), ("fence", f"Geofence ({model['radius']:g} m)"),
             ("red", "Clock event (outside fence: actual spot)"), ("gray", "Not at jobsite (placeholder)"),
             ("acc", "GPS accuracy")] + ([("path", "While on the clock, off site")] if model.get("plot_other") and model["others"] else [])
    lf = font(12); lw = max(d.textlength(t, lf) for _, t in items) + 44
    # legend goes in the bottom corner away from the geofence
    lx0 = 12 if cx / SS > W / 2 else W - lw - 12
    ly0 = H - 22 - len(items) * 20 - 16
    d.rounded_rectangle([lx0, ly0, lx0 + lw, H - 26], 8, fill=(255, 255, 255, 235), outline=(180, 180, 180, 255))
    for i, (k, t) in enumerate(items):
        yy = ly0 + 10 + i * 20 + 8
        if k == "path":
            d.ellipse([lx0 + 13, yy - 6, lx0 + 25, yy + 6], fill=(230, 120, 20, 255), outline=(255, 255, 255, 255))
        elif k in ("fence", "acc"):
            a = 80 if k == "fence" else 50
            d.ellipse([lx0 + 12, yy - 7, lx0 + 26, yy + 7], fill=hexrgb(COL[k], a), outline=hexrgb(COL[k], 160))
        else:
            draw_pin(d, lx0 + 19, yy + 8, COL[k], 0.55)
        d.text((lx0 + 34, yy), t, font=lf, fill=(20, 20, 20), anchor="lm")
    d.text((W - 6, H - 6), "© OpenStreetMap contributors", font=font(11), fill=(60, 60, 60), anchor="rd",
           stroke_width=2, stroke_fill=(255, 255, 255))
    img.convert("RGB").save(path)
    return zoom


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("tracks_json")
    ap.add_argument("--out", required=True, help="output path prefix (no extension)")
    ap.add_argument("--title", default="GPS issue")
    ap.add_argument("--subtitle", default="")
    ap.add_argument("--tz-label", default="ET")
    ap.add_argument("--size", type=int, default=900)
    ap.add_argument("--plot-other", action="store_true")
    a = ap.parse_args()
    a.title, a.subtitle = no_ids(a.title), no_ids(a.subtitle)
    raw = json.load(open(a.tracks_json))
    model = build_model(raw, a.tz_label)
    model["plot_other"] = a.plot_other
    write_html(model, a.out + ".html", a.title, a.subtitle, a.plot_other)
    z = write_png(model, a.out + ".png", a.title, a.subtitle, a.size, a.size)
    g = model["geofence"]
    summary = {"radius_used_m": model["radius"], "radii": {k: g.get(k) for k in (
        "continuousTrackingRadiusMeters",)},
        "events": model["events"],
        "other_points": [{k: o[k] for k in ("type", "result", "timeLocal")} for o in model["others"]],
        "png_zoom": z, "files": [a.out + ".html", a.out + ".png"]}
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
