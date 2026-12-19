#!/usr/bin/env python3
"""build_export.py - self-contained HTML + landscape PDF of scorecard.json (read-only).
  python3 build_export.py --in scorecard.json --outdir export [--title "..."] [--tz-label ET]
PDF uses headless google-chrome / chromium; if neither exists, only the HTML is written."""
import json, os, re, shutil, subprocess, datetime as dt, argparse
import re as _re
# Chronotek IDs stay out of displayed text (owner rule): strip UUIDs and bare hex IDs or prefixes (8+ hex chars with a digit and a letter), with any label word in front.
_IDRX=_re.compile(r'(?:\b(?:timecard|alert|team|job|employee|schedule|location|travel|card)\s*(?:id)?\s*[:#]?\s*)?(?:\b[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}\b|\b(?=[0-9a-fA-F]*\d)(?=[0-9a-fA-F]*[a-fA-F])[0-9a-fA-F]{8,}\b)',_re.I)
def no_ids(s):
  if not isinstance(s,str): return s
  t=_IDRX.sub('',s); t=_re.sub(r'\(\s*\)|\[\s*\]','',t); t=_re.sub(r'\s+([,;:)\]])',r'\1',t)
  return _re.sub(r'\s{2,}',' ',t).strip(' ,;:-–')
ap=argparse.ArgumentParser(); ap.add_argument('--in',dest='inp',default='scorecard.json'); ap.add_argument('--outdir',default='export')
ap.add_argument('--title',default=None); ap.add_argument('--tz-label',default='ET'); A=ap.parse_args()
d=json.load(open(A.inp)); cfg=d['config']; meta=d.get('meta',{})
ALL=['reliability','punctuality','site','adherence','travel','clean']
D=[k for k in ALL if k!='travel' or d.get('travel_scored')]
LAB=dict(reliability=('Reliability','Reliab.'),punctuality=('Punctuality','Punct.'),site=('Site compliance','Site'),
  adherence=('Schedule adherence','Adherence'),travel=('Travel efficiency','Travel'),clean=('Clean timecards','Clean'))
O={'clean':'c','alert':'a','missed':'m','noshow_unresolved':'u','on_clock':'o','upcoming':'p'}
nz=lambda v:50 if v is None else v
days=d['days']; emps=[]; skipped=[]
for e in d['employees']:
  if e['total'] is None: skipped.append(e['name']); continue
  r=e['raw']; g=lambda k,dv=0:dv if r.get(k) is None else r[k]
  cal=''.join(''.join(O[e['calendar'][x][k]['o']] if x in e['calendar'] and k in e['calendar'][x] else '-' for k in '12') for x in days)
  emps.append(dict(n=no_ids(e['name']),T=e['total'],tr=e['trend'] or 0,wk=e['weekly'],s=[nz(e['scores'][k]) for k in D],h=[[nz(h[k]) for k in D] for h in e['half_scores']],
    w=[[nz(ws[k]) for k in D] if ws else None for ws in e['weekly_scores']],cal=cal,
    r=dict(sch=g('scheduled'),wk=g('worked'),un=g('unresolved_noshows'),late=g('punctuality'),ot=g('ontime_rate'),gps=g('gps_alerts'),
      site=g('site'),adh=g('adherence'),em=g('early_min'),om=g('over_min'),cl=g('clean'),lc=g('long_cards'),l1=[g('leg1_missed'),g('leg1_sched')],l2=[g('leg2_missed'),g('leg2_sched')],
      tp=g('travel_planned'),ta=g('travel_actual'))))
if not emps: raise SystemExit('no scored employees')
tot=lambda k:sum((e['raw'].get(k) or 0) for e in d['employees'])
team=dict(sch=tot('scheduled'),wk=tot('worked'),l1m=tot('leg1_missed'),l1=tot('leg1_sched'),l2m=tot('leg2_missed'),l2=tot('leg2_sched'),gps=tot('gps_alerts'))
# team-level callout only when 2nd-site legs fail far more often than 1st legs
r1=team['l1m']/team['l1'] if team['l1'] else 0; r2=team['l2m']/team['l2'] if team['l2'] else 0
callout='' if not (team['l2']>=3 and r2>=0.5 and r2>=2*r1) else (f"Second-site legs are missed far more than first legs: {team['l2m']} of {team['l2']} second legs vs {team['l1m']} of {team['l1']} first legs. "
  "Because it hits the whole team it barely moves anyone's relative score; treat it as a team-level problem at the handoff between sites.")
