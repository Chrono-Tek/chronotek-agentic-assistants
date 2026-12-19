#!/usr/bin/env python3
"""schedule_week_plot.py - weekly schedule chart from a saved get_schedules (group_by=employee) response.
  python3 schedule_week_plot.py sched.json --out /path/prefix --title "<Company> · <Region>, <Team>: schedule for <week>" [--tz-label ET]
Writes <out>.png and <out>.csv. Two-shift days are stacked with a ✈ marker; the bottom strip shows
per-job coverage with red hatching for gaps inside a job's scheduled window."""
import json,csv,argparse,datetime as dt
import re as _re
# Chronotek IDs stay out of displayed text (owner rule): strip UUIDs and bare hex IDs or prefixes (8+ hex chars with a digit and a letter), with any label word in front.
_IDRX=_re.compile(r'(?:\b(?:timecard|alert|team|job|employee|schedule|location|travel|card)\s*(?:id)?\s*[:#]?\s*)?(?:\b[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}\b|\b(?=[0-9a-fA-F]*\d)(?=[0-9a-fA-F]*[a-fA-F])[0-9a-fA-F]{8,}\b)',_re.I)
def no_ids(s):
  if not isinstance(s,str): return s
  t=_IDRX.sub('',s); t=_re.sub(r'\(\s*\)|\[\s*\]','',t); t=_re.sub(r'\s+([,;:)\]])',r'\1',t)
  return _re.sub(r'\s{2,}',' ',t).strip(' ,;:-–')
from collections import defaultdict
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, Rectangle, Patch
ap=argparse.ArgumentParser(); ap.add_argument('sched'); ap.add_argument('--out',required=True)
ap.add_argument('--title',default='Weekly schedule'); ap.add_argument('--subtitle',default=None); ap.add_argument('--tz-label',default='ET'); A=ap.parse_args()
A.title=no_ids(A.title); A.subtitle=no_ids(A.subtitle)
raw=json.load(open(A.sched)); d=raw.get('data',raw); days=d['workWeekDates']
P=lambda s:dt.datetime.fromisoformat(s[:19])
# Stand-ins: *Any Employee / *Open Schedule (shared IDs) and legacy star-named look-alikes hold schedules only.
# They are never people: keep them out of per-person rows, and report their scheduled minutes as coverage needing a person.
STANDIN_IDS={'anyemployee','openschedules'}
def is_standin(eid=None,name=None):
  return str(eid or '').strip().lower() in STANDIN_IDS or str(name or '').strip().startswith('*')
STANDIN_ROWS=[]
# Any Time / Any Day (duration-only) schedules: stored start/end are placeholders; only the duration matters.
# isDurationOnly (or wasDurationOnlySchedule after clock-in) marks them; isMergeDay = Any Day (one obligation repeated on
# every day of mergeDayStart..mergeDayEnd; count its hours once). Never draw or compare against the placeholder window.
def dur_kind(x):
  if not (x.get('isDurationOnly') or x.get('wasDurationOnlySchedule')): return None
  return 'Any Day' if x.get('isMergeDay') else 'Any Time'
def dur_label(x):
  k=dur_kind(x)
  if k=='Any Day' and x.get('mergeDayStartDateRegionLocal'):
    return f"Any Day {str(x['mergeDayStartDateRegionLocal'])[:10]}..{str(x.get('mergeDayEndDateRegionLocal') or '')[:10]}"
  return k
# --- response-shape compatibility (server 7.x get_schedules: groups[] and *Display fields; older builds: employees[] and *RegionLocal)
def norm(x):
  for k in list(x):
    if k.endswith('Display') and isinstance(x[k],str): x.setdefault(k[:-7]+'RegionLocal',x[k][:19])
  return x
