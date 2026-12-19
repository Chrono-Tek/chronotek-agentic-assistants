#!/usr/bin/env python3
"""infractions_5wk_plot.py - "top offenders" chart: infractions per employee by type + per-week heatmap.
  python3 infractions_5wk_plot.py --infractions inf_wk*.json --sched sched_wk*.json --start YYYY-MM-DD --end YYYY-MM-DD
     --out /path/prefix [--details details.json] [--title "..."] [--team-label "<Team>"] [--week-start 0]
--infractions: saved get_infractions responses (all resolution states) covering the range.
--sched: saved get_schedules (group_by=employee) responses, one per work week (adds missed-schedule rows and the roster).
--details: optional {timecardId: get_shift_detail data} for missed shifts, to attach no-show alert IDs.
--end should be the last fully closed day; anything later is excluded. --week-start: 0=Mon ... 6=Sun.
Writes <out>.png and <out>.csv."""
import json,csv,argparse,datetime as dt
import re as _re
# Chronotek IDs stay out of displayed text (owner rule): strip UUIDs and bare hex IDs or prefixes (8+ hex chars with a digit and a letter), with any label word in front.
_IDRX=_re.compile(r'(?:\b(?:timecard|alert|team|job|employee|schedule|location|travel|card)\s*(?:id)?\s*[:#]?\s*)?(?:\b[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}\b|\b(?=[0-9a-fA-F]*\d)(?=[0-9a-fA-F]*[a-fA-F])[0-9a-fA-F]{8,}\b)',_re.I)
def no_ids(s):
  if not isinstance(s,str): return s
  t=_IDRX.sub('',s); t=_re.sub(r'\(\s*\)|\[\s*\]','',t); t=_re.sub(r'\s+([,;:)\]])',r'\1',t)
  return _re.sub(r'\s{2,}',' ',t).strip(' ,;:-–')
from collections import defaultdict,Counter
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle, Patch
ap=argparse.ArgumentParser(); ap.add_argument('--infractions',nargs='+',required=True); ap.add_argument('--sched',nargs='*',default=[])
ap.add_argument('--details'); ap.add_argument('--start',required=True); ap.add_argument('--end',required=True); ap.add_argument('--out',required=True)
ap.add_argument('--title',default=None); ap.add_argument('--team-label',default='team'); ap.add_argument('--week-start',type=int,default=0)
ap.add_argument('--with-ids',action='store_true',help='add timecard_id and alert_id columns to the CSV (only when the owner asks for IDs)'); A=ap.parse_args()
A.title=no_ids(A.title); A.team_label=no_ids(A.team_label)
# Stand-ins: *Any Employee / *Open Schedule (shared IDs) and legacy star-named look-alikes hold schedules only.
# They are never people: keep them out of per-person rows, and report their scheduled minutes as coverage needing a person.
STANDIN_IDS={'anyemployee','openschedules'}
def is_standin(eid=None,name=None):
  return str(eid or '').strip().lower() in STANDIN_IDS or str(name or '').strip().startswith('*')
STANDIN_ROWS=[]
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
START,END=A.start,A.end
data=lambda f:(lambda j:j.get('data',j))(json.load(open(f)))
det=json.load(open(A.details)) if A.details else {}
def wk(d): x=dt.date.fromisoformat(d); return (x-dt.timedelta(days=(x.weekday()-A.week_start)%7)).isoformat()
WEEKS=[];w=dt.date.fromisoformat(wk(START))
while w.isoformat()<=END: WEEKS.append(w.isoformat()); w+=dt.timedelta(7)
TYPE={'noshow':'No-show / missed schedule','lateclockin':'Late clock-in','missedclockout':'Missed clock-out',
 'clockinnotatjob':'Not At Jobsite','clockoutnotatjob':'Not At Jobsite','leftjob':'Left Jobsite'}
nm=lambda o:no_ids(((o or {}).get('firstName','')+' '+(o or {}).get('lastName','')).strip()) or 'Unknown'
jn=lambda o:no_ids((o or {}).get('displayName') or (o or {}).get('locationName') or (o or {}).get('name') or (o or {}).get('jobName') or '')
ev={}; excluded=[]
for f in A.infractions:
  for i in data(f).get('infractions',[]):
    if not (START<=i['workDate']<=END): excluded.append(i); continue
    _e=i.get('employee') or {}
    if is_standin(_e.get('employeeId') or _e.get('id'),nm(_e)): STANDIN_ROWS.append(dict(name=nm(_e),date=i['workDate'],job=jn(i.get('job')),status=i.get('eventTypeKey'),minutes=0)); continue
    k=(i['timecardId'],i.get('timecardAlertId'),i['eventTypeKey'])
    t=TYPE.get(i['eventTypeKey'],'Travel' if 'travel' in i['eventTypeKey'] else 'Other')
    ev[k]=dict(employee=nm(i.get('employee')),date=i['workDate'],week=wk(i['workDate']),job=jn(i.get('job')),type=t,severity=i.get('severity',''),
      resolution=(i.get('resolutionState') or '')+(' (excused)' if i.get('excused') else ''),timecard_id=i['timecardId'],alert_id=i.get('timecardAlertId') or '',source='get_infractions')