unres=[e['name'] for e in d['employees'] if e['raw'].get('unresolved_noshows')]
gaps=d['gaps']+([f"Not scored (no closed shifts in the window): {', '.join(skipped)}."] if skipped else [])
gen=dt.datetime.fromisoformat(d['generated'])
fd=lambda x:dt.date.fromisoformat(x).strftime('%a %b %-d, %Y')
ws,we=meta.get('window_start',days[0]),meta.get('window_end',days[-1])
title=no_ids(A.title or ((meta.get('team') or 'Team')+' Scorecard'))
hdr=no_ids(' · '.join(x for x in [meta.get('company'),(meta.get('region') or '')+(' region' if meta.get('region') else ''),meta.get('team')] if x))
FLOOR=dict(reliability='5 pts',punctuality='5 min',site='0.10',adherence='3 min',travel='0.15',clean='0.10')
DEF=dict(reliability=('1 − (missed + 1 extra per unresolved no-show) ÷ scheduled shifts','higher'),punctuality=('avg minutes clocked in after scheduled start (early = 0)','lower'),
  site="GPS warnings (outside the job's tracking radius) per worked shift",adherence=('early-out + over-run minutes per scheduled hour worked','lower'),
  travel=('actual ÷ estimated drive minutes on closed travel timecards','lower'),clean=(f"share of closed cards with any alert, or clocked out {cfg['long_card_min']}+ min past scheduled end",'lower'))
DEF['site']=(DEF['site'],'lower')
DATA=dict(days=days,emps=emps,dk=D,dims=[LAB[k][0] for k in D],short=[LAB[k][1] for k in D],rows=[[LAB[k][0],DEF[k][0],DEF[k][1],FLOOR[k]] for k in D],
  travel_off=not d.get('travel_scored'),weights=[cfg['weights'][k] for k in D],strong=cfg['tiers']['strong'],focus=cfg['tiers']['needs_focus'],grace=cfg['grace_min'],
  weeks=[dt.date.fromisoformat(w).strftime('%b %-d') for w in d['weeks']],gaps=gaps,team=team,unres=unres,callout=callout)
