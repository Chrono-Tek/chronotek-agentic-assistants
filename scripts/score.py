#!/usr/bin/env python3
"""score.py - Chronotek employee performance scorecard (read-only).
Inputs in --raw DIR: shiftboard_*.json (saved get_shift_board responses, one per work week)
and inf_*.json (saved get_infractions resolution_state=all, one per week).
  python3 score.py --raw DIR --end 2026-10-26 --out scorecard.json \
      --company "<Company>" --region "<Region>" --team "<Team>" [--team-id ID]
Window = rolling 28 days ending --end, split in halves for the trend. Tunables in CONFIG."""
import json, glob, statistics as st, datetime as dt, os, argparse
CONFIG=dict(
  days=28,
  noshow_weight=2.0,      # an unresolved no-show counts as this many missed shifts
  grace_min=5,            # punctuality grace
  long_card_min=60,       # clock-out this far past scheduled end = long card
  leg_min_sched=120,      # work assignments >= this many scheduled minutes count as a leg
  center=50, scale=20,    # score = center + scale * z, clipped 0..100
  floors=dict(reliability=0.05, punctuality=5.0, site=0.10, adherence=3.0, travel=0.15, clean=0.10),
  tiers=dict(strong=60, needs_focus=40),
  min_shifts=3,           # fewer worked shifts -> marked thin
  min_travel_team=8, min_travel_emp=2,  # closed travel cards needed to score travel efficiency
  weights=dict(reliability=3,punctuality=1,site=1,adherence=1,travel=1,clean=1),
)
# Stand-ins: *Any Employee / *Open Schedule (shared IDs) and legacy star-named look-alikes hold schedules only.
# They are never people: keep them out of per-person rows, and report their scheduled minutes as coverage needing a person.
STANDIN_IDS={'anyemployee','openschedules'}
def is_standin(eid=None,name=None):
  return str(eid or '').strip().lower() in STANDIN_IDS or str(name or '').strip().startswith('*')