emps=set(); schedW=set()
for f in A.sched:
  d=data(f)
  for g in d.get('groups') or d.get('employees') or []:
    _e=g.get('employee') or g
    if not is_standin(_e.get('employeeId') or _e.get('id'),nm(_e)): emps.add(nm(_e))
  for en,a,x in iter_sched(d):
      schedW.add(wk(x['workDate']))
      if x['status']!='missed_schedule' or not (START<=x['workDate']<=END): continue
      tc=x['timecardId']; dd=det.get(tc) or {}
      al=[q for q in dd.get('timecardEvents',[]) if q.get('isWarningAlert') or q.get('isCriticalAlert')]
      ns=[q for q in al if q.get('eventTypeKey')=='noshow']
      if any(k[0]==tc and k[2]=='noshow' for k in ev): continue
      state='unresolved' if x.get('hasUnresolvedIssues') else 'not flagged unresolved'
      base=dict(employee=en,date=x['workDate'],week=wk(x['workDate']),job=jobname(a,x),type=TYPE['noshow'],timecard_id=tc)
      if ns:
        for q in ns: ev[(tc,q['timecardAlertId'],'noshow')]=dict(base,severity='critical' if q.get('isCriticalAlert') else 'warning',resolution=state,alert_id=q['timecardAlertId'],source='schedules missed + shift detail')
      else:
        ev[(tc,'','missed_schedule')]=dict(base,severity='critical' if x.get('hasCriticalIssues') else 'warning' if x.get('hasWarningIssues') else '',
          resolution=state+'; no reviewable alert (resolve manually in ETC)',alert_id='',source='schedules missed_schedule')
rows=sorted(ev.values(),key=lambda r:(r['employee'],r['date'],r['type']))
for r in rows: emps.add(r['employee'])
if not schedW: schedW=set(WEEKS)
with open(A.out+'.csv','w',newline='') as f:
  # People-facing CSV: no Chronotek IDs unless the owner asked for them (--with-ids).
  cols=['employee','date','week','job','type','severity','resolution','source']+(['timecard_id','alert_id'] if A.with_ids else [])
  w=csv.writer(f); w.writerow([('resolution_state' if c=='resolution' else c) for c in cols])
  for r in rows: w.writerow([r[k] for k in cols])
TYPES=['No-show / missed schedule','Late clock-in','Missed clock-out','Not At Jobsite','Left Jobsite','Travel','Other']
COL={'No-show / missed schedule':'#c53030','Late clock-in':'#d69e2e','Missed clock-out':'#805ad5','Not At Jobsite':'#2b6cb0','Left Jobsite':'#38a169','Travel':'#dd6b20','Other':'#718096'}
LBL={'Not At Jobsite':'Not At Jobsite (clock in/out)'}
cnt=defaultdict(Counter); crit=Counter(); wcnt=defaultdict(Counter)
for r in rows:
  cnt[r['employee']][r['type']]+=1; wcnt[r['employee']][r['week']]+=1
  if r['severity']=='critical': crit[r['employee']]+=1
E=sorted(emps,key=lambda n:(-sum(cnt[n].values()),n)); tot={n:sum(cnt[n].values()) for n in E}
if not E: raise SystemExit('no employees or events')
fs=lambda d:dt.date.fromisoformat(d).strftime('%b %-d')
H=max(7,0.55*len(E)+3.5); yf=lambda i:i/H
fig=plt.figure(figsize=(16,H),dpi=100)
fig.suptitle(A.title or f"Infractions by employee, {fs(START)} – {fs(END)}",fontsize=17,fontweight='bold',y=1-yf(0.2))
fig.text(0.5,1-yf(0.55),f"Chronotek. {len(rows)} deduplicated events (all resolution states) from closed timecards and past missed shifts; nothing still on the clock. Counts are minimums.",ha='center',fontsize=10.5,color='#444')
ax=fig.add_axes([0.11,yf(1.4),0.44,1-yf(2.4)])
y=list(range(len(E))); left=[0]*len(E)
for t in TYPES:
  v=[cnt[n][t] for n in E]
  if not any(v): continue
  ax.barh(y,v,left=left,color=COL[t],height=0.68,edgecolor='white',lw=0.8)
  for i,(l,x) in enumerate(zip(left,v)):
    if x>=2: ax.text(l+x/2,i,str(x),ha='center',va='center',color='white',fontsize=9.5,fontweight='bold')
  left=[a+b for a,b in zip(left,v)]