gen_s=gen.strftime('%a %b %-d, %Y, %-I:%M %p')+' '+A.tz_label
win_s=f"rolling {cfg.get('days',28)//7} weeks, {fd(ws)} – {fd(we)}"
HTML=r"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>__TITLE__</title>
<style>
:root{--t1:#1d1f23;--t2:#4a4f57;--t3:#7a808a;--bd:#e3e5e8;--bg:#fff;--sub:#f6f7f8;--c0:#2f6fde;--c1:#e3a81b;--neg:#d6453d;--oth:#9aa0a8;--warn:#b5651d;--ok:#2e8540}
*{box-sizing:border-box}body{font-family:-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:var(--t1);background:var(--bg);margin:0;font-size:14px;line-height:1.45}
main{max-width:1240px;margin:0 auto;padding:28px 24px 60px}
h1{font-size:26px;margin:0 0 4px}h2{font-size:18px;margin:0 0 4px}.sub{color:var(--t2);margin:0}.cap{color:var(--t3);font-size:12.5px;margin:0 0 10px}
section{margin-top:30px;break-inside:avoid-page}section.long{break-inside:auto}
.card{border:1px solid var(--bd);border-radius:12px;padding:16px;background:var(--bg)}
.callout{border:1px solid #f0d3b0;background:#fdf6ee;border-radius:10px;padding:12px 14px;margin:10px 0}.callout b{display:block}
.metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:12px}.metric{border:1px solid var(--bd);border-radius:10px;padding:12px}
.metric .v{font-size:22px;font-weight:600}.metric .l{color:var(--t2)}.metric .dd{color:var(--t3);font-size:12px}
table{border-collapse:collapse;width:100%}th,td{padding:7px 8px;border-bottom:1px solid var(--bd);text-align:right;vertical-align:middle}
th{font-size:12px;color:var(--t3);font-weight:600}td.l,th.l{text-align:left}
.warn{color:var(--warn);font-weight:600}.ok{color:var(--ok);font-weight:600}
.controls{display:flex;flex-wrap:wrap;gap:12px;align-items:end;margin:10px 0}.controls label{font-size:12px;color:var(--t2);display:flex;flex-direction:column;gap:3px}
select,button{font:inherit;padding:5px 8px;border:1px solid var(--bd);border-radius:8px;background:var(--bg)}
.seg button.on{background:var(--t1);color:#fff}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:16px}.radars{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
.radars .card{padding:6px}.radars .nm{font-size:12px;text-align:center;font-weight:600}
.props div{display:flex;justify-content:space-between;border-bottom:1px solid var(--bd);padding:6px 0;gap:12px}.props span:first-child{color:var(--t2)}
ul{margin:6px 0;padding-left:20px}li{margin:3px 0}.eq{font-family:Georgia,serif;font-size:15px;margin:6px 0;padding:6px 10px;background:var(--sub);border-radius:6px;display:inline-block}
.print-only{display:none}
@page{size:letter landscape;margin:10mm}
@media print{body{font-size:11px}main{padding:0;max-width:none}.screen-only{display:none!important}.print-only{display:block}
 section{margin-top:16px}h1{font-size:20px}.metric .v{font-size:17px}th,td{padding:4px 6px}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}
 .pb{break-before:page} .qs #quad svg{max-height:225px} #heat svg{max-height:250px} .metrics{margin-top:8px} .radars .card{padding:2px}}
</style></head><body><main>
<header><h1>__TITLE__</h1>
<p class="sub">__HDR__</p>
<p class="sub">Window: __WIN__, closed timecards only · Generated __GEN__ · Default weighting: Reliability ×3</p>
<p class="cap">For the owner and supervisors only. Scores are relative to this team: 50 = team typical.</p></header>

<section><h2>Team at a glance</h2>
<div class="callout" id="callout"></div>
<div class="metrics" id="metrics"></div></section>

<section><h2>Ranking</h2><p class="cap" id="rankcap"></p>
<div class="card"><table id="rank"></table></div></section>

<section><h2>Score heatmap</h2><p class="cap" id="heatcap"></p>
<div class="card" id="heat"></div></section>

<section><h2>Raw rates</h2><p class="cap">Closed timecards, __WIN__. GPS = warnings outside the job's tracking radius (per worked shift). Adherence = minutes off schedule per scheduled hour worked.</p>
<div class="card"><table id="raw"></table></div></section>

<section class="screen-only"><h2>Employee profile</h2>
<div class="controls"><label>Employee<select id="who"></select></label></div>
<div class="grid2"><div class="card" id="radar"></div><div class="card props" id="props"></div></div></section>

<section class="print-only pb"><h2>Employee profiles</h2><p class="cap">Blue = employee's dimension scores; dashed gray ring = team typical (50).</p>
<div class="radars" id="radars"></div></section>

<section class="qs"><h2>Reliability vs site compliance</h2><p class="cap">Top right is the target. x = Reliability score, y = Site compliance score.</p>
<div class="card" id="quad"></div></section>

<section class="pb"><h2>Shift calendar</h2><p class="cap">Two bars per day: top = 1st site leg, bottom = 2nd site leg. Today's legs still on the clock or not yet closed are faded and not scored.</p>
<div class="card" id="cal"></div></section>

<section class="pb long"><h2>How scores work</h2>
<p>Each dimension turns a raw rate into a score against the team's own spread, so 50 is team typical and the model works on any team without retuning.</p>
<div class="eq">z = (rate − team median) ÷ max(team spread, noise floor)</div><br>
<div class="eq">score = clip(50 + 20 × z, 0, 100), flipped so lower-is-better rates score higher</div><br>
<div class="eq">total = Σ(weight × score) ÷ Σ weight</div>
<div class="card" style="margin-top:10px"><table id="dims"></table></div>
<p id="tiertext"></p>
<div class="screen-only"><div class="controls" id="presets"></div><div class="controls" id="wsel"></div></div>
</section>

<section><h2>Data gaps</h2><ul id="gaps"></ul></section>
</main>
<script>
const DATA=__DATA__;
const DIMS=DATA.dims,SHORT=DATA.short,DK=DATA.dk,IR=DK.indexOf("reliability"),IS=DK.indexOf("site");
const PRESETS={reliability:DK.map(k=>k=="reliability"?3:1),equal:DK.map(()=>1),nooverlap:DK.map(k=>k=="clean"?0:1)};
const PLAB={reliability:"Reliability ×3 (default)",equal:"Equal weights",nooverlap:"Drop Clean timecards"};
let W=DATA.weights.slice(),preset="reliability",who=null;
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));
const total=(s,w)=>{let n=0,d=0;s.forEach((v,i)=>{n+=v*w[i];d+=w[i]});return d?n/d:0};
const tier=x=>x>=DATA.strong?"Strong":x<DATA.focus?"Needs focus":"Steady";
const pct=x=>Math.round(x*100)+"%",sg=x=>(x>0?"+":x<0?"−":"")+Math.abs(x).toFixed(1);
function ranked(){const def=W.join()==DATA.weights.join();const r=DATA.emps.map(e=>def?{e,tot:e.T,trend:e.tr,weekly:e.wk}:({e,tot:total(e.s,W),trend:total(e.h[1],W)-total(e.h[0],W),weekly:e.w.map(x=>x?total(x,W):null)}));
 const m=r.reduce((a,b)=>a+b.tot,0)/r.length,sd=Math.sqrt(r.reduce((a,b)=>a+(b.tot-m)**2,0)/r.length)||1;
 r.forEach(x=>x.z=(x.tot-m)/sd);return r.sort((a,b)=>b.tot-a.tot)}
