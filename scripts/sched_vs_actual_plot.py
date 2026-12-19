#!/usr/bin/env python3
"""sched_vs_actual_plot.py - scheduled vs actual chart for a date range (closed days only).
  python3 sched_vs_actual_plot.py --sched wk1.json [wk2.json ...] --start YYYY-MM-DD --end YYYY-MM-DD --out /path/prefix
     [--variance-emp variance_job_employee.json] [--variance-job variance_job_shift.json] [--title "..."] [--tz-label ET]
--sched: saved get_schedules (group_by=employee) responses covering every week in the range.
--variance-*: saved get_supervisor_report report_type=job-hours-variance responses (grain job_employee / job_shift) for the same range; when
omitted, totals are summed from the schedule rows instead. Writes <out>.png and <out>.csv."""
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
from matplotlib.patches import Rectangle, Patch
from matplotlib.lines import Line2D
from matplotlib.colors import to_rgb
ap=argparse.ArgumentParser(); ap.add_argument('--sched',nargs='+',required=True); ap.add_argument('--start',required=True); ap.add_argument('--end',required=True)
ap.add_argument('--out',required=True); ap.add_argument('--variance-emp'); ap.add_argument('--variance-job'); ap.add_argument('--title',default='Scheduled vs actual')
ap.add_argument('--tz-label',default='ET'); A=ap.parse_args()
A.title=no_ids(A.title)
D0,D1=A.start,A.end; d0=dt.date.fromisoformat(D0)
days=[(d0+dt.timedelta(i)).isoformat() for i in range((dt.date.fromisoformat(D1)-d0).days+1)]; ND=len(days)
P=lambda s:dt.datetime.fromisoformat(s[:19]) if s else None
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
lighten=lambda c:tuple(1-(1-v)*0.2 for v in to_rgb(c))
data=lambda f:(lambda j:j.get('data',j))(json.load(open(f)))
rows=[];seen=set();JID={}
for f in A.sched:
    for en,a,x in iter_sched(data(f)):
      if not (D0<=x['workDate']<=D1) or x.get('timecardId') in seen and x.get('timecardId'): continue
      seen.add(x.get('timecardId'))
      nm=((x.get('employeeFirstName') or '')+' '+(x.get('employeeLastName') or '')).strip() or en
      jl=jobname(a,x); JID.setdefault(jl,set()).add(jobid(a,x))
      dk=dur_kind(x)
      rows.append(dict(emp=nm.strip(),date=x['workDate'],job=jl,kind=x['kind'],status=x['status'],dur=dur_label(x) if dk else None,
        s=None if dk else P(x.get('scheduledStartRegionLocal')),e=None if dk else P(x.get('scheduledEndRegionLocal')),ci=P(x.get('clockInRegionLocal')),co=P(x.get('clockOutRegionLocal')),
        sm=x.get('scheduledPaidMinutes') or 0,am=x.get('actualPaidMinutes') or 0,over=x.get('overScheduledMinutes') or 0,unres=x.get('hasUnresolvedIssues')))
if not rows: raise SystemExit('no schedule rows in range')
def status(r):
  if r['status']=='missed_schedule': return 'missed'
  t=[]
  if r.get('dur'): t.append(r['dur'].split(' 2')[0]+f" {r['sm']/60:g}h")
  if r['kind']=='travel': t.append('travel')
  if r['sm']==0: t.append('unscheduled')
  if r['ci'] and r['s'] and r['ci']>r['s']: t.append(f"late start {int((r['ci']-r['s']).total_seconds()/60)}m")
  if r['over']>0: t.append(f"overrun +{r['over']/60:.1f}h")
  if r['co'] and r['e'] and r['sm']>0 and r['co']<r['e'] and not t: t.append('left early')
  return ('worked' if r['ci'] else r['status'])+(' ('+', '.join(t)+')' if t else '')
for r in rows: r['st']=status(r)
jobs=sorted({r['job'] for r in rows}); COL={j:PAL[i%len(PAL)] for i,j in enumerate(jobs)}; LIGHT={j:lighten(COL[j]) for j in jobs}
E=defaultdict(lambda:[0,0]); rep=[]
if A.variance_emp:
  vd=data(A.variance_emp); rep=[r for r in vd['rows'] if not is_standin(r.get('employeeId'),r.get('employeeName'))]; src='job-hours-variance report'
  STANDIN_ROWS.extend(dict(name=r.get('employeeName'),date=None,job=r.get('jobName'),status='report',minutes=r.get('scheduledMinutes') or 0) for r in vd['rows'] if is_standin(r.get('employeeId'),r.get('employeeName')))
  if vd.get('hasMore'): print('WARNING: variance report hasMore=true; save every page before charting')
  for r in rep: E[r['employeeName']][0]+=r['scheduledMinutes'] or 0; E[r['employeeName']][1]+=r['actualMinutes'] or 0