def iter_sched(d):
  """Yield (employee_name, wrapper, assignment) from a saved get_schedules(group_by=employee) response (older employee-schedule shape also accepted)."""
  if d.get('groupBy')=='job': raise SystemExit('save get_schedules with group_by=employee for this script')
  seen=set()
  for g in d.get('groups') or d.get('employees') or []:
    e=g.get('employee') or g
    n=no_ids((e.get('firstName','')+' '+e.get('lastName','')).strip())
    sid=e.get('employeeId') or e.get('id')
    for a in g.get('assignments',[]):
      x=norm(dict(a.get('assignment',a)))
      if x.get('timecardId') and x['timecardId'] in seen: continue
      seen.add(x.get('timecardId'))
      if is_standin(sid or x.get('employeeId'),n):
        STANDIN_ROWS.append(dict(name=n,date=x.get('workDate'),job=jobname(a,x),status=x.get('status'),minutes=x.get('scheduledPaidMinutes') or 0)); continue
      yield n,a,x
def jobname(a,x):
  j=x.get('job') or a.get('job') or {}
  return j.get('displayName') or j.get('name') or a.get('locationName') or a.get('jobName') or x.get('jobName') or 'Job'
def jobid(a,x): return (x.get('job') or a.get('job') or {}).get('jobId') or a.get('jobId') or x.get('jobId')
_jobname=jobname
def jobname(a,x): return no_ids(_jobname(a,x)) or 'Job'
PAL=['#2b6cb0','#dd6b20','#2f855a','#805ad5','#c53030','#b7791f','#2c7a7b','#d53f8c','#4a5568','#975a16']
work=[];travel=[];DURW=[]
for n,a,x in iter_sched(d):
    if dur_kind(x):
      DURW.append(dict(emp=n,date=x['workDate'],job=jobname(a,x),label=dur_label(x),hrs=(x.get('scheduledPaidMinutes') or 0)/60,kind=x['kind'],status=x['status'])); continue
    if not x.get('scheduledStartRegionLocal') or not x.get('scheduledEndRegionLocal'): continue
    r=dict(emp=n,date=x['workDate'],job=jobname(a,x),s=P(x['scheduledStartRegionLocal']),e=P(x['scheduledEndRegionLocal']),hrs=(x.get('scheduledPaidMinutes') or 0)/60,kind=x['kind'],status=x['status'])
    (work if x['kind']=='work' else travel).append(r)
if not work and not DURW: raise SystemExit('no scheduled work shifts in this week')
with open(A.out+'.csv','w',newline='') as f:
  w=csv.writer(f); w.writerow(['employee','date','job','start','end','hours','kind','status'])
  for r in sorted(work+travel,key=lambda r:(r['emp'],r['s'])):
    w.writerow([r['emp'],r['date'],r['job'] if r['kind']=='work' else 'Travel to '+r['job'],r['s'].strftime('%H:%M'),r['e'].strftime('%H:%M'),f"{r['hrs']:.2f}",r['kind'],r['status']])
  for r in DURW: w.writerow([r['emp'],r['date'] if r['label']=='Any Time' else r['label'],r['job'],'','',f"{r['hrs']:.2f}",r['kind']+' ('+r['label'].split(' 2')[0]+')',r['status']])
def lab(t):
  h=t.hour%12 or 12; m=f":{t.minute:02d}" if t.minute else ""; return f"{h}{m}{'a' if t.hour<12 else 'p'}"
def span(r):
  a,b=lab(r['s']),lab(r['e'])
  if a[-1]==b[-1]: a=a[:-1]
  return f"{a}–{b}"