function flags(e,z){const f=[];if(z>=1)f.push("High outlier");if(z<=-1)f.push("Low outlier");
 e.s.forEach((v,i)=>{if(v>=70)f.push(SHORT[i]+" high");if(v<=30)f.push(SHORT[i]+" low")});if(e.r.un)f.push(e.r.un+" unresolved no-show");return f.join(" · ")||"—"}
function spark(vals){const p=[];vals.forEach((v,i)=>{if(v!==null)p.push([6+i*34,26-v/100*22])});
 return `<svg width="84" height="30" viewBox="0 0 80 30"><line x1="4" x2="76" y1="15" y2="15" stroke="#d5d8dc" stroke-dasharray="2 2"/><polyline points="${p.map(q=>q.join(",")).join(" ")}" fill="none" stroke="var(--c0)" stroke-width="1.75"/>${p.map(q=>`<circle cx="${q[0]}" cy="${q[1]}" r="2.2" fill="var(--c0)"/>`).join("")}</svg>`}
function radar(s,small){const cx=300,cy=small?195:200,R=small?105:140,n=s.length,pt=(i,v)=>{const a=-Math.PI/2+2*Math.PI*i/n;return[cx+Math.cos(a)*R*v/100,cy+Math.sin(a)*R*v/100]};
 const poly=v=>v.map((x,i)=>pt(i,x).join(",")).join(" ");let o=`<svg width="100%" viewBox="${small?"0 40 600 320":"0 0 600 400"}">`;
 [25,75,100].forEach(r=>o+=`<polygon points="${poly(s.map(()=>r))}" fill="none" stroke="#e3e5e8"/>`);
 s.forEach((_,i)=>{const p=pt(i,100);o+=`<line x1="${cx}" y1="${cy}" x2="${p[0]}" y2="${p[1]}" stroke="#e3e5e8"/>`});
 o+=`<polygon points="${poly(s.map(()=>50))}" fill="none" stroke="var(--oth)" stroke-width="1.5" stroke-dasharray="5 4"/><polygon points="${poly(s)}" fill="rgba(47,111,222,.18)" stroke="var(--c0)" stroke-width="2"/>`;
 s.forEach((v,i)=>{const p=pt(i,v);o+=`<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="var(--c0)"/>`});
 const L=small?SHORT:DIMS;L.forEach((d,i)=>{const p=pt(i,small?115:122),a=Math.abs(p[0]-cx)<10?"middle":p[0]>cx?"start":"end";o+=`<text x="${p[0]}" y="${p[1]+5}" text-anchor="${a}" font-size="${small?26:13}" fill="#4a4f57">${d} ${Math.round(s[i])}</text>`});
 if(!small)o+=`<text x="${cx}" y="392" text-anchor="middle" font-size="12" fill="#7a808a">Dashed gray ring = team typical (50)</text>`;return o+"</svg>"}