else:
  src='schedule rows'
  for r in rows: E[r['emp']][0]+=r['sm']; E[r['emp']][1]+=r['am']
for r in rows: E[r['emp']]
emps=sorted(E,key=lambda n:(E[n][1]-E[n][0],n)); nE=len(emps)
TS=sum(v[0] for v in E.values())/60; TA=sum(v[1] for v in E.values())/60
fm=lambda t:t.strftime('%Y-%m-%d %H:%M') if t else ''
with open(A.out+'.csv','w',newline='') as f:
  w=csv.writer(f); w.writerow(['source','employee','date','job','kind','sched_start','sched_end','clock_in','clock_out','scheduled_h','actual_h','delta_h','status'])
  for r in sorted(rows,key=lambda r:(emps.index(r['emp']),r['date'],r['ci'] or r['s'] or dt.datetime.min)):
    w.writerow(['get_schedules',r['emp'],r['date'],r['job'] if r['kind']=='work' else 'Travel to '+r['job'],r['kind'],fm(r['s']),fm(r['e']),fm(r['ci']),fm(r['co']),
      f"{r['sm']/60:.2f}",f"{r['am']/60:.2f}",f"{(r['am']-r['sm'])/60:.2f}",r['st']])
  for r in rep:
    w.writerow([f'job-hours-variance ({D0}..{D1} total)',r['employeeName'],f'{D0}..{D1}',r.get('jobName') or r.get('locationName'),'report','','','','',
      f"{(r['scheduledMinutes'] or 0)/60:.2f}",f"{(r['actualMinutes'] or 0)/60:.2f}",f"{(r['differenceMinutes'] or 0)/60:.2f}",'unresolved time' if r.get('hasUnresolvedTime') else 'report total'])
def hr(t,base): return (t-dt.datetime.combine(base,dt.time())).total_seconds()/3600
T0,T1=5,24
gh=0.75*nE+0.8; th=0.3*(3*len(jobs)+1)+0.6; H=gh+th+6.2; W=max(16,2.2*ND+5)
fig=plt.figure(figsize=(W,H),dpi=100); yf=lambda inch:inch/H
fig.suptitle(A.title,fontsize=15.5,fontweight='bold',y=1-yf(0.2))
fig.text(0.5,1-yf(0.5),f"Grid: shift rows from get_schedules (times {A.tz_label}, each day drawn 5a–midnight). Right columns and bar chart: {src}.",ha='center',fontsize=10,color='#444')
fig.text(0.5,1-yf(0.8),f"Team: {TS:.1f}h sched · {TA:.1f}h actual · {TA-TS:+.1f}h · {100*TA/TS if TS else 0:.0f}% worked",ha='center',va='center',fontsize=11.5,fontweight='bold')
ax=fig.add_axes([0.11,yf(th+4.4),0.87,yf(gh)])
NC=ND+4*0.45
ax.set_xlim(0,NC); ax.set_ylim(nE,0); ax.axis('off')
def cx(j,h): return j+0.05+0.9*(min(max(h,T0),T1)-T0)/(T1-T0)
for j,day in enumerate(days):
  ax.text(j+0.5,-0.12,dt.date.fromisoformat(day).strftime('%a %b %-d'),ha='center',va='bottom',fontsize=12,fontweight='bold')
  for h,l in [(6,'6a'),(12,'12p'),(18,'6p')]: ax.text(cx(j,h),-0.02,l,ha='center',va='bottom',fontsize=7,color='#999')