for i,n in enumerate(E): ax.text(tot[n]+0.3,i,str(tot[n])+(f"  [{crit[n]} critical]" if crit[n] else ""),va='center',fontsize=12,fontweight='bold')
ax.set_yticks(y); ax.set_yticklabels(E,fontsize=12); ax.invert_yaxis()
ax.set_xlim(0,max(tot.values())*1.15+1.5); ax.set_xlabel(f'Events ({fs(START)} – {fs(END)})',fontsize=11)
for k in ('top','right'): ax.spines[k].set_visible(False)
ax.grid(axis='x',color='#e2e8f0',lw=0.8); ax.set_axisbelow(True)
ax.set_title('A. Events per employee by type',loc='left',fontsize=13,fontweight='bold',pad=10)
present=[t for t in TYPES if any(cnt[n][t] for n in E)]; absent=[t for t in TYPES if t not in present]
if present: fig.legend(handles=[Patch(color=COL[t],label=LBL.get(t,t)) for t in present],loc='lower left',bbox_to_anchor=(0.11,yf(0.35)),ncol=3,fontsize=11,frameon=False)
fig.text(0.11,yf(0.15),("Zero events found: "+", ".join(absent)+".  " if absent else "")+"[n critical] marks critical-severity events"+("; none were found." if not sum(crit.values()) else "."),fontsize=9.5,color='#555')
hx=fig.add_axes([0.66,yf(1.6),0.29,1-yf(3.0)])
mx=max([max(wcnt[n].values(),default=0) for n in E]+[1])
for i,n in enumerate(E):
  for j,w in enumerate(WEEKS):
    if w not in schedW:
      hx.add_patch(Rectangle((j,i),1,1,fc='#edf2f7',ec='white',lw=2)); hx.text(j+0.5,i+0.5,'–',ha='center',va='center',color='#a0aec0',fontsize=11); continue
    v=wcnt[n][w]; a=v/mx
    hx.add_patch(Rectangle((j,i),1,1,fc=plt.cm.Reds(0.08+0.82*a),ec='white',lw=2))
    hx.text(j+0.5,i+0.5,str(v),ha='center',va='center',fontsize=12,fontweight='bold',color='white' if a>0.5 else '#222')
hx.set_xlim(0,len(WEEKS)); hx.set_ylim(len(E)+0.9,0)
hx.set_xticks([j+0.5 for j in range(len(WEEKS))]); hx.set_xticklabels([fs(w) for w in WEEKS],fontsize=11)
hx.xaxis.tick_top(); hx.set_yticks([i+0.5 for i in range(len(E))]); hx.set_yticklabels(E,fontsize=11)
for s in hx.spines.values(): s.set_visible(False)
hx.tick_params(length=0)
hx.set_title('B. Events per work week (week start)',loc='left',fontsize=13,fontweight='bold',pad=28)
wt=[sum(wcnt[n][w] for n in E) for w in WEEKS]
for j,w in enumerate(WEEKS): hx.text(j+0.5,len(E)+0.45,'–' if w not in schedW else str(wt[j]),ha='center',va='center',fontsize=11,fontweight='bold')
hx.text(-0.1,len(E)+0.45,'Team total',ha='right',va='center',fontsize=11,fontweight='bold')
last=(dt.date.fromisoformat(WEEKS[-1])+dt.timedelta(6)).isoformat()
fig.text(0.66,yf(0.25),f"– = no {A.team_label} shifts scheduled that week (no data, not zero)."+(f"\n{fs(WEEKS[-1])} week runs through {fs(END)} only." if END<last else ''),fontsize=9.5,color='#555')
fig.savefig(A.out+'.png',dpi=100)
print(json.dumps(dict(png=A.out+'.png',csv=A.out+'.csv',events=len(rows),by_employee={n:tot[n] for n in E},by_week=dict(zip(WEEKS,wt)),
  by_type=Counter(r['type'] for r in rows),excluded_outside_range=len(excluded)),indent=1))