function heat(R){const cw=170,lw=150,rh=30,w=lw+cw*DIMS.length,h=34+rh*R.length;let o=`<svg width="100%" viewBox="0 0 ${w} ${h}">`;
 DIMS.forEach((d,i)=>o+=`<text x="${lw+i*cw+cw/2}" y="20" text-anchor="middle" font-size="13" fill="#7a808a">${d}</text>`);
 R.forEach((r,j)=>{o+=`<text x="0" y="${34+j*rh+19}" font-size="13" fill="#4a4f57">${esc(r.e.n)}</text>`;
  r.e.s.forEach((v,i)=>{const t=v/100,c=`rgb(${Math.round(232-t*185)},${Math.round(240-t*129)},${Math.round(252-t*30)})`;
   o+=`<rect x="${lw+i*cw+2}" y="${34+j*rh+2}" width="${cw-4}" height="${rh-4}" rx="4" fill="${c}"/><text x="${lw+i*cw+cw/2}" y="${34+j*rh+19}" text-anchor="middle" font-size="12.5" fill="${t>.55?"#fff":"#1d1f23"}">${Math.round(v)}</text>`})});return o+"</svg>"}
function quad(){const w=900,h=420,p=50,X=v=>p+v/100*(w-2*p),Y=v=>h-p-v/100*(h-2*p);let o=`<svg width="100%" viewBox="0 0 ${w} ${h}">`;
 o+=`<rect x="${p}" y="${p}" width="${w-2*p}" height="${h-2*p}" fill="none" stroke="#e3e5e8"/><line x1="${X(50)}" x2="${X(50)}" y1="${p}" y2="${h-p}" stroke="#c9ccd1" stroke-dasharray="4 4"/><line x1="${p}" x2="${w-p}" y1="${Y(50)}" y2="${Y(50)}" stroke="#c9ccd1" stroke-dasharray="4 4"/>`;
 o+=`<text x="${p}" y="${h-4}" font-size="16" fill="#7a808a">← Misses more shifts</text><text x="${w-p}" y="${h-4}" text-anchor="end" font-size="16" fill="#7a808a">Works more shifts →</text>`;
 o+=`<text x="${p+4}" y="${p-10}" font-size="16" fill="#7a808a">↑ Fewer GPS warnings</text><text x="${p+4}" y="${h-p+16}" font-size="16" fill="#7a808a">↓ More GPS warnings</text>`;
 const seen={};DATA.emps.forEach(e=>{const x=X(e.s[IR]),y=Y(IS<0?50:e.s[IS]),k=Math.round(x/20)+","+Math.round(y/14);const off=(seen[k]=(seen[k]||0)+1)-1;
  o+=`<circle cx="${x}" cy="${y}" r="6" fill="var(--c0)"/><text x="${x+9}" y="${y+4+off*14}" font-size="17" fill="#1d1f23">${esc(e.n.split(" ")[0])}</text>`});return o+"</svg>"}
function cal(R){const left=130,cw=52,rh=34,top=56,days=DATA.days,w=left+days.length*cw+60,h=top+R.length*rh+8;
 const F={c:"var(--c0)",a:"var(--c1)",m:"var(--neg)",u:"var(--neg)",p:"var(--oth)",o:"var(--oth)"};
 const leg=[["c","Worked, no alert"],["a","Worked, GPS warning"],["m","Missed"],["u","Missed, no-show unresolved"],["p","Today, not closed"]];
 let o=`<svg width="100%" viewBox="0 0 ${w} ${h}">`;leg.forEach((l,i)=>o+=`<g transform="translate(${left+i*210},6)"><rect width="12" height="12" rx="2" fill="${F[l[0]]}" opacity="${l[0]=="p"?.45:1}" stroke="${l[0]=="u"?"#1d1f23":"none"}" stroke-width="2"/><text x="18" y="11" font-size="12" fill="#4a4f57">${l[1]}</text></g>`);
 days.forEach((d,i)=>{const dt=new Date(d+"T12:00:00");if(i==0||dt.getDay()==1)o+=`<text x="${left+i*cw+2}" y="${top-8}" font-size="12" fill="#7a808a">${dt.toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"})}</text>`});
 R.forEach((r,j)=>{const e=r.e;o+=`<text x="0" y="${top+j*rh+20}" font-size="12.5" fill="#4a4f57">${esc(e.n)}</text>`;
  days.forEach((d,i)=>[0,1].forEach(g=>{const c=e.cal[i*2+g],x=left+i*cw,y=top+j*rh+2+g*14;
   o+=c=="-"?`<rect x="${x}" y="${y}" width="${cw-4}" height="12" rx="2" fill="none" stroke="#e3e5e8"/>`:`<rect x="${x}" y="${y}" width="${cw-4}" height="12" rx="2" fill="${F[c]}" opacity="${c=="p"||c=="o"?.45:1}" stroke="${c=="u"?"#1d1f23":"none"}" stroke-width="2"><title>${esc(e.n)} ${d} ${g?"2nd":"1st"} site leg</title></rect>`}))});return o+"</svg>"}