for k,h in enumerate(['Sched h','Actual h','Δ h','% worked']): ax.text(ND+0.45*k+0.225,-0.12,h,ha='center',va='bottom',fontsize=11,fontweight='bold')
cell=defaultdict(list)
for r in rows: cell[(r['emp'],r['date'])].append(r)
for i,n in enumerate(emps):
  ax.add_patch(Rectangle((0,i),NC,1,color='#f4f6f8' if i%2==0 else 'white',zorder=0))
  ax.text(-0.05,i+0.5,n,ha='right',va='center',fontsize=12)
  for j,day in enumerate(days):
    base=dt.date.fromisoformat(day); sh=cell.get((n,day),[])
    for h in (6,12,18): ax.plot([cx(j,h)]*2,[i+0.12,i+0.66],color='#e2e5e9',lw=0.6,zorder=1)
    if not sh: ax.text(j+0.5,i+0.42,'—',ha='center',va='center',color='#bbb',fontsize=12); continue
    y0,y1=i+0.18,i+0.62; sm=sum(r['sm'] for r in sh); am=sum(r['am'] for r in sh)
    for r in sh:
      c=COL[r['job']]
      if r['kind']=='travel':
        if r['ci'] and r['co']:
          a,b=hr(r['ci'],base),hr(r['co'],base); ax.add_patch(Rectangle((cx(j,a),y0+0.12),cx(j,b)-cx(j,a),0.2,color='#777',zorder=4))
        continue
      if r['s'] and r['e'] and r['sm']>0:
        a,b=hr(r['s'],base),hr(r['e'],base)
        ax.add_patch(Rectangle((cx(j,a),y0),cx(j,b)-cx(j,a),y1-y0,fc=LIGHT[r['job']],ec=c,lw=1.3,zorder=2))
        if r['status']=='missed_schedule':
          ax.add_patch(Rectangle((cx(j,a),y0),cx(j,b)-cx(j,a),y1-y0,fc='none',ec='#c53030',hatch='xxx',lw=1.4,zorder=3))
          ax.text((cx(j,a)+cx(j,b))/2,(y0+y1)/2,'✕',ha='center',va='center',fontsize=15,color='#c53030',fontweight='bold',zorder=5)
      if r['ci'] and r['co']:
        a,b=hr(r['ci'],base),hr(r['co'],base); clip=b>T1
        ax.add_patch(Rectangle((cx(j,a),y0+0.07),max(cx(j,b)-cx(j,a),0.004),y1-y0-0.14,color=c,zorder=4))
        if r['s'] and r['ci']>r['s']: ax.plot(cx(j,a),y0-0.03,marker='v',color='#d69e2e',ms=6,zorder=6)
        if r['over']>0 and r['e']:
          e0=max(a,hr(r['e'],base)); ax.add_patch(Rectangle((cx(j,e0),y0+0.07),cx(j,b)-cx(j,e0),y1-y0-0.14,fc='none',ec='#742a2a',hatch='////',lw=0,zorder=5))
        if clip: ax.annotate('',xy=(j+0.99,(y0+y1)/2),xytext=(j+0.93,(y0+y1)/2),arrowprops=dict(arrowstyle='->',color='#742a2a',lw=1.5),zorder=6)
    ovr=sum(r['over'] for r in sh); cos=[r['co'] for r in sh if r['co']]
    late=ovr>60 and cos and max(cos).date()>base
    txt=f"{am/60:.1f} / {sm/60:.1f}h"+(f" · ran to {max(cos).strftime('%-I:%M%p').lower()[:-1]} +1d" if late else '')
    ax.text(j+0.5,i+0.82,txt,ha='center',va='center',fontsize=9.5 if not late else 8.5,fontweight='bold' if ovr>60 else 'normal',color='#742a2a' if ovr>60 else '#333')
  s,a=E[n][0]/60,E[n][1]/60
  for k,(val,col) in enumerate([(f"{s:.1f}",'#222'),(f"{a:.1f}",'#222'),(f"{a-s:+.1f}",'#c53030' if a-s<0 else '#2f855a'),(f"{100*a/s:.0f}%" if s else '—','#222')]):
    ax.text(ND+0.45*k+0.225,i+0.5,val,ha='center',va='center',fontsize=12,fontweight='bold',color=col)
for j in range(ND+1): ax.plot([j,j],[0,nE],color='#d0d4d9',lw=0.8)
for k in range(1,5): ax.plot([ND+0.45*k]*2,[0,nE],color='#d0d4d9',lw=0.8)
for i in range(nE+1): ax.plot([0,NC],[i,i],color='#d0d4d9',lw=0.8)
ax.add_patch(Rectangle((ND,0),1.8,nE,fill=False,ec='#888',lw=1.2))
hdl=[Patch(fc=LIGHT[jb],ec=COL[jb],lw=1.3,label=f'{jb} — scheduled') for jb in jobs]+[Patch(color=COL[jb],label=f'{jb} — worked') for jb in jobs]+[
  Patch(fc='white',ec='#c53030',hatch='xxx',label='Missed shift (no clock-in) ✕'),Line2D([],[],ls='none',marker='v',color='#d69e2e',ms=7,label='Late start'),
  Patch(fc='white',ec='#742a2a',hatch='////',label='Worked past scheduled end'),Patch(color='#777',label='Travel')]