jobs=sorted({r['job'] for r in work}); COL={j:PAL[i%len(PAL)] for i,j in enumerate(jobs)}
emps=sorted({r['emp'] for r in work+[r for r in DURW if r['kind']=='work']}, key=lambda n:(-sum(r['hrs'] for r in work if r['emp']==n),n))
tot={n:sum(r['hrs'] for r in work if r['emp']==n)+sum(r['hrs'] for r in DURW if r['emp']==n and r['kind']=='work') for n in emps}
trv={n:sum(r['hrs'] for r in travel if r['emp']==n) for n in emps}
cell=defaultdict(list)
for r in work: cell[(r['emp'],r['date'])].append(r)
for v in cell.values(): v.sort(key=lambda r:r['s'])
nE=len(emps); nD=len(days); rows=[(day,jb) for day in days for jb in jobs]
gh=0.55*nE+1.5; ch=0.22*len(rows)+1.2; H=gh+ch+2.6
fig=plt.figure(figsize=(16,H),dpi=100)
ax=fig.add_axes([0.13,(ch+1.4)/H,0.79,gh/H])
ax.set_xlim(0,nD+1); ax.set_ylim(nE,0); ax.axis('off')
fig.suptitle(A.title,fontsize=17,fontweight='bold',y=1-0.25/H)
th=sum(trv.values())
fig.text(0.5,1-0.6/H,A.subtitle or f"Scheduled work shifts from Chronotek. Times {A.tz_label}. Hours = scheduled work hours; planned travel shown as ✈ and excluded from totals.",ha='center',fontsize=10.5,color='#444')
for j,day in enumerate(days):
  ax.text(j+0.5,-0.15,dt.date.fromisoformat(day).strftime('%a %b %-d'),ha='center',va='bottom',fontsize=12,fontweight='bold')
ax.text(nD+0.5,-0.15,'Total hrs',ha='center',va='bottom',fontsize=12,fontweight='bold')
for i,n in enumerate(emps):
  ax.add_patch(Rectangle((0,i),nD+1,1,color='#f4f6f8' if i%2==0 else 'white',zorder=0))
  ax.text(-0.05,i+0.5,n,ha='right',va='center',fontsize=12)
  for j,day in enumerate(days):
    sh=cell.get((n,day),[])
    if not sh: ax.text(j+0.5,i+0.5,'—',ha='center',va='center',color='#bbb',fontsize=12); continue
    k=len(sh)
    if k==1:
      r=sh[0]; ax.add_patch(FancyBboxPatch((j+0.08,i+0.2),0.84,0.6,boxstyle='round,pad=0.01,rounding_size=0.05',fc=COL[r['job']],ec='none'))
      ax.text(j+0.5,i+0.5,span(r),ha='center',va='center',color='white',fontsize=10.5,fontweight='bold')
    else:
      bh=(0.8-0.06*(k-1))/k
      for q,r in enumerate(sh):
        y0=i+0.1+q*(bh+0.06)
        ax.add_patch(FancyBboxPatch((j+0.2,y0),0.74,bh,boxstyle='round,pad=0.005,rounding_size=0.04',fc=COL[r['job']],ec='none'))
        ax.text(j+0.57,y0+bh/2,span(r),ha='center',va='center',color='white',fontsize=10 if k==2 else 8,fontweight='bold')
      if len({r['job'] for r in sh})>1: ax.text(j+0.11,i+0.5,'✈',ha='center',va='center',fontsize=13,color='#333',rotation=-90)
  ax.text(nD+0.5,i+0.5,f"{tot[n]:.1f}",ha='center',va='center',fontsize=13,fontweight='bold')