function props(e,r){const x=e.r;return [["Score",r.tot.toFixed(1)+" · "+tier(r.tot)],["Trend",sg(r.trend)],["Shifts worked",`${x.wk} of ${x.sch} (${x.sch?pct(x.wk/x.sch):"—"})`],["Unresolved no-shows",x.un],
 ["1st / 2nd site leg missed",`${x.l1[0]} of ${x.l1[1]} · ${x.l2[0]} of ${x.l2[1]}`],["Avg minutes late",`${x.late.toFixed(1)} (on time within ${DATA.grace} min: ${pct(x.ot)})`],["GPS warnings",`${x.gps} on ${x.wk} worked shifts`],
 ...(DK.includes("travel")?[["Travel minutes",`${x.ta} actual vs ${x.tp} estimated`]]:[]),["Minutes off schedule",`${x.em} early out · ${x.om} over-run`],["Cards to review",pct(x.cl)+(x.lc?` (incl. ${x.lc} long card)`:"")]].map(p=>`<div><span>${p[0]}</span><span>${esc(p[1])}</span></div>`).join("")}
function render(){const R=ranked(),t=DATA.team;
 const co=$("callout");co.textContent=DATA.callout;co.style.display=DATA.callout?"":"none";
 $("heatcap").textContent="Dimension scores 0–100, 50 = team typical."+(DATA.travel_off?" Travel efficiency is not scored (not enough closed travel data).":"");
 $("metrics").innerHTML=[[`${t.wk} of ${t.sch}`,"Scheduled shifts worked",(t.sch?pct(t.wk/t.sch):"—")+" attendance"],[`${t.l2m} of ${t.l2}`,"2nd-site legs missed",`1st legs: ${t.l1m} of ${t.l1} missed`],
  [t.gps,"GPS warnings",(t.wk?(t.gps/t.wk).toFixed(2):"0")+" per worked shift, outside the tracking radius"],[DATA.unres.length,"Unresolved no-show"+(DATA.unres.length==1?"":"s"),DATA.unres.join(", ")||"none"]]
  .map(m=>`<div class="metric"><div class="v">${m[0]}</div><div class="l">${m[1]}</div><div class="dd">${m[2]}</div></div>`).join("");
 $("rankcap").textContent=`Weights: ${SHORT.map((s,i)=>s+" "+W[i]).join(", ")}. Trend = last 2 weeks minus prior 2 weeks. Sparkline = weekly score for the weeks of ${DATA.weeks.join(", ")}; dashed line = 50. Tiers: Strong ${DATA.strong}+, Steady ${DATA.focus}–${DATA.strong-1}, Needs focus under ${DATA.focus}.`;
 $("rank").innerHTML=`<tr><th>#</th><th class="l">Employee</th><th>Score</th><th class="l">Tier</th><th>Trend</th><th class="l">Weekly</th><th class="l">Flags</th></tr>`+R.map((r,i)=>{const tr=tier(r.tot);
  return `<tr><td>${i+1}</td><td class="l">${esc(r.e.n)}</td><td>${r.tot.toFixed(1)}</td><td class="l ${tr=="Strong"?"ok":tr=="Needs focus"?"warn":""}">${tr}</td><td class="${r.trend<=-10?"warn":""}">${sg(r.trend)}</td><td class="l">${spark(r.weekly)}</td><td class="l">${esc(flags(r.e,r.z))}</td></tr>`}).join("");
 $("heat").innerHTML=heat(R);
 $("raw").innerHTML=`<tr><th class="l">Employee</th><th>Worked</th><th>Attendance</th><th>1st leg missed</th><th>2nd leg missed</th><th>Avg min late</th><th>GPS</th><th>Adherence</th><th>Cards to review</th></tr>`+
  R.map(r=>{const x=r.e.r;return `<tr><td class="l">${esc(r.e.n)}</td><td>${x.wk} / ${x.sch}</td><td>${x.sch?pct(x.wk/x.sch):"—"}${x.un?` · ${x.un} unresolved`:""}</td><td>${x.l1[0]} / ${x.l1[1]}</td><td>${x.l2[0]} / ${x.l2[1]}</td><td>${x.late.toFixed(1)}</td><td>${x.gps} (${x.site.toFixed(2)})</td><td>${x.adh.toFixed(1)}</td><td>${pct(x.cl)}</td></tr>`}).join("");
 const sel=R.find(r=>r.e.n==who)||R[R.length-1];who=sel.e.n;$("who").innerHTML=DATA.emps.map(e=>`<option${e.n==who?" selected":""}>${esc(e.n)}</option>`).join("");
 $("radar").innerHTML=radar(sel.e.s,false);$("props").innerHTML=props(sel.e,sel);
 $("radars").innerHTML=R.map(r=>`<div class="card"><div class="nm">${esc(r.e.n)} · ${r.tot.toFixed(1)}</div>${radar(r.e.s,true)}</div>`).join("");
 $("quad").innerHTML=quad();$("cal").innerHTML=cal(R);
 const rows=DATA.rows;
 $("dims").innerHTML=`<tr><th class="l">Dimension</th><th class="l">Raw rate</th><th class="l">Better when</th><th>Noise floor</th><th>Weight</th></tr>`+rows.map((r,i)=>`<tr><td class="l">${r[0]}</td><td class="l">${r[1]}</td><td class="l">${r[2]}</td><td>${r[3]}</td><td>${W[i]}</td></tr>`).join("")+
  (DATA.travel_off?`<tr><td class="l">Travel efficiency</td><td class="l">actual vs estimated travel minutes</td><td class="l">lower</td><td>—</td><td>not scored</td></tr>`:"");
 $("tiertext").textContent=`Tiers: Strong at ${DATA.strong}+, Steady ${DATA.focus}–${DATA.strong-1}, Needs focus below ${DATA.focus}. Outliers: total 1+ standard deviation from the team mean; a dimension flag at 70+ or 30 or less. Team spread is the median absolute deviation; the noise floor keeps tiny differences from swinging scores. Default weights: Reliability 3, every other dimension 1, so missed shifts can't be offset by other dimensions.`;
 $("presets").innerHTML=`<span class="seg">${Object.keys(PLAB).map(k=>`<button data-p="${k}" class="${preset==k?"on":""}">${PLAB[k]}</button>`).join(" ")} <button data-p="custom" class="${preset=="custom"?"on":""}" disabled>Custom</button></span> <button id="reset">Reset to default</button>`;
 $("wsel").innerHTML=DIMS.map((d,i)=>`<label>${d} weight<select data-i="${i}">${[0,1,2,3].map(v=>`<option value="${v}"${W[i]==v?" selected":""}>${v?v:"0 (off)"}</option>`).join("")}</select></label>`).join("");
 $("gaps").innerHTML=DATA.gaps.map(g=>`<li>${esc(g)}</li>`).join("");}