DIMS=['reliability','punctuality','site','adherence','travel','clean']
HIGHER_BETTER=dict(reliability=True,punctuality=False,site=False,adherence=False,travel=False,clean=False)
GPS={'clockinnotatjob','leftjob','leftjobsite','clockoutnotatjob','notatjob'}
ap=argparse.ArgumentParser(); ap.add_argument('--raw',required=True); ap.add_argument('--end',default=dt.date.today().isoformat())
ap.add_argument('--out',default='scorecard.json'); ap.add_argument('--company',default=''); ap.add_argument('--region',default='')
ap.add_argument('--team',default=''); ap.add_argument('--team-id',default=None); A=ap.parse_args()
END=dt.date.fromisoformat(A.end); START=END-dt.timedelta(days=CONFIG['days']-1); SPLIT=START+dt.timedelta(days=CONFIG['days']//2)
WS,WE,SP=START.isoformat(),END.isoformat(),SPLIT.isoformat()
def P(f):
  s=open(f).read(); return json.loads(s[s.index('{'):s.rindex('}')+1])
def t(s): return dt.datetime.fromisoformat(s[:19]) if s else None
def data(d): return d.get('data',d)
def site_of(j):
  jb=j.get('job') or j
  return ((jb.get('jobsite') or {}).get('name') or jb.get('locationName') or jb.get('name') or 'Job')
rows=[]
for f in sorted(glob.glob(os.path.join(A.raw,'shiftboard_*.json'))):
  for tm in data(P(f)).get('teams',[]):
    if A.team_id and tm.get('teamId')!=A.team_id: continue
    for j in tm.get('jobs',[]):
      site=site_of(j)
      for s in j.get('shifts',[]):
        for a in s.get('assignments',[]):
          a=dict(a)
          for k in list(a):  # server 7.x returns *Display; older builds *RegionLocal
            if k.endswith('Display') and isinstance(a[k],str): a.setdefault(k[:-7]+'RegionLocal',a[k][:19])
          a['site']=site; rows.append(a)
seen=set(); R=[]; STANDIN=[]
for a in rows:
  if a['timecardId'] in seen: continue
  seen.add(a['timecardId'])
  if not (WS<=a['workDate']<=WE): continue
  if is_standin(a.get('employeeId'),(a.get('employeeFirstName','')+' '+a.get('employeeLastName','')).strip()): STANDIN.append(a); continue
  R.append(a)
if not R: raise SystemExit('no assignments in window %s..%s'%(WS,WE))
inf=[]; ids=set()
for f in sorted(glob.glob(os.path.join(A.raw,'inf_*.json'))):
  for x in data(P(f)).get('infractions',[]):
    if x['timecardAlertId'] in ids: continue
    ids.add(x['timecardAlertId'])
    _e=x.get('employee') or {}
    if is_standin(_e.get('employeeId') or _e.get('id') or x.get('employeeId'),((_e.get('firstName') or '')+' '+(_e.get('lastName') or '')).strip()): continue
    if WS<=x['workDate']<=WE: inf.append(x)
inf_by_tc={}
for x in inf: inf_by_tc.setdefault(x['timecardId'],[]).append(x)
emps={a['employeeId']:(a.get('employeeFirstName','')+' '+a.get('employeeLastName','')).strip() for a in R}
excluded=dict(still_on_clock=0, not_yet_closed=0)
def closed(a):
  if a['status']=='in_progress': excluded['still_on_clock']+=1; return False
  if a['status']=='scheduled': excluded['not_yet_closed']+=1; return False
  return a['status'] in ('completed','missed_schedule')
C=[a for a in R if closed(a)]
# Any Time / Any Day (duration-only): placeholder start/end, so no legs, punctuality or long-card checks against them.
# Any Day projections share one timecard and are already counted once (dedupe by timecardId above).
def dur_only(a): return bool(a.get('isDurationOnly') or a.get('wasDurationOnlySchedule'))
legs={}
for a in R:
  if a['kind']=='work' and not dur_only(a) and (a.get('scheduledPaidMinutes') or 0)>=CONFIG['leg_min_sched']:
    legs.setdefault((a['employeeId'],a['workDate']),[]).append(a)
for v in legs.values():
  v.sort(key=lambda a:a['scheduledStartRegionLocal'])
  for i,a in enumerate(v): a['_leg']=i+1; a['_legs']=len(v)
def week(d): x=dt.date.fromisoformat(d); return (x-dt.timedelta(days=x.weekday())).isoformat()
def travel_on():
  return sum(1 for a in C if a['kind']=='travel' and a['status']=='completed' and (a.get('travel') or {}).get('estimatedMinutes'))>=CONFIG['min_travel_team']
TRAVEL=travel_on()
def raw_rates(sub):
  W=[a for a in sub if a['kind']=='work']
  worked=[a for a in W if a['status']=='completed']; missed=[a for a in W if a['status']=='missed_schedule']
  unres=[a for a in missed if a.get('hasUnresolvedIssues')]
  sched=len(worked)+len(missed)
  out=dict(scheduled=sched,worked=len(worked),missed=len(missed),unresolved_noshows=len(unres))
  if sched:
    pen=len(missed)+(CONFIG['noshow_weight']-1)*len(unres)
    out['reliability']=max(0.0,1-pen/sched); out['attendance']=len(worked)/sched
  l1=[a for a in W if a.get('_leg')==1]; l2=[a for a in W if a.get('_leg')==2]
  out['leg1_sched']=len(l1); out['leg1_missed']=sum(a['status']=='missed_schedule' for a in l1)
  out['leg2_sched']=len(l2); out['leg2_missed']=sum(a['status']=='missed_schedule' for a in l2)
  wk=[a for a in worked if a.get('clockInRegionLocal') and a.get('scheduledStartRegionLocal') and not dur_only(a)]
  if wk:
    late=[]; ontime=0
    for a in wk:
      d=(t(a['clockInRegionLocal'])-t(a['scheduledStartRegionLocal'])).total_seconds()/60
      late.append(max(0,d)); ontime+= d<=CONFIG['grace_min']
    out['punctuality']=sum(late)/len(late); out['ontime_rate']=ontime/len(wk); out['max_late']=max(late)
  if worked:
    gps=sum(1 for a in worked for x in inf_by_tc.get(a['timecardId'],[]) if x.get('eventTypeKey') in GPS)
    out['gps_alerts']=gps; out['site']=gps/len(worked)
    sm=sum(a.get('scheduledPaidMinutes') or 0 for a in worked); early=over=0
    for a in worked:
      diff=(a.get('actualPaidMinutes') or 0)-(a.get('scheduledPaidMinutes') or 0)
      if diff<0: early-=diff
      else: over+=diff
    out['early_min']=early; out['over_min']=over; out['sched_hours']=sm/60
    out['adherence']=(early+over)/(sm/60) if sm else None
  cards=[a for a in sub if a['status']=='completed']
  if cards:
    bad=long=flagged=0
    for a in cards:
      f=bool(a.get('hasWarningIssues') or a.get('hasCriticalIssues') or inf_by_tc.get(a['timecardId']))
      lc=bool(not dur_only(a) and a.get('clockOutRegionLocal') and a.get('scheduledEndRegionLocal') and (a.get('scheduledPaidMinutes') or 0)>0 and
        (t(a['clockOutRegionLocal'])-t(a['scheduledEndRegionLocal'])).total_seconds()/60>CONFIG['long_card_min'])
      long+=lc; flagged+=f; bad+=(f or lc)
    out['cards']=len(cards); out['cards_flagged']=flagged; out['long_cards']=long; out['clean']=bad/len(cards)
  T=[a for a in sub if a['kind']=='travel' and a['status']=='completed' and (a.get('travel') or {}).get('estimatedMinutes')]
  out['travel_n']=len(T)
  if T:
    pl=sum(a['travel']['estimatedMinutes'] for a in T); ac=sum(a.get('actualPaidMinutes') or 0 for a in T)
    out['travel_planned']=pl; out['travel_actual']=ac
    if TRAVEL and len(T)>=CONFIG['min_travel_emp'] and pl: out['travel']=ac/pl   # actual / planned drive minutes
  return out
by={e:[a for a in C if a['employeeId']==e] for e in emps}
raw={e:raw_rates(v) for e,v in by.items()}
ref={}
for d in HIGHER_BETTER:
  vals=[r[d] for r in raw.values() if r.get(d) is not None]
  if not vals: continue
  med=st.median(vals); mad=1.4826*st.median([abs(v-med) for v in vals])
  ref[d]=dict(median=med, sd=max(mad,CONFIG['floors'][d]), mad=mad)
def score(d,v):
  if v is None or d not in ref: return None
  z=(v-ref[d]['median'])/ref[d]['sd']
  if not HIGHER_BETTER[d]: z=-z
  return max(0,min(100,CONFIG['center']+CONFIG['scale']*z))
def scores(r): return {d:score(d,r.get(d)) for d in DIMS}
def total(s,w=None):
  w=w or CONFIG['weights']; ks=[d for d in DIMS if s.get(d) is not None]
  den=sum(w[d] for d in ks); return sum(s[d]*w[d] for d in ks)/den if den else None
def tier(x): return None if x is None else 'Strong' if x>=CONFIG['tiers']['strong'] else ('Needs focus' if x<CONFIG['tiers']['needs_focus'] else 'Steady')
def r1(v): return None if v is None else round(v,1)
def rs(s): return {k:r1(v) for k,v in s.items()}
weeks=sorted({week(a['workDate']) for a in C}); full_weeks=[w for w in weeks if w<week(WE)] or weeks
out=[]
for e,name in emps.items():
  r=raw[e]; s=scores(r); T=total(s)
  Ah=raw_rates([a for a in by[e] if a['workDate']<SP]); Bh=raw_rates([a for a in by[e] if a['workDate']>=SP])
  tA=total(scores(Ah)) if Ah['scheduled'] else None; tB=total(scores(Bh)) if Bh['scheduled'] else None
  wk=[]; wks=[]
  for w in full_weeks:
    rw=raw_rates([a for a in by[e] if week(a['workDate'])==w])
    wk.append(r1(total(scores(rw))) if rw['scheduled'] else None); wks.append(rs(scores(rw)) if rw['scheduled'] else None)
  cal={}
  for a in R:
    if a['employeeId']!=e or a['kind']!='work' or (a.get('scheduledPaidMinutes') or 0)<CONFIG['leg_min_sched']: continue
    if a['status']=='completed': o='alert' if (a.get('hasWarningIssues') or inf_by_tc.get(a['timecardId'])) else 'clean'
    elif a['status']=='missed_schedule': o='noshow_unresolved' if a.get('hasUnresolvedIssues') else 'missed'
    elif a['status']=='in_progress': o='on_clock'
    else: o='upcoming'
    cal.setdefault(a['workDate'],{})[str(a.get('_leg',1))]=dict(o=o,site=a['site'])
  out.append(dict(id=e,name=name,raw={k:(round(v,4) if isinstance(v,float) else v) for k,v in r.items()},
    scores=rs(s),total=r1(T),tier=tier(T),first_half=r1(tA),second_half=r1(tB),
    trend=None if (tA is None or tB is None) else round(tB-tA,1),weekly=wk,weekly_scores=wks,
    half_scores=[rs(scores(Ah)),rs(scores(Bh))],calendar=cal,thin=r.get('worked',0)<CONFIG['min_shifts']))
out.sort(key=lambda x:-(x['total'] if x['total'] is not None else -1))
tot=[x['total'] for x in out if x['total'] is not None]; m=st.mean(tot) if tot else 0; sd=st.pstdev(tot) if len(tot)>1 else 0
for x in out:
  x['z']=round((x['total']-m)/sd,2) if (sd and x['total'] is not None) else 0
  x['outlier']='high' if x['z']>=1.0 else ('low' if x['z']<=-1.0 else None)
  x['dim_flags']=[[d,'high' if v>=70 else 'low'] for d,v in x['scores'].items() if v is not None and (v>=70 or v<=30)]
# data-driven gaps
first_day=min(a['workDate'] for a in R); gaps=[]
if first_day>WS: gaps.append(f"The window starts {WS} but the first scheduled shift is {first_day}, so this covers about {(END-dt.date.fromisoformat(first_day)).days//7+1} week(s) of history, not {CONFIG['days']//7}.")
tt=sum(r['travel_n'] for r in raw.values())
gaps.append(f"Travel efficiency scored from {tt} closed travel timecards (actual vs estimated drive minutes)." if TRAVEL else
  f"Travel efficiency not scored: only {tt} closed travel timecard(s) with a drive estimate (need {CONFIG['min_travel_team']}). Excluded from totals.")
if not any(x.get('eventTypeKey')=='missedclockout' for x in inf):
  gaps.append(f"No missed clock-out alerts in the window; Clean timecards uses alert flags plus cards more than {CONFIG['long_card_min']} min past scheduled end.")
ek={x.get('eventTypeKey') for x in inf}
if inf and ek<=GPS: gaps.append("Every alert in the window is a GPS warning, so Clean timecards and Site compliance overlap heavily.")
gaps.append(f"Excluded from scoring: {excluded['still_on_clock']} timecard(s) still on the clock and {excluded['not_yet_closed']} shift(s) not yet worked or closed.")
if STANDIN: excluded['stand_in_assignments']=len(STANDIN); gaps.append(f"Not scored: {len(STANDIN)} stand-in or legacy look-alike assignment(s) (*Any Employee, *Open Schedule or star-named placeholders); they are coverage, not people.")
for w in weeks:
  if not any(week(x['workDate'])==w for x in inf): gaps.append(f"No alerts recorded in the week of {w}; check that week's infractions file before reading the trend.")
gaps.append("Unresolved no-shows use Chronotek's unresolved flag (hasUnresolvedIssues) on Team Jobs.")
thin=[x['name'] for x in out if x['thin']]
if thin: gaps.append(f"Fewer than {CONFIG['min_shifts']} worked shifts (read with care): "+', '.join(thin)+'.')
l1s=sum(r['leg1_sched'] for r in raw.values()); l1m=sum(r['leg1_missed'] for r in raw.values())
l2s=sum(r['leg2_sched'] for r in raw.values()); l2m=sum(r['leg2_missed'] for r in raw.values())
json.dump(dict(config=CONFIG,meta=dict(company=A.company,region=A.region,team=A.team,window_start=WS,window_end=WE,split=SP),
  generated=dt.datetime.now().isoformat(timespec='minutes'),weeks=full_weeks,ref=ref,travel_scored=TRAVEL,
  employees=out,excluded=excluded,gaps=gaps,days=sorted({a['workDate'] for a in R}),
  team=dict(gps_alerts=sum(x.get('eventTypeKey') in GPS for x in inf),unresolved_alerts=sum(x.get('resolutionState')!='resolved' for x in inf),
    leg1_sched=l1s,leg1_missed=l1m,leg2_sched=l2s,leg2_missed=l2m)),open(A.out,'w'),indent=1)
for x in out:
  print(f"{x['name']:18} {x['total'] if x['total'] is not None else '-':>5} {x['tier'] or '-':11} trend={x['trend']} "+' '.join(f"{d[:4]}={x['scores'][d]}" for d in DIMS))
print('excluded',excluded,'travel_scored',TRAVEL,'->',A.out)