for j in range(nD+2): ax.plot([j,j],[0,nE],color='#d0d4d9',lw=0.8)
for i in range(nE+1): ax.plot([0,nD+1],[i,i],color='#d0d4d9',lw=0.8)
ax.add_patch(Rectangle((nD,0),1,nE,fill=False,ec='#888',lw=1.2))
hdl=[Patch(color=COL[j],label=j) for j in jobs]+[plt.Line2D([],[],ls='none',marker='$✈$',color='#333',ms=12,label='Travel between sites (two-site day)')]
fig.legend(handles=hdl,loc='upper left',bbox_to_anchor=(0.13,(ch+1.35)/H),ncol=min(4,len(hdl)),fontsize=10.5,frameon=False)
fig.text(0.92,(ch+1.2)/H,f"Team total: {sum(tot.values()):.1f} h work + {th:.1f} h travel",ha="right",fontsize=11,fontweight="bold")
cax=fig.add_axes([0.13,0.5/H,0.79,ch/H])
def hr(t,base): return (t-dt.datetime.combine(base,dt.time())).total_seconds()/3600
T0=int(min(hr(r['s'],r['s'].date()) for r in work)); T1=min(36,int(max(hr(r['e'],r['s'].date()) for r in work)+0.999))
T0-=T0%2; T1+=T1%2
cax.set_xlim(T0,T1); cax.set_ylim(len(rows),0)
cax.set_title("Per-job coverage (bar = at least one person scheduled; red hatch = uncovered gap inside that job's scheduled window; number = people on site)",fontsize=10.5,loc='left')
gaps=[]
for y,(day,jb) in enumerate(rows):
  sh=[r for r in work if r['date']==day and r['job']==jb]; base=dt.date.fromisoformat(day)
  if y%len(jobs)==0: cax.add_patch(Rectangle((T0,y),T1-T0,len(jobs),color='#f4f6f8' if (y//len(jobs))%2==0 else 'white',zorder=0))
  cax.text(T0-0.1,y+0.5,f"{base.strftime('%a %-m/%-d')}  {jb[:18]}",ha='right',va='center',fontsize=8.5,color=COL[jb])
  if not sh: cax.text(T0+0.1,y+0.5,'no shifts',va='center',fontsize=8,color='#999'); continue
  iv=[(hr(r['s'],base),hr(r['e'],base)) for r in sh]
  pts=sorted({h for p in iv for h in p})
  for a,b in zip(pts,pts[1:]):
    c=sum(1 for s,e in iv if s<=a and e>=b)
    if c:
      cax.add_patch(Rectangle((a,y+0.15),b-a,0.7,color=COL[jb],alpha=min(1,0.5+0.25*(c-1))))
      if b-a>=0.5: cax.text((a+b)/2,y+0.5,str(c),ha='center',va='center',fontsize=7.5,color='white',fontweight='bold')
    else:
      cax.add_patch(Rectangle((a,y+0.15),b-a,0.7,fc='#fde8e8',ec='#c53030',hatch='///',lw=0.6)); gaps.append((day,jb,a,b))
for h in range(T0,T1+1,2): cax.axvline(h,color='#ccc',lw=0.6,zorder=0)
cax.set_xticks(range(T0,T1+1,2)); cax.set_xticklabels([lab(dt.time(h%24)) for h in range(T0,T1+1,2)],fontsize=9)
cax.set_yticks([]); [s.set_visible(False) for k,s in cax.spines.items() if k!='bottom']
fig.savefig(A.out+'.png',dpi=100)
two=sum(1 for v in cell.values() if len({r['job'] for r in v})>1)
print(json.dumps(dict(png=A.out+'.png',csv=A.out+'.csv',stand_in_coverage=dict(rows=len(STANDIN_ROWS),scheduled_hours=round(sum(r['minutes'] for r in STANDIN_ROWS)/60,1),note='stand-in/look-alike occurrences: coverage still needing a person; not in per-person hours',items=[f"{r['date']} {r['job']} ({r['name']})" for r in STANDIN_ROWS]),work_hours=round(sum(tot.values()),1),travel_hours=round(th,1),
  duration_only=dict(note='Any Time / Any Day: no time window (placeholders suppressed); each Any Day counted once in hours',items=[f"{r['emp']}: {r['job']}, {r['label'] if r['label']!='Any Time' else 'Any Time '+r['date']}, {r['hrs']:g}h ({r['status']})" for r in DURW]),
  two_site_days=two,coverage_gaps=[dict(date=g[0],job=g[1],from_h=round(g[2],2),to_h=round(g[3],2)) for g in gaps]),indent=1))