document.addEventListener("click",ev=>{const b=ev.target.closest("button");if(!b)return;if(b.id=="reset"){W=PRESETS.reliability.slice();preset="reliability";render()}else if(b.dataset.p&&PRESETS[b.dataset.p]){preset=b.dataset.p;W=PRESETS[preset].slice();render()}});
document.addEventListener("change",ev=>{const t=ev.target;if(t.id=="who"){who=t.value;render()}else if(t.dataset.i!==undefined){W[+t.dataset.i]=+t.value;preset="custom";render()}});
render();
</script></body></html>"""
html=HTML.replace('__DATA__',json.dumps(DATA,separators=(',',':'))).replace('__GEN__',gen_s).replace('__TITLE__',title).replace('__HDR__',hdr).replace('__WIN__',win_s)
os.makedirs(A.outdir,exist_ok=True)
base=os.path.abspath(os.path.join(A.outdir,re.sub(r'[^a-z0-9]+','-',title.lower()).strip('-')+'_'+we))
open(base+'.html','w').write(html)
chrome=next((shutil.which(c) for c in ('google-chrome','google-chrome-stable','chromium','chromium-browser') if shutil.which(c)),None)
if chrome:
  subprocess.run([chrome,'--headless=new','--no-sandbox','--disable-gpu','--no-pdf-header-footer','--run-all-compositor-stages-before-draw','--virtual-time-budget=5000',
    f'--print-to-pdf={base}.pdf','file://'+base+'.html'],check=True,capture_output=True)
  print(base+'.html', base+'.pdf')
else: print(base+'.html', '(no Chrome/Chromium found: PDF skipped)')