fig.legend(handles=hdl,loc='upper center',bbox_to_anchor=(0.5,yf(th+4.35)),ncol=4,fontsize=10,frameon=False)
bx=fig.add_axes([0.11,yf(th+0.9),0.86,yf(2.3)])
x=range(nE); wdt=0.38
bx.bar([k-wdt/2 for k in x],[E[n][0]/60 for n in emps],wdt,color='#cbd5e0',ec='#718096',label='Scheduled h')
bx.bar([k+wdt/2 for k in x],[E[n][1]/60 for n in emps],wdt,color='#2d3748',label='Actual h')
top=max([max(v) for v in E.values()]+[60])/60
for k,n in enumerate(emps):
  s,a=E[n][0]/60,E[n][1]/60; bx.text(k,max(s,a)+top*0.04,f"{a-s:+.1f}h",ha='center',fontsize=9.5,color='#c53030' if a<s else '#2f855a',fontweight='bold')
bx.set_xticks(list(x)); bx.set_xticklabels([n.replace(' ','\n') for n in emps],fontsize=9.5)
bx.set_ylabel('Hours'); bx.set_ylim(0,top*1.2)
bx.set_title(f'Scheduled vs actual by employee, sorted by delta ({src}, {D0} to {D1})',fontsize=11,loc='left')
bx.legend(fontsize=9.5,frameon=False,loc='upper right'); [bx.spines[k].set_visible(False) for k in ('top','right')]
tx=fig.add_axes([0.11,yf(0.15),0.86,yf(th)]); tx.axis('off')
rep_job={}
if A.variance_job:
  byid={}
  for r in data(A.variance_job)['rows']:
    v=byid.setdefault(r.get('jobId') or r.get('jobName'),[0,0]); v[0]+=r['scheduledMinutes'] or 0; v[1]+=r['actualMinutes'] or 0
  for jl,ids in JID.items():
    hit=[byid[i] for i in ids if i in byid]
    if hit: rep_job[jl]=[sum(h[0] for h in hit),sum(h[1] for h in hit)]
tx.set_title('Per-job daily hours, work shifts only (travel excluded).'+(' Report total from the job-hours-variance report (job_shift).' if rep_job else ''),fontsize=10.5,loc='left')
cols=['Job','Hours']+[dt.date.fromisoformat(d).strftime('%a %-m/%-d') for d in days]+['Sum of days']+(['Report total'] if rep_job else [])
cellt=[];colors=[]
for jb in jobs:
  for lab,key in [('Scheduled','sm'),('Actual','am'),('Δ',None)]:
    vals=[]
    for d in days:
      rr=[r for r in rows if r['date']==d and r['job']==jb and r['kind']=='work']
      s=sum(r['sm'] for r in rr)/60; a=sum(r['am'] for r in rr)/60
      vals.append(s if key=='sm' else a if key=='am' else a-s)
    fmt=(lambda v:f"{v:+.1f}") if key is None else (lambda v:f"{v:.1f}")
    extra=[]
    if rep_job:
      rs,ra=[v/60 for v in rep_job.get(jb,[0,0])]; extra=[fmt(rs if key=='sm' else ra if key=='am' else ra-rs)]
    cellt.append([jb[:22] if key=='sm' else '',lab]+[fmt(v) for v in vals]+[fmt(sum(vals))]+extra); colors.append([LIGHT[jb]]*len(cols))
t=tx.table(cellText=cellt,colLabels=cols,cellColours=colors,loc='upper center',cellLoc='center')
t.auto_set_font_size(False); t.set_fontsize(10); t.scale(1,1.35)
for (rI,cI),c in t.get_celld().items():
  if rI==0: c.set_text_props(fontweight='bold'); c.set_facecolor('#e2e8f0')
  elif rI%3==0 and cI>1: c.set_text_props(color='#c53030',fontweight='bold')
fig.savefig(A.out+'.png',dpi=100)
print(json.dumps(dict(png=A.out+'.png',csv=A.out+'.csv',stand_in_rows_excluded=len(STANDIN_ROWS),stand_in_scheduled_hours=round(sum(r['minutes'] for r in STANDIN_ROWS)/60,1),scheduled_h=round(TS,1),actual_h=round(TA,1),
  missed=sum(1 for r in rows if r['status']=='missed_schedule'),duration_only_rows=sum(1 for r in rows if r.get('dur')),overruns=sum(1 for r in rows if r['over']>0),
  unresolved_time_rows=[f"{r['employeeName']} · {r.get('jobName')}" for r in rep if r.get('hasUnresolvedTime')],
  note='Report rows with unresolved time have null minutes (counted as 0 in the chart); say their actuals are not computable yet.' if any(r.get('hasUnresolvedTime') for r in rep) else ''),indent=1))
