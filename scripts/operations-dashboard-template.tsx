import { Button, ConfirmButton, Input, Select, Toggle, Await, definePage, useGrokTheme, useState, useEffect, useRef, type ReactNode, type CSSProperties } from "grok/canvas";

export const page = definePage({
  tools: {
    infRead: { tool: "{{CHRONOTEK_CONNECTOR}}/get_admin_infraction" },
    resolveInf: { tool: "{{CHRONOTEK_CONNECTOR}}/resolve_admin_infraction" },
    bcRead: { tool: "{{CHRONOTEK_CONNECTOR}}/get_break_compliance" },
    bcReview: { tool: "{{CHRONOTEK_CONNECTOR}}/record_break_compliance_review" },
    bcEmpReview: { tool: "{{CHRONOTEK_CONNECTOR}}/manage_break_compliance_employee_review" },
    schedRead: { tool: "{{CHRONOTEK_CONNECTOR}}/get_schedules" },
    schedPlan: { tool: "{{CHRONOTEK_CONNECTOR}}/plan_admin_schedule_reassignment" },
    schedReassign: { tool: "{{CHRONOTEK_CONNECTOR}}/reassign_admin_schedule_occurrence" },
    shiftBoard: { tool: "{{CHRONOTEK_CONNECTOR}}/get_shift_board" },
    shiftDetail: { tool: "{{CHRONOTEK_CONNECTOR}}/get_shift_detail" },
    clockOut: { tool: "{{CHRONOTEK_CONNECTOR}}/clock_out_employee" },
    msgRead: { tool: "{{CHRONOTEK_CONNECTOR}}/get_messaging" },
    empMgrs: { tool: "{{CHRONOTEK_CONNECTOR}}/get_employee_managers" },
    msgSend: { tool: "{{CHRONOTEK_CONNECTOR}}/send_message" },
    gpsRead: { tool: "{{CHRONOTEK_CONNECTOR}}/get_location_gps_thresholds" },
    gpsWrite: { tool: "{{CHRONOTEK_CONNECTOR}}/set_location_gps_threshold" },
    tripRead: { tool: "{{CHRONOTEK_CONNECTOR}}/get_trip_settings" },
    tripWrite: { tool: "{{CHRONOTEK_CONNECTOR}}/manage_trip_settings" },
  },
  routines: {
    brief: {
      routine: "{{REFRESH_ROUTINE_SLUG}}",
      instruction: "Refresh the Chronotek Operations Dashboard data.",
      output: {"asOf":"Awaiting first refresh","company":"{{COMPANY_NAME}}","region":"{{REGION_NAME}}","weekLabel":"This week","bottomSlot":"{{BOTTOM_SLOT}}","headline":{"onClock":0,"shiftsToday":0,"peopleToday":0,"unfilledToday":0,"notClockedIn":0,"flaggedToday":0,"alertsToReview":0,"missedShifts":0,"payrollBlockers":0,"otEarnedMin":0,"otUnresolvedPeople":0,"bcReview":0,"bcAction":0,"yesterday":{"label":"Yesterday","scheduled":0,"worked":0,"missed":0,"unfilled":0}},"attention":[],"alerts":[],"missedByDay":[],"onClock":[],"coverage":{"jobs":[],"unfilledToday":[],"unfilledByDay":[]},"overtime":{"employees":[]},"breakCompliance":{"periods":[],"actionEmployees":[]},"trends":{"weeks":[{"label":"Week 1","total":0,"unresolved":0},{"label":"Week 2","total":0,"unresolved":0},{"label":"Week 3","total":0,"unresolved":0},{"label":"Week 4 (so far)","total":0,"unresolved":0}],"types":[],"repeaters":[],"standInInfractions":0},"notes":["Awaiting first refresh. Run the dashboard refresh routine to load live Chronotek data."],"compliance":{"thisWeek":{"label":"This week","violations":0,"exceptions":0,"warnings":0,"reviewPending":0,"actionPending":0,"ledgers":0},"lastWeekSameDays":{"label":"Last week","violations":0,"exceptions":0,"warnings":0},"lastWeek":{"label":"Last week","violations":0,"exceptions":0,"warnings":0},"weeks":[{"label":"Week 1","violations":0,"exceptions":0,"warnings":0},{"label":"Week 2","violations":0,"exceptions":0,"warnings":0},{"label":"Week 3","violations":0,"exceptions":0,"warnings":0},{"label":"Week 4 (so far)","violations":0,"exceptions":0,"warnings":0}],"topEmployees":[],"topLabel":"4 weeks"},"details":{"asOf":"Awaiting first refresh","tz":"{{TZ_ABBR}} ({{TIMEZONE}})","people":[],"jobs":[],"schedules":[],"events":[],"attention":[{"key":"missedClockOut","total":0,"idx":[],"review":0,"action":0},{"key":"travel","total":0,"idx":[],"review":0,"action":0},{"key":"gps","total":0,"idx":[],"review":0,"action":0},{"key":"late","total":0,"idx":[],"review":0,"action":0},{"key":"noShow","total":0,"idx":[],"review":0,"action":0},{"key":"missedShifts","total":0,"idx":[],"review":0,"action":0},{"key":"notClockedIn","total":0,"idx":[],"review":0,"action":0},{"key":"unfilled","total":0,"idx":[],"review":0,"action":0},{"key":"bcReview","total":0,"idx":[],"review":0,"action":0}],"heat":[],"kpi":[{"key":"onClock","total":0,"idx":[]},{"key":"shiftsToday","total":0,"idx":[]},{"key":"notClockedIn","total":0,"idx":[]},{"key":"alerts","total":0,"idx":[]},{"key":"payrollBlockers","total":0,"idx":[]},{"key":"overtimeEarned","total":0,"idx":[]}]}}
    },
  },
});

type KGrp = Grp & { key?: string };
type Grp = { total: number; idx: number[]; review?: number; action?: number };
interface Ev { kind: string; type: string; cat?: string; emp?: number; job?: number; date?: string; when: string; whenUtc?: string; sev?: string; status?: string; reviewed?: number; open?: number; fix?: number; note?: string; min?: number; tc?: string; sched?: number; inf?: string; ledger?: string }
interface Details { asOf: string; tz: string; people: { name: string; id: string; team?: string }[]; jobs: { name: string; id?: string }[]; schedules: string[]; events: Ev[]; attention: Record<string, Grp> | KGrp[]; heat: Record<string, Grp[]> | { name: string; cells: Grp[] }[]; kpi: Record<string, Grp> | KGrp[] }
type PickItem = { title: string; count: number; g: Grp; extra?: string };
type PanelT = { title: string; sub: string; idx: number[]; total: number; row?: number; picker?: PickItem[] };
type Ctl = { open: (title: string, g: Grp | undefined, extra?: string) => void; hover: (title: string | null, g?: Grp, row?: number) => void; picker: (items: PickItem[]) => void; afterFix: (rowKey: string, attKey: string) => Promise<void>; updating: boolean; updatingKey: string; resolved: string[] };

interface Data {
  details?: Details;
  asOf: string; company: string; region: string; weekLabel: string;
  headline: { onClock: number; shiftsToday: number; peopleToday: number; unfilledToday: number; notClockedIn: number; flaggedToday: number; alertsToReview: number; missedShifts: number; payrollBlockers: number; otEarnedMin: number; otUnresolvedPeople: number; bcReview: number; bcAction: number; yesterday: { label: string; scheduled: number; worked: number; missed: number; unfilled: number } };
  attention: { what: string; count: number; tone: string; detail: string; key?: string }[];
  alerts: { type: string; severity: string; employee: string; job: string; date: string; needsCorrection: boolean }[];
  missedByDay: { day: string; count: number }[];
  onClock: { employee: string; job: string; clockedIn: string; onClockMin: number; kind: string; flag: string; team?: string; scheduledStart?: string; scheduledEnd?: string; shiftMin?: number; endsAbout?: string; leftMin?: number; totalMin?: number; endBasis?: string }[];
  compliance?: { thisWeek: { label: string; violations: number; exceptions: number; warnings: number; reviewPending: number; actionPending: number; ledgers: number }; lastWeekSameDays: { label: string; violations: number; exceptions: number; warnings: number }; lastWeek: { label: string; violations: number; exceptions: number; warnings: number }; weeks: { label: string; violations: number; exceptions: number; warnings: number }[]; topEmployees: { name: string; violations: number; exceptions: number }[]; topLabel: string };
  coverage: { jobs: { job: string; people: number; schedMin: number; actualMin: number; onClock: number; done: number; awaiting: number; pastEnd: number; upcoming: number; anyTime: number }[]; unfilledToday: { job: string; window: string; standIn: string; hours: number }[]; unfilledByDay: { day: string; count: number }[] };
  overtime: { employees: { name: string; workedMin: number; remainingMin: number; projectedMin: number; otMin: number; unresolved: boolean }[] };
  breakCompliance: { periods: { label: string; ledgers: number; review: number; action: number; hold: number; finalized: number; violations: number; exceptions: number; warnings: number }[]; actionEmployees: { name: string; count: number }[] };
  trends: { weeks: { label: string; total: number; unresolved: number }[]; types: { type: string; counts: number[] }[]; repeaters: { name: string; total: number; missed: number; alerts: number; weeks: number[] }[]; standInInfractions: number };
  notes: string[];
  bottomSlot?: string;
}


let KBD = false;

interface Pal { bg: string; tile: string; fill: string; line: string; strong: string; text: string; mute: string; blue: string; cyan: string; yellow: string; gray: string; rest: string; amber: string; red: string; ok: string; avBg: string; avText: string }
let C: Pal = { bg: "#0a0e13", tile: "#161d27", fill: "#1c2430", line: "#2a3441", strong: "#3a4654", text: "#e8eef5", mute: "#b3bfcd", blue: "#4f9dff", cyan: "#3cc8d9", yellow: "#f0c24b", gray: "#7d8a9c", rest: "#3b4a63", amber: "#e3a72f", red: "#f4564d", ok: "#3fb950", avBg: "#1d3557", avText: "#8ec5ff" };

const hh = (m: number): string => (Math.round(m / 6) / 10).toFixed(1);
const dur = (m: number): string => (m >= 60 ? Math.floor(m / 60) + "h " + (m % 60) + "m" : m + "m");
const short = (s: string, n: number): string => (s.length > n ? s.slice(0, n - 1) + "…" : s);
const toneColor = (t: string): string => (t === "danger" ? C.red : t === "warning" ? C.amber : C.text);
const wkMD = (label: string): string => { const m = /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d+)/.exec(label.replace(" (so far)", "")); if (!m) return label; const names = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]; return (names.indexOf(m[1]) + 1) + "/" + m[2]; };
const sumArr = (...xs: number[][]): number[] => [0, 1, 2, 3].map((i) => xs.reduce((s, x) => s + (x[i] || 0), 0));

function Dot({ c, n, tip }: { c: string; n: number; tip: string }) {
  return (
    <span title={tip} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, color: C.mute, whiteSpace: "nowrap" }}>
      <span style={{ width: 9, height: 9, borderRadius: 999, background: c, display: "inline-block" }} />
      {n}
    </span>
  );
}

function Swatch({ c, label }: { c: string; label: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10, color: C.mute, whiteSpace: "nowrap" }}>
      <span style={{ width: 8, height: 8, borderRadius: 2, background: c, display: "inline-block" }} />
      {label}
    </span>
  );
}

// Mobile layout flag (w < 820). Set by App during render before any child renders; always false on desktop.
let MOBILE = false;

function Tile({ title, span, right, icon, onClick, children, kpi }: { title: string; span: number; right?: ReactNode; icon?: ReactNode; onClick?: () => void; children: ReactNode; kpi?: boolean }) {
  const [hv, setHv] = useState(false);
  const [fk, setFk] = useState(false);
  return (
    <div
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={onClick ? (ev: { key: string }) => { if (ev.key === "Enter" || ev.key === " ") onClick(); } : undefined}
      onMouseEnter={onClick ? () => setHv(true) : undefined}
      onMouseLeave={onClick ? () => setHv(false) : undefined}
      onFocus={onClick ? () => setFk(KBD) : undefined}
      onBlur={onClick ? () => setFk(false) : undefined}
      style={{ outline: "none", boxShadow: fk ? "0 0 0 2px " + C.blue : undefined, gridColumn: MOBILE ? (kpi ? "span 1" : "1 / -1") : "span " + span, background: hv && onClick ? C.fill : C.tile, border: "1px solid " + (hv && onClick ? C.mute : C.strong), borderRadius: 14, padding: "10px 12px", display: "flex", flexDirection: "column", minHeight: 0, minWidth: 0, overflow: "hidden", cursor: onClick ? "pointer" : undefined }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", minHeight: 18, marginBottom: 4, gap: 8 }}>
        <div style={{ fontSize: 11, letterSpacing: 1, textTransform: "uppercase", color: C.mute, fontWeight: 600, whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: 6 }}>{icon}{title}</div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end" }}>{right}</div>
      </div>
      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>{children}</div>
    </div>
  );
}

function Spark({ v, color }: { v: number[]; color: string }) {
  const w = 200, h = 24, p = 4;
  const max = Math.max(1, ...v), min = Math.min(0, ...v);
  const pts = v.map((x, i) => [p + (i * (w - 2 * p)) / Math.max(1, v.length - 1), h - p - ((x - min) / (max - min || 1)) * (h - 2 * p)]);
  const line = pts.map((q) => q[0] + "," + q[1]).join(" ");
  const last = pts[pts.length - 1];
  return (
    <svg viewBox={"0 0 " + w + " " + h} width="100%" height={h} style={{ display: "block" }}>
      <polygon points={p + "," + (h - p) + " " + line + " " + (w - p) + "," + (h - p)} fill={color} opacity={0.14} />
      <polyline points={line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r={3.5} fill={C.tile} stroke={color} strokeWidth={2} />
    </svg>
  );
}

function Seg({ parts }: { parts: { v: number; c: string }[] }) {
  const tot = parts.reduce((s, x) => s + x.v, 0);
  return (
    <div style={{ display: "flex", height: 8, gap: 2, borderRadius: 4, overflow: "hidden", background: C.fill }}>
      {tot > 0 && parts.filter((x) => x.v > 0).map((x, i) => <div key={i} style={{ flex: x.v, background: x.c }} />)}
    </div>
  );
}

function Gauge({ pct, label, sub }: { pct: number; label: string; sub: string }) {
  const p = Math.max(0, Math.min(100, pct));
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
      <svg viewBox="0 0 120 70" width="100%" style={{ maxWidth: 170, display: "block" }}>
        <path d="M12 62 A48 48 0 0 1 108 62" fill="none" stroke={C.fill} strokeWidth={11} strokeLinecap="round" pathLength={100} />
        {p > 0 && <path d="M12 62 A48 48 0 0 1 108 62" fill="none" stroke={C.blue} strokeWidth={11} strokeLinecap="round" pathLength={100} strokeDasharray={p + " 100"} />}
        <text x="60" y="56" textAnchor="middle" fontSize="24" fontWeight="700" fill={C.text}>{Math.round(p) + "%"}</text>
      </svg>
      <div style={{ fontSize: 11, letterSpacing: 1, textTransform: "uppercase", color: C.mute, fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: 12, color: C.text }}>{sub}</div>
    </div>
  );
}

function MiniCols({ v }: { v: number[] }) {
  const max = Math.max(1, ...v);
  return (
    <svg viewBox="0 0 96 24" width={96} height={24} style={{ display: "block" }}>
      {v.map((x, i) => {
        const bh = Math.max(x > 0 ? 3 : 1, (x / max) * 22);
        return <rect key={i} x={i * 24 + 3} y={24 - bh} width={18} height={bh} rx={3} fill={C.blue} opacity={i === v.length - 1 ? 0.5 : 1} />;
      })}
    </svg>
  );
}

function Kpi({ label, value, valueColor, delta, onClick, children }: { label: string; value: string; valueColor?: string; delta?: string; onClick?: () => void; children: ReactNode }) {
  return (
    <Tile title={label} span={2} onClick={onClick} kpi>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 6, flexWrap: MOBILE ? "wrap" : undefined }}>
        <div style={{ fontSize: 32, fontWeight: 700, lineHeight: 1.05, color: valueColor || C.text }}>{value}</div>
        {delta && <div style={{ fontSize: 12, color: C.mute, whiteSpace: MOBILE ? "normal" : undefined }}>{delta}</div>}
      </div>
      <div style={{ marginTop: "auto", paddingTop: 4 }}>{children}</div>
    </Tile>
  );
}

const FALLBACK: Details = JSON.parse("{\"asOf\":\"Awaiting first refresh\",\"tz\":\"{{TZ_ABBR}} ({{TIMEZONE}})\",\"people\":[],\"jobs\":[],\"schedules\":[],\"events\":[],\"attention\":[{\"key\":\"missedClockOut\",\"total\":0,\"idx\":[],\"review\":0,\"action\":0},{\"key\":\"travel\",\"total\":0,\"idx\":[],\"review\":0,\"action\":0},{\"key\":\"gps\",\"total\":0,\"idx\":[],\"review\":0,\"action\":0},{\"key\":\"late\",\"total\":0,\"idx\":[],\"review\":0,\"action\":0},{\"key\":\"noShow\",\"total\":0,\"idx\":[],\"review\":0,\"action\":0},{\"key\":\"missedShifts\",\"total\":0,\"idx\":[],\"review\":0,\"action\":0},{\"key\":\"notClockedIn\",\"total\":0,\"idx\":[],\"review\":0,\"action\":0},{\"key\":\"unfilled\",\"total\":0,\"idx\":[],\"review\":0,\"action\":0},{\"key\":\"bcReview\",\"total\":0,\"idx\":[],\"review\":0,\"action\":0}],\"heat\":[],\"kpi\":[{\"key\":\"onClock\",\"total\":0,\"idx\":[]},{\"key\":\"shiftsToday\",\"total\":0,\"idx\":[]},{\"key\":\"notClockedIn\",\"total\":0,\"idx\":[]},{\"key\":\"alerts\",\"total\":0,\"idx\":[]},{\"key\":\"payrollBlockers\",\"total\":0,\"idx\":[]},{\"key\":\"overtimeEarned\",\"total\":0,\"idx\":[]}]}") as Details;

function pickG(s: Record<string, Grp> | KGrp[], k: string): Grp | undefined {
  if (Array.isArray(s)) return (s as KGrp[]).find((x) => x.key === k);
  return (s as Record<string, Grp>)[k];
}

function heatOf(D: Details, name: string, k: number): Grp | undefined {
  const h = D.heat;
  if (Array.isArray(h)) { const r = (h as { name: string; cells: Grp[] }[]).find((x) => x.name === name); return r ? r.cells[k] : undefined; }
  const m = (h as Record<string, Grp[]>)[name];
  return m ? m[k] : undefined;
}

function revExtra(g: Grp | undefined): string | undefined {
  return g && (g.review || 0) + (g.action || 0) > 0 ? (g.review || 0) + " to review · " + (g.action || 0) + " need action" : undefined;
}

function hasN(n: number | null | undefined): boolean {
  return n !== undefined && n !== null && n >= 0;
}

function usingFallback(d: Data): boolean {
  return !(d.details && d.details.events.length > 0);
}

function detailsOf(d: Data): Details {
  return d.details && d.details.events.length > 0 ? d.details : FALLBACK;
}

function attTitle(what: string): string {
  return what.replace(/ \(.*\)/, "").replace(", last two weeks", "");
}

function subOf(g: Grp, extra?: string): string {
  const base = g.idx.length < g.total ? "Latest " + g.idx.length + " of " + g.total : g.total + (g.total === 1 ? " item" : " items");
  return base + (extra ? " · " + extra : "") + " · times {{TZ_ABBR}}";
}

function ARow({ clickable, onClick, onEnter, onLeave, children }: { clickable: boolean; onClick: () => void; onEnter: () => void; onLeave: () => void; children: ReactNode }) {
  const [hv, setHv] = useState(false);
  return (
    <div
      role={clickable ? "button" : undefined}
      onClick={clickable ? onClick : undefined}
      onMouseEnter={() => { setHv(true); onEnter(); }}
      onMouseLeave={() => { setHv(false); onLeave(); }}
      style={{ display: "flex", justifyContent: "space-between", alignItems: "center", minHeight: 36, borderBottom: "1px solid " + C.line, gap: 6, padding: "0 4px", borderRadius: 8, cursor: clickable ? "pointer" : undefined, background: hv && clickable ? C.fill : "transparent" }}
    >
      {children}
    </div>
  );
}

function HCell({ v, bg, faded, g, onOpen }: { v: number; bg: string; faded: boolean; g?: Grp; onOpen: (g: Grp) => void }) {
  const [hv, setHv] = useState(false);
  const can = g !== undefined && g.total > 0;
  return (
    <div
      role={can ? "button" : undefined}
      onClick={can && g ? () => onOpen(g) : undefined}
      onMouseEnter={() => setHv(true)}
      onMouseLeave={() => setHv(false)}
      style={{ height: "80%", minHeight: 26, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", background: bg, color: C.text, fontWeight: 600, opacity: faded ? 0.75 : 1, cursor: can ? "pointer" : undefined, boxShadow: hv && can ? "inset 0 0 0 2px " + C.text : "none" }}
    >
      {v}
    </div>
  );
}

type J = { [k: string]: unknown };
function obj(v: unknown): J { return v !== null && typeof v === "object" && !Array.isArray(v) ? (v as J) : {}; }
function str(v: unknown): string { return typeof v === "string" ? v : ""; }
function arr(v: unknown): unknown[] { return Array.isArray(v) ? v : []; }
function dataOf(raw: unknown): J {
  const o = obj(raw);
  if ("data" in o) return obj(o.data);
  const sc = obj(o.structuredContent);
  if ("data" in sc) return obj(sc.data);
  return o;
}
const DOWS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dayLabel(date: string): string {
  const x = new Date(date.slice(0, 10) + "T12:00:00Z");
  return isNaN(x.getTime()) ? date : DOWS[x.getUTCDay()] + " " + MONS[x.getUTCMonth()] + " " + x.getUTCDate();
}
function timeLabel(local: string): string {
  const m = /T(\d\d):(\d\d)/.exec(local);
  if (!m) return "";
  const h = Number(m[1]);
  return (h % 12 || 12) + ":" + m[2] + " " + (h >= 12 ? "PM" : "AM");
}
function localLabel(local: string): string { return local ? dayLabel(local) + " · " + timeLabel(local) : ""; }
function parseTime(s: string): string | null {
  const m = /^\s*(\d{1,2})(?::(\d{2}))?\s*([aApP][mM])?\s*$/.exec(s);
  if (!m) return null;
  let h = Number(m[1]);
  const mi = m[2] ? Number(m[2]) : 0;
  const ap = m[3] ? m[3].toLowerCase() : "";
  if (mi > 59) return null;
  if (ap) { if (h < 1 || h > 12) return null; if (ap === "pm" && h < 12) h += 12; if (ap === "am" && h === 12) h = 0; } else if (h > 23) return null;
  return (h < 10 ? "0" : "") + h + ":" + (mi < 10 ? "0" : "") + mi;
}

type ActionMode = "mco" | "travel" | "review" | "clear" | "bc" | "reassign" | "clockout" | "msg" | "gpstune" | "triptune";
type FixRef = { mode: ActionMode; cat: string; tc: string; alert: string; ledger: string; date: string; whenUtc: string; rowKey: string; attKey: string };
type RowV = { name: string; job: string; team: string; when: string; what: string; status: string; sev: string; reviewed: boolean; open: boolean; note: string; fix: FixRef | null };

function actionForCat(cat: string): { mode: ActionMode; attKey: string } | null {
  if (cat === "missedclockout") return { mode: "mco", attKey: "missedClockOut" };
  if (cat === "travel") return { mode: "travel", attKey: "travel" };
  if (cat === "leftjob" || cat === "clockoutnotatjob" || cat === "clockinnotatjob") return { mode: "review", attKey: "gps" };
  if (cat === "lateforschedule") return { mode: "review", attKey: "late" };
  if (cat === "noshow") return { mode: "clear", attKey: "noShow" };
  if (cat === "missedschedule") return { mode: "clear", attKey: "missedShifts" };
  return null;
}

function toRow(e: Ev, D: Details): RowV {
  const p = hasN(e.emp) && e.emp !== undefined ? D.people[e.emp] : undefined;
  const job = hasN(e.job) && e.job !== undefined && D.jobs[e.job] ? D.jobs[e.job].name : "";
  const name = p ? p.name : "Unassigned";
  const cat = e.cat || "";
  const tc = e.tc || "";
  const alert = e.inf || "";
  const ledger = e.ledger || "";
  const date = e.date || "";
  const whenUtc = e.whenUtc || "";
  let fix: FixRef | null = null;
  if (e.kind === "compliance" && date && name !== "Unassigned") {
    const rowKey = ledger ? "bc:" + ledger : "bc:" + name + "|" + date;
    fix = { mode: "bc", cat: "break_compliance", tc: "", alert: "", ledger, date, whenUtc: "", rowKey, attKey: "bcReview" };
  } else if (e.kind === "schedule" && date && e.status === "On the clock" && name !== "Unassigned") {
    const rowKey = tc ? "co:" + tc : "co:" + name + "|" + job + "|" + date;
    fix = { mode: "clockout", cat: "on_clock", tc, alert: "", ledger: "", date, whenUtc, rowKey, attKey: "onClock" };
  } else if (e.kind === "schedule" && date && e.status !== "Done" && e.status !== "Completed") {
    const isUnf = e.status === "Unfilled" || name === "Unfilled shift" || name === "Unassigned" || name.startsWith("*");
    const rowKey = tc ? "sh:" + tc : "sh:" + name + "|" + job + "|" + date + "|" + (whenUtc || e.when);
    fix = { mode: "reassign", cat: "schedule", tc, alert: "", ledger: "", date, whenUtc, rowKey, attKey: isUnf ? "unfilled" : "notClockedIn" };
  } else {
    const act = e.status === "unresolved" && date && name !== "Unassigned" ? actionForCat(cat) : null;
    if (act) {
      const rowKey = tc ? tc + ":" + cat : name + "|" + date + "|" + cat;
      fix = { mode: act.mode, cat, tc, alert, ledger: "", date, whenUtc, rowKey, attKey: act.attKey };
    }
  }
  return { name, job, team: p && p.team ? p.team : "", when: e.when, what: e.type, status: e.status || "", sev: e.sev || "", reviewed: !!e.reviewed, open: !!e.open, note: e.note || "", fix };
}

function actionBtnLabel(mode: ActionMode): string {
  if (mode === "review") return "Review";
  if (mode === "clear") return "Clear";
  if (mode === "bc") return "Manage";
  if (mode === "reassign") return "Reassign";
  if (mode === "clockout") return "Clock out";
  return "Resolve";
}

function RowCard({ r, onResolve, onSub }: { r: RowV; onResolve: (r: RowV) => void; onSub: (r: RowV, mode: "msg" | "gpstune" | "triptune") => void }) {
  const dot = r.sev === "critical" ? C.red : r.sev === "warning" ? C.amber : C.blue;
  const isInf = r.fix !== null && r.fix.mode !== "bc" && r.fix.mode !== "reassign" && r.fix.mode !== "clockout";
  const isReassign = r.fix !== null && r.fix.mode === "reassign";
  const chips: { t: string; c: string }[] = [];
  if (r.status) chips.push({ t: r.status.charAt(0).toUpperCase() + r.status.slice(1), c: r.status === "unresolved" ? C.amber : C.mute });
  if (r.reviewed) chips.push({ t: "Reviewed", c: C.ok });
  const doneSched = r.fix === null && /^(done|completed)$/i.test(r.status);
  if (r.open && (!r.fix || isInf) && !doneSched) chips.push({ t: "Open timecard", c: C.cyan });
  const when = /[AP]M$/.test(r.when) ? r.when + " {{TZ_ABBR}}" : r.when;
  const blockedOpen = isInf && r.open;
  const blockedOnClock = isReassign && r.status === "On the clock";
  const canMsg = !isStandInName(r.name);
  const canGpsTune = r.fix !== null && r.fix.attKey === "gps";
  const canTripTune = r.fix !== null && r.fix.mode === "travel";
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "8px 4px", minHeight: 52, borderBottom: "1px solid " + C.line }}>
      <span style={{ width: 8, height: 8, borderRadius: 999, background: dot, marginTop: 6, flex: "none" }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
          <span style={{ fontSize: 14, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.name}</span>
          <span style={{ fontSize: 12, color: C.mute, whiteSpace: "nowrap" }}>{when}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center", marginTop: 1 }}>
          <span style={{ fontSize: 12, color: C.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{(r.what === "GPS / location" ? "GPS / Location" : r.what) + (r.note ? " · " + r.note : "")}</span>
          <span style={{ display: "flex", gap: 6, flex: "none" }}>
            {chips.map((c, i) => <span key={i} style={{ fontSize: 10, color: c.c, border: "1px solid " + c.c, borderRadius: 999, padding: "1px 7px", whiteSpace: "nowrap" }}>{c.t}</span>)}
          </span>
        </div>
        <div style={{ fontSize: 12, color: C.mute, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", marginTop: 1 }}>{[r.job, r.team].filter((x) => x.length > 0).join(" · ")}</div>
        {(r.fix || canMsg) && (
          <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 6, minHeight: 36 }}>
            {r.fix && (blockedOpen || blockedOnClock ? <Button label={actionBtnLabel(r.fix.mode)} onClick={() => undefined} disabled /> : <Button label={actionBtnLabel(r.fix.mode)} onClick={() => onResolve(r)} />)}
            {canMsg && <Button label="Message" variant="quiet" onClick={() => onSub(r, "msg")} />}
            {canGpsTune && <Button label="GPS threshold" variant="quiet" onClick={() => onSub(r, "gpstune")} />}
            {canTripTune && <Button label="Route limit" variant="quiet" onClick={() => onSub(r, "triptune")} />}
            {blockedOpen && <span style={{ fontSize: 11, color: C.mute }}>Timecard still open. Resolve after clock-out.</span>}
            {blockedOnClock && <span style={{ fontSize: 11, color: C.mute }}>Currently on the clock. Reassign after clock-out.</span>}
          </div>
        )}
      </div>
    </div>
  );
}

type TravelInfo = { totalMin: number; paidMin: number; mileage: number; maxMin: number | null; maxMiles: number | null; limitAvail: boolean; durationOnly: boolean; fromJob: string; toJob: string };
type DetailInfo = { tc: string; open: boolean; eligible: boolean; reason: string; alert: string; infName: string; disp: string; needs: boolean; clockIn: string; clockOut: string; schedStart: string; schedEnd: string; tz: string; locked: boolean; sup: string; job: string; travel: TravelInfo | null };

function num(v: unknown): number | null { return typeof v === "number" && !isNaN(v) ? v : null; }
function round1(n: number): number { return Math.round(n * 10) / 10; }
function round2(n: number): number { return Math.round(n * 100) / 100; }

function parseDetail(raw: unknown, mode: ActionMode, cat: string): DetailInfo {
  const dt = dataOf(raw);
  const actName = mode === "mco" ? "resolve-missed-clock-out" : mode === "travel" ? "resolve-travel" : mode === "clear" ? "clear-no-show" : "review";
  const act = arr(dt.actions).map(obj).find((a) => str(a.action) === actName);
  const infs = arr(dt.infractions).map(obj);
  const inf = infs.find((x) => str(x.category) === cat && str(x.sourceDisposition) === "unresolved") || infs.find((x) => str(x.category) === cat) || infs[0];
  const sr = inf ? obj(inf.supervisorReview) : {};
  const rv = obj(sr.reviewer);
  const exc = inf ? inf.currentExcused : null;
  const sup = sr.recorded === true ? "Supervisor review: " + (str(rv.name) || "a supervisor") + (str(sr.reviewedAtDisplay) ? ", " + localLabel(str(sr.reviewedAtDisplay)) : "") + (exc === true ? ", Excused" : exc === false ? ", Not excused" : "") + (str(sr.comment) ? ", \u201c" + str(sr.comment) + "\u201d" : "") : "";
  const trRaw = dt.travel ? obj(dt.travel) : null;
  const travel: TravelInfo | null = trRaw && num(trRaw.totalMinutes) !== null ? {
    totalMin: num(trRaw.totalMinutes) || 0,
    paidMin: num(trRaw.paidMinutes) || 0,
    mileage: num(trRaw.mileage) || 0,
    maxMin: num(trRaw.maximumPaidMinutes),
    maxMiles: num(trRaw.maximumMileage),
    limitAvail: trRaw.configuredLimitAvailable === true,
    durationOnly: trRaw.durationOnly === true,
    fromJob: str(obj(trRaw.settingsFromJob).name) || str(trRaw.settingsFromLocationName),
    toJob: str(obj(trRaw.settingsToJob).name) || str(trRaw.settingsToLocationName),
  } : null;
  return {
    tc: str(dt.timecardId),
    open: dt.open === true,
    eligible: act ? act.eligible === true : false,
    reason: act ? str(act.unavailableReason) : "Chronotek did not offer this action.",
    alert: inf ? str(inf.alertId) : "",
    infName: inf ? str(inf.name) : "",
    disp: inf ? str(inf.sourceDisposition) : "",
    needs: inf ? inf.needsCorrection === true : false,
    clockIn: str(dt.clockInDisplay),
    clockOut: str(dt.clockOutDisplay),
    schedStart: str(dt.scheduledStartDisplay),
    schedEnd: str(dt.scheduledEndDisplay),
    tz: str(dt.timezoneName),
    locked: dt.payPeriodClosed === true || dt.payPeriodLocked === true,
    sup,
    job: str(obj(dt.job).name),
    travel,
  };
}

type Draft = { input: string; local: string; tz: string; adjusted: boolean };
function errCode(e: unknown): string { return str(obj(e).code); }
function errText(code: string): string {
  if (code === "declined") return "You declined, so nothing was written.";
  if (code === "failed") return "Chronotek didn't take it. Re-reading the timecard.";
  if (code === "unconfirmed") return "No answer came back, so the outcome is unknown. Re-reading before anything else.";
  if (code === "not_allowed") return "Only the page owner can run this.";
  if (code === "rate_limited") return "Too many requests. Try again in a moment.";
  if (code === "not_connected") return "Chronotek isn't connected for this page.";
  if (code === "host_outdated") return "Update the app to use this.";
  return "Something went wrong. Nothing was assumed saved.";
}

function prettyReviewWhat(what: string): string {
  if (what.toLowerCase() === "gps / location") return "GPS / Location";
  const s = what.replace(/\bgps\b/gi, "GPS");
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "Alert";
}

function stepTitle(mode: ActionMode, r: RowV): string {
  if (mode === "mco") return "Fix " + r.name + "\u2019s missed clock-out";
  if (mode === "travel") return "Resolve " + r.name + "\u2019s travel approval";
  if (mode === "clear") return "Clear " + r.name + "\u2019s " + (r.fix && r.fix.cat === "noshow" ? "no-show" : "missed shift");
  if (mode === "bc") return "Break Compliance · " + r.name;
  if (mode === "reassign") return "Reassign " + (r.name === "Unfilled shift" || r.name === "Unassigned" ? "unfilled shift" : r.name + "\u2019s shift");
  return "Review " + r.name + "\u2019s " + prettyReviewWhat(r.what);
}

function ResolveStep({ r, ctl, onBack }: { r: RowV; ctl: Ctl; onBack: () => void }) {
  const fix = r.fix as FixRef;
  const mode = fix.mode;
  const reader = page.tools.infRead.useMutation();
  const writer = page.tools.resolveInf.useMutation();
  const [tcId, setTcId] = useState(fix.tc);
  const [info, setInfo] = useState<DetailInfo | null>(null);
  const [msg, setMsg] = useState("");
  const [date, setDate] = useState(fix.date);
  const [time, setTime] = useState("");
  const [dec, setDec] = useState<string>("not");
  const [comment, setComment] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [trMode, setTrMode] = useState<string>("actual");
  const [trMin, setTrMin] = useState("");
  const [trMiles, setTrMiles] = useState("");
  const [trMeal, setTrMeal] = useState(false);
  const [saved, setSaved] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [origSup, setOrigSup] = useState<string | null>(null);

  const lookupTc = async (): Promise<string | null> => {
    if (tcId) return tcId;
    const res = await reader.mutateAsync({ view: "list", request: { start_date: fix.date, end_date: fix.date, category: fix.cat, status: "unresolved", page: 1, page_size: 100 } });
    const list = arr(dataOf(res).infractions).map(obj).filter((x) => str(obj(x.employee).name) === r.name);
    const byJob = list.length > 1 && r.job ? list.filter((x) => str(obj(x.job).name) === r.job) : list;
    const matched = byJob.length > 0 ? byJob : list;
    if (matched.length === 0) { setMsg("No matching unresolved record found in Chronotek (it may already be resolved)."); return null; }
    if (matched.length > 1) { setMsg("Multiple matching records found for this person on this date. Resolve this one directly in Chronotek."); return null; }
    const found = str(matched[0].timecardId);
    if (!found) { setMsg("Chronotek didn't return a usable record. Resolve this one in Chronotek."); return null; }
    setTcId(found);
    return found;
  };

  const load = async (knownTc?: string): Promise<DetailInfo | null> => {
    try {
      const targetTc = knownTc || (await lookupTc());
      if (!targetTc) return null;
      const res = await reader.mutateAsync({ view: "detail", request: { timecard_id: targetTc, work_date: fix.date } });
      const i = parseDetail(res, mode, fix.cat);
      setInfo(i);
      if (origSup === null) setOrigSup(i.sup);
      if (mode === "travel" && i.travel && !trMin) {
        setTrMin(String(i.travel.paidMin));
        setTrMiles(String(round2(i.travel.mileage)));
      }
      return i;
    } catch (e) {
      setMsg(errText(errCode(e)));
      return null;
    }
  };

  useEffect(() => { load(); }, []);

  // MCO helpers
  const hhmm = parseTime(time);
  const col = hhmm ? date.trim() + "T" + hhmm : "";
  const needComment = mode === "mco" ? dec !== "none" : false;
  const checkMco = (): Promise<void> => {
    setDraft(null);
    if (!col || !/^\d{4}-\d{2}-\d{2}$/.test(date.trim())) { setMsg("Enter a date like " + fix.date + " and a time like 2:00 PM."); return Promise.resolve(); }
    if (!tcId) { setMsg("Still loading the timecard."); return Promise.resolve(); }
    setMsg("");
    return reader.mutateAsync({ view: "correction_options", request: { timecard_id: tcId, work_date: fix.date, clock_out_local: col } })
      .then((res: unknown) => {
        const dr = obj(dataOf(res).clockOutDraft);
        const local = str(dr.interpretedLocal);
        if (!local) { setMsg("Chronotek did not return a draft for that time."); return; }
        setDraft({ input: col, local, tz: str(dr.timezoneName), adjusted: dr.automaticallyAdjusted === true });
        if (!comment) setComment("Clock-out corrected to " + timeLabel(local) + " on " + dayLabel(local) + ".");
      })
      .catch((e: unknown) => { setMsg(errText(errCode(e))); });
  };
  const afterIn = draft !== null && info !== null ? draft.local.slice(0, 16) > info.clockIn.slice(0, 16) : false;

  // Travel helpers
  const tr = info ? info.travel : null;
  const customMinVal = Number(trMin);
  const customMilesVal = Number(trMiles);
  const trCustomOk = !isNaN(customMinVal) && customMinVal >= 0 && !isNaN(customMilesVal) && customMilesVal >= 0 && trMin.trim().length > 0 && trMiles.trim().length > 0;
  const trPaidPreview = tr ? (trMode === "limit" && tr.maxMin !== null ? tr.maxMin : trMode === "custom" ? Math.round(customMinVal) : tr.paidMin) : 0;
  const trMilesPreview = tr ? (trMode === "limit" && tr.maxMiles !== null ? tr.maxMiles : trMode === "custom" ? customMilesVal : tr.mileage) : 0;
  const trHasRemainder = tr !== null && trPaidPreview < tr.totalMin;

  const canEdit = info !== null && !info.open && info.eligible && info.disp === "unresolved" && !saved;
  const ready = canEdit && (
    mode === "mco" ? (draft !== null && draft.input === col && afterIn && (!needComment || comment.trim().length > 0)) :
    mode === "travel" ? (tr !== null && (trMode === "actual" || (trMode === "limit" && tr.limitAvail) || (trMode === "custom" && trCustomOk))) :
    mode === "review" ? (info !== null && info.alert.length > 0) :
    mode === "clear" ? true : false
  );

  const save = async (): Promise<unknown> => {
    setMsg("");
    try {
      const fresh = await load(tcId || undefined);
      if (!fresh || fresh.open || !fresh.eligible || fresh.disp !== "unresolved") {
        setMsg("The timecard changed or couldn't be re-read. Nothing was written.");
        setConfirming(false);
        return;
      }
      if ((mode === "mco" || mode === "review") && !fresh.alert) {
        setMsg("No reviewable alert found on re-read. Nothing was written.");
        setConfirming(false);
        return;
      }
      if ((mode === "mco" || mode === "review") && origSup !== null && fresh.sup !== origSup) {
        setMsg("A supervisor review changed since you opened this card. Review it and confirm again. Nothing was written.");
        setOrigSup(fresh.sup);
        setConfirming(false);
        return;
      }
      const res = mode === "mco"
        ? await writer.mutateAsync({ action: "resolve_missed_clock_out", request: { timecard_id: fresh.tc, work_date: fix.date, clock_out_local: col, decisions: needComment ? [{ timecard_alert_id: fresh.alert, excused: dec === "exc", comment: comment.trim() }] : null } })
        : mode === "travel"
        ? await writer.mutateAsync(trMode === "limit"
            ? { action: "resolve_travel", request: { timecard_id: fresh.tc, work_date: fix.date, use_configured_limit: true, apply_remainder_to_meal_break: trHasRemainder && trMeal } }
            : { action: "resolve_travel", request: { timecard_id: fresh.tc, work_date: fix.date, paid_minutes: trPaidPreview, mileage: round2(trMilesPreview), use_configured_limit: false, apply_remainder_to_meal_break: trHasRemainder && trMeal } })
        : mode === "review"
        ? await writer.mutateAsync({ action: "review", request: { timecard_id: fresh.tc, work_date: fix.date, decisions: [{ timecard_alert_id: fresh.alert, excused: dec === "exc", comment: comment.trim().length > 0 ? comment.trim() : null }] } })
        : await writer.mutateAsync({ action: "clear_no_show", request: { timecard_id: fresh.tc, work_date: fix.date } });
      const out = dataOf(res);
      const resSt = str(out.status);
      const corrSt = str(out.correctionOutcome);
      const revSt = str(out.reviewOutcome);
      if (resSt === "stale_state" || corrSt === "stale_state" || revSt === "stale_state") {
        setConfirming(false);
        await load(fresh.tc);
        setMsg("This timecard changed in Chronotek before your save landed. Review the refreshed details and confirm again.");
        return;
      }
      if (resSt === "status_unknown" || corrSt === "status_unknown" || revSt === "status_unknown") {
        setConfirming(false);
        await load(fresh.tc);
        setMsg("Outcome unknown from Chronotek. The timecard was re-read above; do not retry without checking.");
        return;
      }
      const parts = ["status", "correctionOutcome", "reviewOutcome"].map((k) => (str(out[k]) ? k.replace("Outcome", "") + " " + str(out[k]) : "")).filter((x) => x.length > 0);
      const after = await load(fresh.tc);
      setSaved("Chronotek replied" + (parts.length > 0 ? " (" + parts.join(", ") + ")" : "") + ". " + (after && after.disp === "resolved" ? "It now shows resolved." : after && after.needs ? "It still shows as needing correction. Check it in Chronotek." : "") + " Refreshing the dashboard.");
      ctl.afterFix(fix.rowKey, fix.attKey).catch((e: unknown) => setMsg("The change went through, but the dashboard refresh didn't run: " + errText(errCode(e))));
      setTimeout(() => onBack(), 2500);
      return res;
    } catch (e) {
      const c = errCode(e);
      if (c) { setMsg(errText(c)); if (c === "failed" || c === "unconfirmed") { await load(tcId || undefined); } }
      throw e;
    }
  };

  const fact = (k: string, v: string) => (v ? <div key={k} style={{ display: "flex", gap: 8, fontSize: 12 }}><span style={{ color: C.mute, width: 96, flex: "none" }}>{k}</span><span>{v}</span></div> : null);
  const note = (t: string, c: string) => <div style={{ fontSize: 12, color: c, marginTop: 6 }}>{t}</div>;

  const noUndo = mode === "review" ? "Can't be undone here; a wrong review needs another review." : mode === "clear" ? "Can't be undone here; clearing removes the unresolved flag." : "Can't be undone here; a wrong value needs another correction.";
  const confirmRows: [string, string][] = info === null ? [] :
    mode === "mco" && draft !== null ? [
      ["Employee", r.name],
      ["Date", dayLabel(fix.date)],
      ["Job", info.job || r.job],
      ["Clock-in", localLabel(info.clockIn)],
      ["New clock-out", localLabel(draft.local) + " " + draft.tz + (draft.adjusted ? " (adjusted for daylight saving)" : "")],
      ["Review", dec === "not" ? "Not excused" : dec === "exc" ? "Excused" : "None (fix only)"],
      ["Comment", needComment ? comment.trim() : "None"],
    ] :
    mode === "travel" && tr !== null ? [
      ["Employee", r.name],
      ["Date", dayLabel(fix.date)],
      ["Route", tr.fromJob && tr.toJob ? tr.fromJob + " → " + tr.toJob : (info.job || r.job)],
      ["Option", trMode === "limit" ? "Configured route limit" : trMode === "custom" ? "Custom values" : "Recorded actuals"],
      ["Paid travel", trPaidPreview + " min · " + round1(trMilesPreview) + " mi" + (trMode === "limit" ? " (route limit)" : "")],
      ["Remainder", trHasRemainder ? (trMeal ? "Apply remainder to meal break" : "Leave remainder unpaid") : "None"],
    ] :
    mode === "review" ? [
      ["Employee", r.name],
      ["Date", dayLabel(fix.date)],
      ["Job", info.job || r.job],
      ["Alert", info.infName || r.what],
      ["Decision", dec === "exc" ? "Excused" : "Not excused"],
      ["Comment", comment.trim() || "None"],
    ] : [
      ["Employee", r.name],
      ["Date", dayLabel(fix.date)],
      ["Job", info.job || r.job],
      ["Scheduled", info.schedStart ? timeLabel(info.schedStart) + "–" + timeLabel(info.schedEnd) : "Any Time / unscheduled"],
      ["Action", "Clear unresolved " + (fix.cat === "noshow" ? "no-show" : "missed shift")],
    ];

  const confirmDesc = mode === "mco"
    ? "Writes this clock-out to the closed timecard in Chronotek" + (needComment ? " and saves your review" : "") + ". " + noUndo
    : mode === "travel"
    ? "Resolves this travel timecard in Chronotek without changing route defaults. " + noUndo
    : mode === "review"
    ? "Saves your admin review on this closed timecard. This may approve the timecard if nothing else blocks it. " + noUndo
    : "Clears the unresolved flag, keeps the unworked schedule, creates no worked time, and doesn't approve payroll. " + noUndo;

  const confirmBtnText = mode === "mco" && draft !== null ? "Save fix: clock-out " + timeLabel(draft.local)
    : mode === "travel" ? "Save travel resolution"
    : mode === "review" ? "Save review (" + (dec === "exc" ? "Excused" : "Not excused") + ")"
    : "Clear " + (fix.cat === "noshow" ? "no-show" : "missed shift");

  return (
    <div style={{ padding: "8px 4px 16px", display: "flex", flexDirection: "column", gap: 8 }}>
      <div><Button label="Back" variant="quiet" onClick={onBack} /></div>
      <div>
        <div style={{ fontSize: 15, fontWeight: 700 }}>{stepTitle(mode, r)}</div>
        <div style={{ fontSize: 12, color: C.mute }}>{r.job + " · " + dayLabel(fix.date)}</div>
      </div>
      {info === null && !msg && note("Reading the timecard from Chronotek…", C.mute)}
      {info !== null && !confirming && (
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {info.clockIn ? fact("Clock-in", localLabel(info.clockIn)) : null}
          {info.clockOut ? fact("Clock-out", localLabel(info.clockOut)) : null}
          {fact("Scheduled", info.schedStart ? timeLabel(info.schedStart) + "–" + timeLabel(info.schedEnd) : "Not scheduled")}
          {fact("Time zone", info.tz)}
          {mode === "travel" && tr !== null && (
            <>
              {tr.fromJob && tr.toJob ? fact("Route", tr.fromJob + " → " + tr.toJob) : null}
              {fact("Actuals", tr.totalMin + " min total (" + tr.paidMin + " paid) · " + round1(tr.mileage) + " mi")}
              {tr.maxMin !== null ? fact("Route limit", tr.maxMin + " min" + (tr.maxMiles !== null ? " · " + round1(tr.maxMiles) + " mi" : "") + (tr.limitAvail ? "" : " (unavailable)")) : null}
            </>
          )}
          {info.sup ? note(info.sup, C.text) : null}
        </div>
      )}
      {info !== null && info.open && note("This timecard is still open. Resolve after the employee clocks out.", C.amber)}
      {!saved && !msg && info !== null && !info.open && info.disp === "resolved" && note("Already resolved in Chronotek.", C.ok)}
      {info !== null && !info.open && info.disp === "unresolved" && !info.eligible && note("Chronotek won't take this action right now: " + info.reason, C.amber)}
      {info !== null && info.locked && note("The pay period is closed or locked, so Chronotek may refuse the change.", C.amber)}

      {canEdit && !confirming && mode === "mco" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <Input label="Clock-out date" value={date} onChange={(v: string) => { setDate(v); setDraft(null); }} placeholder="yyyy-mm-dd" />
            <Input label="Clock-out time" value={time} onChange={(v: string) => { setTime(v); setDraft(null); }} placeholder="2:00 PM" />
          </div>
          {info !== null && info.schedEnd && info.schedEnd > info.clockIn ? (
            <div><Button label={"Use scheduled end " + timeLabel(info.schedEnd)} variant="quiet" onClick={() => { setDate(info.schedEnd.slice(0, 10)); setTime(timeLabel(info.schedEnd)); setDraft(null); }} /></div>
          ) : null}
          <Select label="Review" options={[{ value: "not", label: "Not excused, with comment" }, { value: "exc", label: "Excused, with comment" }, { value: "none", label: "Fix only, no review" }]} value={dec} onChange={(v: string) => setDec(v)} />
          {needComment && <Input label="Admin comment (seen by admins only)" value={comment} onChange={(v: string) => setComment(v)} placeholder="Clock-out corrected to …" />}
          <div><Button label={ready ? "Review and save" : "Check time"} onClick={ready ? () => setConfirming(true) : checkMco} /></div>
          {ready && <div style={{ fontSize: 11, color: C.mute }}>Time checked. Press "Review and save" to see exactly what will be written.</div>}
          {draft !== null && note("Chronotek reads this as " + localLabel(draft.local) + " " + draft.tz + (draft.adjusted ? ". It was adjusted automatically for daylight saving, so check it." : "."), C.text)}
          {draft !== null && !afterIn && note("That time isn't after the clock-in.", C.amber)}
          {draft !== null && draft.input !== col && note("The time changed. Check it again.", C.amber)}
        </div>
      )}

      {canEdit && !confirming && mode === "travel" && tr !== null && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <Select
            label="Resolution"
            options={[
              { value: "actual", label: "Approve recorded actuals (" + tr.paidMin + " min, " + round1(tr.mileage) + " mi)" },
              ...(tr.limitAvail && tr.maxMin !== null ? [{ value: "limit", label: "Use configured route limit (" + tr.maxMin + " min" + (tr.maxMiles !== null ? ", " + round1(tr.maxMiles) + " mi" : "") + ")" }] : []),
              { value: "custom", label: "Enter custom minutes & mileage" },
            ]}
            value={trMode}
            onChange={(v: string) => setTrMode(v)}
          />
          {trMode === "custom" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <Input label="Paid minutes" type="number" value={trMin} onChange={(v: string) => setTrMin(v)} placeholder={String(tr.paidMin)} />
              <Input label="Mileage" type="number" value={trMiles} onChange={(v: string) => setTrMiles(v)} placeholder={String(round2(tr.mileage))} />
            </div>
          )}
          {trHasRemainder && <Toggle label="Apply remainder to meal break" value={trMeal} onChange={(v: boolean) => setTrMeal(v)} />}
          <div style={{ fontSize: 11, color: C.mute }}>Adjusts only this trip. Route defaults are not changed.</div>
          <div><Button label="Review and save" disabled={!ready} onClick={() => setConfirming(true)} /></div>
        </div>
      )}

      {canEdit && !confirming && mode === "review" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <Select label="Decision" options={[{ value: "not", label: "Not excused" }, { value: "exc", label: "Excused" }]} value={dec} onChange={(v: string) => setDec(v)} />
          <Input label="Admin comment (optional, seen by admins only)" value={comment} onChange={(v: string) => setComment(v)} placeholder="Optional note for admins" />
          <div style={{ fontSize: 11, color: C.mute }}>This may approve the timecard if nothing else blocks it.</div>
          <div><Button label="Review and save" disabled={!ready} onClick={() => setConfirming(true)} /></div>
        </div>
      )}

      {canEdit && !confirming && mode === "clear" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ fontSize: 12, color: C.mute }}>Clears the unresolved flag. Keeps the unworked schedule, creates no worked time, and takes no reason or note.</div>
          <div><Button label="Review and clear" onClick={() => setConfirming(true)} /></div>
        </div>
      )}

      {canEdit && confirming && info !== null && (
        <div style={{ display: "flex", flexDirection: "column", gap: 6, border: "1px solid " + C.strong, borderRadius: 12, padding: "10px 12px" }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>{stepTitle(mode, r) + "?"}</div>
          {confirmRows.map((x) => fact(x[0], x[1]))}
          {info.sup ? note(info.sup, C.text) : null}
          <div style={{ fontSize: 12, color: C.mute }}>{confirmDesc}</div>
          <ConfirmButton
            label={confirmBtnText}
            title={stepTitle(mode, r) + "?"}
            description={confirmDesc}
            intent="warning"
            confirmLabel={mode === "clear" ? "Clear now" : "Save"}
            cancelLabel="Not yet"
            doneText="Saved"
            failedText="Not saved"
            presentation="dialog"
            onConfirm={save}
          />
          <div><Button label="Change" variant="quiet" onClick={() => setConfirming(false)} /></div>
        </div>
      )}
      {saved ? note(saved, C.ok) : null}
      {msg ? note(msg, C.amber) : null}
    </div>
  );
}


type BcAtt = { id: string; breakType: string; breakNumber: number; sev: number; origKey: string; origName: string; why: string; empReason: string; selKey: string; waiver: boolean | null; isWaiver: boolean };
type BcPrem = { key: string; label: string; detected: number; granted: number };
type BcAct = { action: string; allowed: boolean; reason: string };
type BcDetail = {
  ledgerId: string; workDate: string; empName: string; restBreaks: number; mealBreaks: number;
  paidMin: number; premGranted: number; status: string; statusDesc: string; finalized: boolean;
  adminNote: string; expectedState: string;
  empRev: { bypassed: boolean; bypassReason: string; started: string; completed: string; summary: string };
  atts: BcAtt[]; prems: BcPrem[]; actions: BcAct[]; hasViol: boolean; hasExc: boolean;
};
type BcActKey = "record_review" | "start_employee_review" | "complete_employee_review" | "bypass_employee_review" | "reopen_employee_review";

const BC_REASON_OPTS = [
  { value: "missed", label: "Missed" },
  { value: "late", label: "Late" },
  { value: "short", label: "Short" },
  { value: "missedlate", label: "Missed / Late" },
  { value: "missedshort", label: "Missed / Short" },
  { value: "lateshort", label: "Late / Short" },
  { value: "splitshift", label: "Split shift" },
];

function todayRegional(): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "{{TIMEZONE}}", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const g = (t: string) => (parts.find((p) => p.type === t) || { value: "" }).value;
  return g("year") + "-" + g("month") + "-" + g("day");
}

function isoDateOnly(s: string): string {
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(s || "");
  return m ? m[1] : "";
}

function premLabel(k: string): string {
  if (k === "rest_period") return "Rest Period";
  if (k === "meal_period") return "Meal Period";
  if (k === "split_shift") return "Split-Shift";
  return k;
}

function parseBcDetail(raw: unknown): BcDetail {
  const dt = dataOf(raw);
  const emp = obj(dt.employee);
  const er = obj(dt.employeeReview);
  const atts: BcAtt[] = arr(dt.attestations).map((x) => {
    const a = obj(x);
    const ov = obj(a.originalViolation);
    const sr = obj(a.selectedReason);
    const origKey = str(ov.key);
    const selKey = str(sr.key) || origKey;
    const isWaiver = /waiv/i.test(origKey) || /waiv/i.test(selKey) || typeof a.waiverApproved === "boolean";
    return {
      id: str(a.id),
      breakType: str(a.breakType),
      breakNumber: num(a.breakNumber) || 1,
      sev: num(a.violationSeverity) || 0,
      origKey,
      origName: str(ov.name) || str(ov.shortName) || origKey,
      why: str(a.whyFlagged),
      empReason: str(a.translatedEmployeeReason) || str(a.employeeReason),
      selKey,
      waiver: typeof a.waiverApproved === "boolean" ? a.waiverApproved : null,
      isWaiver,
    };
  });
  const premMap: Record<string, BcPrem> = {
    rest_period: { key: "rest_period", label: "Rest Period", detected: 0, granted: 0 },
    meal_period: { key: "meal_period", label: "Meal Period", detected: 0, granted: 0 },
    split_shift: { key: "split_shift", label: "Split-Shift", detected: 0, granted: 0 },
  };
  for (const x of arr(dt.premiumDecisions)) {
    const p = obj(x);
    const k = str(p.premium);
    if (k && premMap[k]) {
      premMap[k] = { key: k, label: premLabel(k), detected: num(p.detectedCount) || 0, granted: num(p.grantedCount) || 0 };
    }
  }
  const prems = [premMap.rest_period, premMap.meal_period, premMap.split_shift];
  const actions: BcAct[] = arr(dt.allowedActions).map((x) => {
    const a = obj(x);
    return { action: str(a.action), allowed: a.allowed === true, reason: str(a.unavailableReason) };
  });
  const st = str(dt.status);
  const finalized = st.toLowerCase() === "finalized";
  const hasViol = atts.some((a) => a.sev > 0 || a.origKey.length > 0) || prems.some((p) => p.detected > 0);
  const hasExc = st === "employee_or_timecard_action_required" || /exception/i.test(str(dt.statusDescription));
  return {
    ledgerId: str(dt.ledgerId),
    workDate: isoDateOnly(str(dt.workDate)),
    empName: str(emp.name),
    restBreaks: num(dt.restBreaks) || 0,
    mealBreaks: num(dt.mealBreaks) || 0,
    paidMin: num(dt.totalPaidMinutes) || 0,
    premGranted: num(dt.totalPremiumHoursGranted) || 0,
    status: st,
    statusDesc: str(dt.statusDescription),
    finalized,
    adminNote: str(dt.adminNote),
    expectedState: str(dt.expectedState),
    empRev: {
      bypassed: er.bypassed === true,
      bypassReason: str(er.bypassReason),
      started: isoDateOnly(str(er.startedDate)),
      completed: isoDateOnly(str(er.completedDate)),
      summary: str(er.summary),
    },
    atts,
    prems,
    actions,
    hasViol,
    hasExc,
  };
}

function BcStep({ r, ctl, onBack }: { r: RowV; ctl: Ctl; onBack: () => void }) {
  const fix = r.fix as FixRef;
  const reader = page.tools.bcRead.useMutation();
  const revWriter = page.tools.bcReview.useMutation();
  const empWriter = page.tools.bcEmpReview.useMutation();
  const [bc, setBc] = useState<BcDetail | null>(null);
  const [ledgerId, setLedgerId] = useState(fix.ledger);
  const [act, setAct] = useState<BcActKey>("record_review");
  const [attReasons, setAttReasons] = useState<Record<string, string>>({});
  const [attWaivers, setAttWaivers] = useState<Record<string, string>>({});
  const [restP, setRestP] = useState("0");
  const [mealP, setMealP] = useState("0");
  const [splitP, setSplitP] = useState("0");
  const [adminNote, setAdminNote] = useState("");
  const [startDate, setStartDate] = useState(todayRegional());
  const [compDate, setCompDate] = useState(todayRegional());
  const [summary, setSummary] = useState("");
  const [bypassReason, setBypassReason] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [saved, setSaved] = useState("");
  const [msg, setMsg] = useState("");

  const applyDetail = (d: BcDetail) => {
    setBc(d);
    setLedgerId(d.ledgerId);
    const rs: Record<string, string> = {};
    const ws: Record<string, string> = {};
    for (const a of d.atts) {
      if (a.isWaiver) ws[a.id] = a.waiver === false ? "disapproved" : "approved";
      if (a.sev > 0 || a.origKey) rs[a.id] = a.selKey || a.origKey || "missed";
    }
    setAttReasons(rs);
    setAttWaivers(ws);
    const pRest = d.prems[0], pMeal = d.prems[1], pSplit = d.prems[2];
    setRestP(String(pRest.granted > 0 ? Math.min(1, pRest.granted) : Math.min(1, pRest.detected)));
    setMealP(String(pMeal.granted > 0 ? Math.min(1, pMeal.granted) : Math.min(1, pMeal.detected)));
    setSplitP(String(pSplit.granted > 0 ? Math.min(1, pSplit.granted) : Math.min(1, pSplit.detected)));
    setAdminNote(d.adminNote);
    setStartDate(d.empRev.started || todayRegional());
    setCompDate(todayRegional());
    setSummary(d.empRev.summary);
    setBypassReason(d.empRev.bypassReason);
    const isAllowed = (k: BcActKey) => d.actions.some((x) => x.action === k && x.allowed);
    if (d.finalized && isAllowed("reopen_employee_review")) setAct("reopen_employee_review");
    else if (d.empRev.started && !d.empRev.completed && !d.empRev.bypassed && isAllowed("complete_employee_review")) setAct("complete_employee_review");
    else if (isAllowed("record_review")) setAct("record_review");
    else {
      const first = d.actions.find((x) => x.allowed);
      if (first) setAct(first.action as BcActKey);
    }
  };

  const load = async (knownId?: string): Promise<BcDetail | null> => {
    try {
      let id = knownId || ledgerId;
      if (!id) {
        const sumRaw = await reader.mutateAsync({ view: "summary", request: { start_date: fix.date, end_date: fix.date } });
        const sdt = dataOf(sumRaw);
        const target = r.name.trim().toLowerCase();
        const found: string[] = [];
        for (const w of arr(sdt.employeeWorkWeeks)) {
          const wo = obj(w);
          const en = str(obj(wo.employee).name).trim().toLowerCase();
          if (en !== target) continue;
          for (const dy of arr(wo.days)) {
            const dyo = obj(dy);
            const led = obj(dyo.ledger);
            if (isoDateOnly(str(dyo.workDate)) === fix.date && str(led.ledgerId)) found.push(str(led.ledgerId));
          }
        }
        if (found.length === 0) { setMsg("No matching Break Compliance ledger found for this person and date. Today’s ledger isn’t built until tomorrow, and days with zero paid time have no ledger."); return null; }
        if (found.length > 1) { setMsg("Multiple matching Break Compliance ledgers found for this person and date. Review this one directly in Chronotek."); return null; }
        id = found[0];
      }
      const detRaw = await reader.mutateAsync({ view: "detail", request: { ledger_id: id, work_date: fix.date } });
      const d = parseBcDetail(detRaw);
      if (!d.ledgerId) { setMsg("Chronotek didn’t return a usable Break Compliance ledger."); return null; }
      applyDetail(d);
      return d;
    } catch (e) {
      setMsg(errText(errCode(e)));
      return null;
    }
  };

  useEffect(() => { load(); }, [fix.rowKey]);

  const actInfo = bc ? bc.actions.find((x) => x.action === act) : undefined;
  const anyAllowed = bc ? bc.actions.some((x) => x.allowed) : false;
  const deniedDetected = bc !== null && (
    (bc.prems[0].detected > 0 && Number(restP) === 0) ||
    (bc.prems[1].detected > 0 && Number(mealP) === 0) ||
    (bc.prems[2].detected > 0 && Number(splitP) === 0)
  );
  const validIso = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s.trim());

  const openPreview = () => {
    if (!bc || !actInfo || !actInfo.allowed) return;
    if (act === "record_review" && deniedDetected && adminNote.trim().length === 0) {
      setMsg("An Admin Note is required when denying a premium for a detected violation."); return;
    }
    if (act === "start_employee_review" && !validIso(startDate)) {
      setMsg("Enter a valid regional start date (YYYY-MM-DD)."); return;
    }
    if (act === "complete_employee_review") {
      if (!validIso(startDate) || !validIso(compDate)) { setMsg("Enter valid regional start and completion dates (YYYY-MM-DD)."); return; }
      if (summary.trim().length === 0) { setMsg("Enter a brief Employee Review Summary before completing."); return; }
    }
    if (act === "bypass_employee_review" && bc.hasViol && bypassReason.trim().length === 0) {
      setMsg("A bypass reason is required when violations exist on this ledger."); return;
    }
    setMsg("");
    setConfirming(true);
  };

  const save = async () => {
    if (!bc) throw new Error("not ready");
    setMsg("");
    const freshRaw = await reader.mutateAsync({ view: "detail", request: { ledger_id: bc.ledgerId, work_date: bc.workDate } });
    const fresh = parseBcDetail(freshRaw);
    const freshAct = fresh.actions.find((x) => x.action === act);
    if (!freshAct || !freshAct.allowed) {
      applyDetail(fresh);
      setConfirming(false);
      setMsg((freshAct && freshAct.reason) ? freshAct.reason : "This Break Compliance action is no longer available in Chronotek.");
      return;
    }
    if (fresh.expectedState !== bc.expectedState) {
      applyDetail(fresh);
      setConfirming(false);
      setMsg("This ledger changed in Chronotek since you opened it. Review the refreshed details and confirm again.");
      return;
    }
    try {
      let out: unknown;
      if (act === "record_review") {
        const decisions = fresh.atts.map((a) => {
          if (a.sev === 0 && !a.origKey && !a.isWaiver) return { attestationId: a.id, selectedReasonKey: null, waiverApproved: null };
          if (a.isWaiver) return { attestationId: a.id, selectedReasonKey: a.selKey || a.origKey || null, waiverApproved: (attWaivers[a.id] || "approved") === "approved" };
          return { attestationId: a.id, selectedReasonKey: attReasons[a.id] || a.selKey || a.origKey || "missed", waiverApproved: null };
        });
        out = await revWriter.mutateAsync({
          ledger_id: fresh.ledgerId,
          work_date: fresh.workDate,
          expected_state: fresh.expectedState,
          decisions,
          rest_period_premium_count: Number(restP),
          meal_period_premium_count: Number(mealP),
          split_shift_premium_count: Number(splitP),
          admin_note: adminNote.trim() || null,
        });
      } else if (act === "start_employee_review") {
        out = await empWriter.mutateAsync({ action: "start", request: { ledger_id: fresh.ledgerId, work_date: fresh.workDate, expected_state: fresh.expectedState, started_date: startDate.trim() } });
      } else if (act === "complete_employee_review") {
        out = await empWriter.mutateAsync({ action: "complete", request: { ledger_id: fresh.ledgerId, work_date: fresh.workDate, expected_state: fresh.expectedState, started_date: startDate.trim(), completed_date: compDate.trim(), employee_review_summary: summary.trim() } });
      } else if (act === "bypass_employee_review") {
        out = await empWriter.mutateAsync({ action: "bypass", request: { ledger_id: fresh.ledgerId, work_date: fresh.workDate, expected_state: fresh.expectedState, reason: bypassReason.trim() || null } });
      } else {
        out = await empWriter.mutateAsync({ action: "reopen", request: { ledger_id: fresh.ledgerId, work_date: fresh.workDate, expected_state: fresh.expectedState } });
      }
      const resSt = str(dataOf(out).status);
      if (resSt === "stale_state") {
        await load(fresh.ledgerId);
        setConfirming(false);
        setMsg("This ledger changed in Chronotek before your save landed. Review the refreshed details and confirm again.");
        return;
      }
      if (resSt === "status_unknown") {
        await load(fresh.ledgerId);
        setConfirming(false);
        setMsg("Outcome unknown from Chronotek. The ledger was re-read above; do not retry without checking.");
        return;
      }
      setConfirming(false);
      const after = await load(fresh.ledgerId);
      const statusTxt = after ? (after.finalized ? "Finalized (ready for payroll review)." : "Not finalized (" + (after.statusDesc || after.status) + ").") : "Saved in Chronotek.";
      setSaved("Saved. " + statusTxt);
      ctl.afterFix(fix.rowKey, "bcReview");
      setTimeout(onBack, 2500);
    } catch (e) {
      const c = errCode(e);
      if (c) { setMsg(errText(c)); if (c === "failed" || c === "unconfirmed") await load(fresh.ledgerId); }
      throw e;
    }
  };

  const fact = (k: string, v: string) => (v ? <div key={k} style={{ display: "flex", gap: 8, fontSize: 12 }}><span style={{ color: C.mute, width: 108, flex: "none" }}>{k}</span><span>{v}</span></div> : null);
  const note = (t: string, c: string) => <div style={{ fontSize: 12, color: c, marginTop: 4 }}>{t}</div>;

  const actLabel = (k: BcActKey): string =>
    k === "record_review" ? "Record admin review" :
    k === "start_employee_review" ? "Start Employee Review" :
    k === "complete_employee_review" ? "Complete Employee Review (finalize)" :
    k === "bypass_employee_review" ? "Bypass Employee Review (finalize)" :
    "Reopen Employee Review";

  const violAtts = bc ? bc.atts.filter((a) => a.sev > 0 || a.origKey.length > 0 || a.isWaiver) : [];
  const cleanAttCount = bc ? bc.atts.length - violAtts.length : 0;

  const confirmDesc =
    act === "record_review" ? "Records your Break Compliance admin review and premium decisions in Chronotek. Employee Review remains a separate step; does not run payroll. Can’t be undone here; changes require another review." :
    act === "start_employee_review" ? "Records only the Employee Review start date in Chronotek. Does not message anyone. Can’t be undone here." :
    act === "complete_employee_review" ? "Records the Employee Review completion and summary and finalizes this ledger (ready for payroll review; does not run payroll). Reopening later requires an explicit Reopen action." :
    act === "bypass_employee_review" ? "Skips Employee Review, clears any active Employee Review dates and summary, and finalizes this ledger (ready for payroll review; does not run payroll). Reopening later requires an explicit Reopen action." :
    "Clears completion or bypass state so the ledger can be reviewed again; keeps reviewer and timeline history.";

  const empRevState = bc ? (
    bc.empRev.bypassed ? "Bypassed" + (bc.empRev.bypassReason ? " (“" + bc.empRev.bypassReason + "”)" : "") :
    bc.empRev.completed ? "Completed " + bc.empRev.completed :
    bc.empRev.started ? "Pending Employee Review (started " + bc.empRev.started + ")" :
    "Not started"
  ) : "";

  const cleanTag = bc && !bc.hasViol && !bc.hasExc ? (bc.finalized ? "Clean ledger, finalized" : "Clean ledger, needs review") : "";

  return (
    <div style={{ padding: "8px 4px 16px", display: "flex", flexDirection: "column", gap: 8 }}>
      <div><Button label="Back" variant="quiet" onClick={onBack} /></div>
      <div>
        <div style={{ fontSize: 15, fontWeight: 700 }}>{stepTitle("bc", r)}</div>
        <div style={{ fontSize: 12, color: C.mute }}>{dayLabel(fix.date) + (bc ? " · " + (bc.finalized ? "Finalized" : "Not finalized") : "")}</div>
      </div>
      {bc === null && !msg && note("Reading Break Compliance ledger from Chronotek…", C.mute)}

      {bc !== null && !confirming && !saved && (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 3, border: "1px solid " + C.line, borderRadius: 10, padding: "8px 10px" }}>
            {fact("Status", (bc.finalized ? "Finalized" : "Not finalized") + (bc.statusDesc ? " — " + bc.statusDesc : ""))}
            {cleanTag ? fact("Classification", cleanTag) : null}
            {fact("Paid time", dur(bc.paidMin) + " · " + bc.restBreaks + " rest, " + bc.mealBreaks + " meal")}
            {fact("Premiums", bc.prems.map((p) => p.label + " " + p.detected + " det / " + p.granted + " gr").join(" · "))}
            {fact("Employee Review", empRevState)}
            {bc.adminNote ? fact("Admin note", bc.adminNote) : null}
          </div>

          {!anyAllowed && !msg && note((bc.actions[0] && bc.actions[0].reason) || "No Break Compliance actions are currently allowed on this ledger.", C.amber)}

          {anyAllowed && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <Select
                label="Action"
                value={act}
                onChange={(v: string) => { setAct(v as BcActKey); setMsg(""); }}
                options={bc.actions.map((a) => ({ value: a.action, label: actLabel(a.action as BcActKey) + (a.allowed ? "" : " (unavailable)") }))}
              />
              {actInfo && !actInfo.allowed && !msg && note(actInfo.reason || "This action is currently unavailable.", C.amber)}

              {actInfo && actInfo.allowed && act === "record_review" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {cleanAttCount > 0 && <div style={{ fontSize: 11, color: C.mute }}>{cleanAttCount + " compliant break attestation" + (cleanAttCount === 1 ? "" : "s") + " (no violation) will be submitted as compliant."}</div>}
                  {violAtts.map((a) => {
                    const bName = (a.breakType ? a.breakType.charAt(0).toUpperCase() + a.breakType.slice(1) : "Break") + " #" + a.breakNumber;
                    const opts = BC_REASON_OPTS.some((o) => o.value === a.origKey) || !a.origKey ? BC_REASON_OPTS : [{ value: a.origKey, label: a.origName }].concat(BC_REASON_OPTS);
                    return (
                      <div key={a.id} style={{ border: "1px solid " + C.line, borderRadius: 8, padding: "6px 8px", display: "flex", flexDirection: "column", gap: 4 }}>
                        <div style={{ fontSize: 12, fontWeight: 600 }}>{bName + (a.origName ? " · " + a.origName : "")}</div>
                        {a.why && <div style={{ fontSize: 11, color: C.mute }}>{a.why}</div>}
                        {a.empReason && <div style={{ fontSize: 11, color: C.text }}>{"Employee reason: “" + a.empReason + "”"}</div>}
                        {a.isWaiver ? (
                          <Select label="Waiver decision" value={attWaivers[a.id] || "approved"} onChange={(v: string) => setAttWaivers((p) => ({ ...p, [a.id]: v }))} options={[{ value: "approved", label: "Approved" }, { value: "disapproved", label: "Disapproved" }]} />
                        ) : (
                          <Select label="Selected reason" value={attReasons[a.id] || a.origKey || "missed"} onChange={(v: string) => setAttReasons((p) => ({ ...p, [a.id]: v }))} options={opts} />
                        )}
                      </div>
                    );
                  })}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
                    <Select label={"Rest (" + bc.prems[0].detected + " det)"} value={restP} onChange={(v: string) => setRestP(v)} options={[{ value: "0", label: "0" }, { value: "1", label: "1" }]} />
                    <Select label={"Meal (" + bc.prems[1].detected + " det)"} value={mealP} onChange={(v: string) => setMealP(v)} options={[{ value: "0", label: "0" }, { value: "1", label: "1" }]} />
                    <Select label={"Split (" + bc.prems[2].detected + " det)"} value={splitP} onChange={(v: string) => setSplitP(v)} options={[{ value: "0", label: "0" }, { value: "1", label: "1" }]} />
                  </div>
                  <div style={{ fontSize: 11, color: C.mute }}>At most 1 premium per type per workday (hour counts only).</div>
                  <Input label={deniedDetected ? "Admin Note (required — premium denied)" : "Admin Note (optional)"} value={adminNote} onChange={(v: string) => setAdminNote(v)} placeholder="Factual note for this review" />
                </div>
              )}

              {actInfo && actInfo.allowed && act === "start_employee_review" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <Input label="Regional start date (YYYY-MM-DD)" value={startDate} onChange={(v: string) => setStartDate(v)} placeholder="YYYY-MM-DD" />
                  <div style={{ fontSize: 11, color: C.mute }}>Records only the Employee Review start date. Does not message anyone.</div>
                </div>
              )}

              {actInfo && actInfo.allowed && act === "complete_employee_review" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <Input label="Start date (YYYY-MM-DD)" value={startDate} onChange={(v: string) => setStartDate(v)} placeholder="YYYY-MM-DD" />
                    <Input label="Completion date (YYYY-MM-DD)" value={compDate} onChange={(v: string) => setCompDate(v)} placeholder="YYYY-MM-DD" />
                  </div>
                  <Input label="Employee Review Summary (required)" value={summary} onChange={(v: string) => setSummary(v)} placeholder="What was covered with the employee" />
                  <div style={{ fontSize: 11, color: C.mute }}>Finalizes this ledger (ready for payroll review; does not run payroll).</div>
                </div>
              )}

              {actInfo && actInfo.allowed && act === "bypass_employee_review" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <Input label={bc.hasViol ? "Bypass reason (required — violations exist)" : "Bypass reason (optional)"} value={bypassReason} onChange={(v: string) => setBypassReason(v)} placeholder="Why no Employee Review conversation is needed" />
                  <div style={{ fontSize: 11, color: C.mute }}>Clears any active Employee Review dates and summary and finalizes this ledger.</div>
                </div>
              )}

              {actInfo && actInfo.allowed && act === "reopen_employee_review" && (
                <div style={{ fontSize: 12, color: C.mute }}>Clears completion or bypass state so this ledger can be reviewed again; keeps reviewer and timeline history.</div>
              )}

              {actInfo && actInfo.allowed && (
                <div><Button label="Preview change" onClick={openPreview} /></div>
              )}
            </div>
          )}
        </div>
      )}

      {bc !== null && confirming && !saved && (
        <div style={{ display: "flex", flexDirection: "column", gap: 6, border: "1px solid " + C.strong, borderRadius: 12, padding: "10px 12px" }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>{actLabel(act) + "?"}</div>
          {fact("Employee", bc.empName || r.name)}
          {fact("Work date", dayLabel(bc.workDate))}
          {fact("Current status", bc.finalized ? "Finalized" : "Not finalized")}
          {act === "record_review" && fact("Attestations", bc.atts.length + " total (" + violAtts.length + " flagged, " + cleanAttCount + " compliant)")}
          {act === "record_review" && fact("Premiums granted", "Rest " + restP + " · Meal " + mealP + " · Split-Shift " + splitP)}
          {act === "record_review" && fact("Admin Note", adminNote.trim() || "None")}
          {act === "start_employee_review" && fact("Start date", startDate.trim())}
          {act === "complete_employee_review" && fact("Dates", startDate.trim() + " → " + compDate.trim())}
          {act === "complete_employee_review" && fact("Summary", summary.trim())}
          {act === "bypass_employee_review" && fact("Bypass reason", bypassReason.trim() || "None")}
          <div style={{ fontSize: 12, color: C.mute }}>{confirmDesc}</div>
          <ConfirmButton
            label={actLabel(act)}
            title={actLabel(act) + "?"}
            description={confirmDesc}
            intent="warning"
            confirmLabel="Save"
            cancelLabel="Not yet"
            doneText="Saved"
            failedText="Not saved"
            presentation="dialog"
            onConfirm={save}
          />
          <div><Button label="Change" variant="quiet" onClick={() => setConfirming(false)} /></div>
        </div>
      )}

      {saved ? note(saved, C.ok) : null}
      {msg ? note(msg, C.amber) : null}
    </div>
  );
}

type SchedDest = { kind: string; id: string; name: string; role: string };
type SchedOcc = { tc: string; workDate: string; assigneeKind: string; assigneeId: string; assigneeName: string; jobName: string; teamName: string; startUtc: string; endUtc: string; minutes: number; payCode: string };
type SchedPreview = {
  occ: SchedOcc; reqKind: string; reqId: string; reqName: string;
  appliedPayCode: string; payCodeNote: string; usesDefault: boolean;
  conflicts: { date: string; startUtc: string; endUtc: string }[];
  advisory: boolean; detach: boolean; travel: boolean; expectedState: string; warnings: string[];
};

function fmtUtcEt(u: string): string {
  if (!u) return "";
  const d = new Date(u);
  if (isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", { timeZone: "{{TIMEZONE}}", hour: "numeric", minute: "2-digit" }).format(d);
}

function parseOcc(o: J): SchedOcc {
  const a = obj(o.assignee);
  return {
    tc: str(o.timecardId),
    workDate: isoDateOnly(str(o.workDate)),
    assigneeKind: str(a.kind),
    assigneeId: str(a.id),
    assigneeName: str(a.name),
    jobName: str(o.jobName),
    teamName: str(o.teamName),
    startUtc: str(o.scheduledStartUtc),
    endUtc: str(o.scheduledEndUtc),
    minutes: num(o.scheduledMinutes) || 0,
    payCode: str(o.payCodeName),
  };
}

function parsePreview(raw: unknown): SchedPreview {
  const dt = dataOf(raw);
  const req = obj(dt.requestedAssignee);
  const pc = obj(dt.payCode);
  return {
    occ: parseOcc(obj(dt.occurrence)),
    reqKind: str(req.kind),
    reqId: str(req.id),
    reqName: str(req.name),
    appliedPayCode: str(pc.appliedPayCodeName),
    payCodeNote: str(pc.explanation),
    usesDefault: pc.usesDestinationDefault === true,
    conflicts: arr(dt.conflicts).map((x) => { const c = obj(x); return { date: isoDateOnly(str(c.workDate)), startUtc: str(c.scheduledStartUtc), endUtc: str(c.scheduledEndUtc) }; }),
    advisory: dt.conflictsAreAdvisory !== false,
    detach: dt.willDetachOccurrenceFromSeries === true,
    travel: dt.willReconcileGeneratedTravel === true,
    expectedState: str(dt.expectedState),
    warnings: arr(dt.warnings).map((x) => str(obj(x).message)).filter((s) => s.length > 0),
  };
}

function ReassignStep({ r, ctl, onBack }: { r: RowV; ctl: Ctl; onBack: () => void }) {
  const fix = r.fix as FixRef;
  const schedReader = page.tools.schedRead.useMutation();
  const planner = page.tools.schedPlan.useMutation();
  const writer = page.tools.schedReassign.useMutation();
  const [occ, setOcc] = useState<SchedOcc | null>(null);
  const [dests, setDests] = useState<SchedDest[]>([]);
  const [canWrite, setCanWrite] = useState(false);
  const [pick, setPick] = useState("");
  const [preview, setPreview] = useState<SchedPreview | null>(null);
  const [loadingPrev, setLoadingPrev] = useState(false);
  const [guardStop, setGuardStop] = useState(false);
  const [saved, setSaved] = useState("");
  const [msg, setMsg] = useState("");

  const loadOptions = async (knownTc?: string) => {
    try {
      let tc = knownTc || fix.tc;
      if (!tc) {
        const sRaw = await schedReader.mutateAsync({ group_by: "employee", selected_date: fix.date });
        const sdt = dataOf(sRaw);
        const targetEmp = r.name.trim().toLowerCase();
        const isUnfilled = targetEmp === "unfilled shift" || targetEmp === "unassigned" || targetEmp.startsWith("*");
        const targetJob = r.job.trim().toLowerCase();
        const cands: { tc: string; startUtc: string; startDisp: string }[] = [];
        for (const g of arr(sdt.groups)) {
          const go = obj(g);
          for (const it of arr(go.assignments)) {
            const ao = obj(obj(it).assignment);
            if (!str(ao.timecardId) || isoDateOnly(str(ao.workDate)) !== fix.date) continue;
            const fullName = (str(ao.employeeFirstName) + " " + str(ao.employeeLastName)).trim().toLowerCase();
            const empMatch = isUnfilled ? (fullName.startsWith("*") || str(ao.employeeFirstName).startsWith("*")) : fullName === targetEmp;
            if (!empMatch) continue;
            const jn = str(obj(ao.job).name).trim().toLowerCase();
            if (targetJob && jn && jn !== targetJob && jn.indexOf(targetJob) < 0 && targetJob.indexOf(jn) < 0) continue;
            cands.push({ tc: str(ao.timecardId), startUtc: str(ao.scheduledStartUtc), startDisp: str(ao.scheduledStartDisplay) });
          }
        }
        let matched = cands;
        if (matched.length > 1 && fix.whenUtc) {
          const byUtc = matched.filter((c) => c.startUtc === fix.whenUtc);
          if (byUtc.length > 0) matched = byUtc;
        }
        if (matched.length > 1) {
          const byTime = matched.filter((c) => { const tl = timeLabel(c.startDisp); return tl && r.when.indexOf(tl) >= 0; });
          if (byTime.length > 0) matched = byTime;
        }
        if (matched.length === 0) { setMsg("No matching scheduled shift found in Chronotek for this row."); return; }
        if (matched.length > 1) { setMsg("Multiple matching shifts found for this person, job, and time. Reassign this one directly in Chronotek."); return; }
        tc = matched[0].tc;
      }
      const optRaw = await planner.mutateAsync({ step: "options", request: { timecard_id: tc, work_date: fix.date } });
      const odt = dataOf(optRaw);
      const parsedOcc = parseOcc(obj(odt.occurrence));
      if (!parsedOcc.tc) { setMsg("Chronotek didn’t return a reassignable occurrence."); return; }
      const ds: SchedDest[] = arr(odt.destinations).map((x) => {
        const d = obj(x);
        return { kind: str(d.kind), id: str(d.id), name: str(d.name), role: str(d.teamRole) };
      }).filter((d) => !(d.kind === parsedOcc.assigneeKind && d.id === parsedOcc.assigneeId));
      setOcc(parsedOcc);
      setDests(ds);
      setCanWrite(odt.canWrite === true);
      if (ds.length > 0 && !pick) setPick(ds[0].kind + "|" + ds[0].id);
      if (odt.canWrite !== true) setMsg("This shift can’t be reassigned in Chronotek right now.");
    } catch (e) {
      setMsg(errText(errCode(e)));
    }
  };

  useEffect(() => { loadOptions(); }, [fix.rowKey]);

  const selDest = dests.find((d) => d.kind + "|" + d.id === pick) || null;
  const isAnyTime = r.status === "Any Time" || /any\s*(time|day)/i.test(r.when) || (occ !== null && !occ.startUtc);
  const shiftWindow = occ ? (isAnyTime ? "Any Time · " + dur(occ.minutes) : fmtUtcEt(occ.startUtc) + "–" + fmtUtcEt(occ.endUtc) + " {{TZ_ABBR}} (" + dur(occ.minutes) + ")") : "";

  const runPreview = async () => {
    if (!occ || !selDest) return;
    setMsg("");
    setLoadingPrev(true);
    try {
      const pRaw = await planner.mutateAsync({
        step: "preview",
        request: {
          timecard_id: occ.tc,
          work_date: occ.workDate,
          destination_kind: selDest.kind,
          employee_id: selDest.kind === "employee" ? selDest.id : null,
        },
      });
      const pv = parsePreview(pRaw);
      if (!pv.expectedState) { setMsg("Chronotek didn’t return a valid preview for this reassignment."); return; }
      setPreview(pv);
    } catch (e) {
      setMsg(errText(errCode(e)));
    } finally {
      setLoadingPrev(false);
    }
  };

  const save = async () => {
    if (!preview || !selDest) throw new Error("not ready");
    setMsg("");
    const freshRaw = await planner.mutateAsync({
      step: "preview",
      request: {
        timecard_id: preview.occ.tc,
        work_date: preview.occ.workDate,
        destination_kind: selDest.kind,
        employee_id: selDest.kind === "employee" ? selDest.id : null,
      },
    });
    const fresh = parsePreview(freshRaw);
    if (fresh.expectedState !== preview.expectedState || fresh.occ.assigneeId !== preview.occ.assigneeId || fresh.conflicts.length !== preview.conflicts.length) {
      setGuardStop(true);
      setPreview(fresh);
      setMsg("This shift changed in Chronotek since you previewed it. Review the refreshed preview and confirm again.");
      return;
    }
    try {
      const out = await writer.mutateAsync({
        timecard_id: fresh.occ.tc,
        work_date: fresh.occ.workDate,
        destination_kind: selDest.kind,
        expected_state: fresh.expectedState,
        employee_id: selDest.kind === "employee" ? selDest.id : null,
      });
      const resSt = str(dataOf(out).status);
      if (resSt === "stale_state") {
        setPreview(null);
        await loadOptions(fresh.occ.tc);
        setMsg("This shift changed in Chronotek before your save landed. Re-preview and confirm again.");
        return;
      }
      if (resSt === "status_unknown") {
        setPreview(null);
        await loadOptions(fresh.occ.tc);
        setMsg("Outcome unknown from Chronotek. Current shift state was re-read; do not retry without checking.");
        return;
      }
      setPreview(null);
      setSaved("Reassigned this occurrence to " + fresh.reqName + ".");
      ctl.afterFix(fix.rowKey, fix.attKey);
      setTimeout(onBack, 2500);
    } catch (e) {
      const c = errCode(e);
      if (c) { setMsg(errText(c)); if (c === "failed" || c === "unconfirmed") { setPreview(null); await loadOptions(fresh.occ.tc); } }
      throw e;
    }
  };

  const fact = (k: string, v: string) => (v ? <div key={k} style={{ display: "flex", gap: 8, fontSize: 12 }}><span style={{ color: C.mute, width: 100, flex: "none" }}>{k}</span><span>{v}</span></div> : null);
  const note = (t: string, c: string) => <div style={{ fontSize: 12, color: c, marginTop: 4 }}>{t}</div>;

  const destEffect = (d: SchedDest | null): string => {
    if (!d) return "";
    if (d.kind === "open_schedule") return "Moves only this one dated occurrence to *Open Schedule: it can’t be worked until reassigned again and sends no no-show alerts. The recurring series is unchanged.";
    if (d.kind === "any_employee") return "Moves only this one dated occurrence to *Any Employee: any eligible team member can take it by clocking in, and no-show alerts still fire. The recurring series is unchanged.";
    return "Moves only this one dated occurrence to " + d.name + ". The recurring series is unchanged.";
  };

  const confirmDesc = preview ? destEffect(selDest) + " Can’t be undone here; changing it back requires another reassignment." : "";

  return (
    <div style={{ padding: "8px 4px 16px", display: "flex", flexDirection: "column", gap: 8 }}>
      <div><Button label="Back" variant="quiet" onClick={onBack} /></div>
      <div>
        <div style={{ fontSize: 15, fontWeight: 700 }}>{stepTitle("reassign", r)}</div>
        <div style={{ fontSize: 12, color: C.mute }}>{(occ ? occ.jobName || r.job : r.job) + " · " + dayLabel(fix.date)}</div>
      </div>
      {occ === null && !msg && note("Reading shift reassignment options from Chronotek…", C.mute)}

      {occ !== null && preview === null && !saved && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 3, border: "1px solid " + C.line, borderRadius: 10, padding: "8px 10px" }}>
            {fact("Current assignee", occ.assigneeName)}
            {fact("Job", occ.jobName || r.job)}
            {fact("Shift", shiftWindow)}
            {occ.teamName ? fact("Team", occ.teamName) : null}
            {occ.payCode ? fact("Pay code", occ.payCode) : null}
          </div>
          {canWrite && dests.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <Select
                label="Reassign to (same-team destinations)"
                value={pick}
                onChange={(v: string) => { setPick(v); setMsg(""); }}
                options={dests.map((d) => ({
                  value: d.kind + "|" + d.id,
                  label: d.kind === "open_schedule" ? "*Open Schedule (unworkable, no no-shows)" : d.kind === "any_employee" ? "*Any Employee (any team member can claim)" : d.name + (d.role ? " · " + d.role : ""),
                }))}
              />
              {selDest && <div style={{ fontSize: 11, color: C.mute }}>{destEffect(selDest)}</div>}
              <div><Button label={loadingPrev ? "Loading preview…" : "Preview reassignment"} onClick={runPreview} disabled={loadingPrev || !selDest} /></div>
            </div>
          )}
          {canWrite && dests.length === 0 && note("No eligible same-team destinations were returned for this shift.", C.amber)}
        </div>
      )}

      {preview !== null && !saved && (
        <div style={{ display: "flex", flexDirection: "column", gap: 6, border: "1px solid " + C.strong, borderRadius: 12, padding: "10px 12px" }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>{"Reassign shift to " + preview.reqName + "?"}</div>
          {fact("From", preview.occ.assigneeName)}
          {fact("To", preview.reqName)}
          {fact("Date", dayLabel(preview.occ.workDate))}
          {fact("Job", preview.occ.jobName || r.job)}
          {fact("Shift", shiftWindow)}
          {fact("Pay code", preview.appliedPayCode + (preview.usesDefault ? " (destination default)" : " (kept)"))}
          {preview.payCodeNote ? <div style={{ fontSize: 11, color: C.mute }}>{preview.payCodeNote}</div> : null}
          {preview.conflicts.length > 0 ? (
            <div style={{ fontSize: 12, color: C.amber, border: "1px solid " + C.amber, borderRadius: 8, padding: "6px 8px" }}>
              {"Advisory conflict" + (preview.conflicts.length === 1 ? "" : "s") + " (" + preview.conflicts.length + "): " + preview.conflicts.map((c) => dayLabel(c.date) + " " + fmtUtcEt(c.startUtc) + "–" + fmtUtcEt(c.endUtc) + " {{TZ_ABBR}}").join(", ")}
            </div>
          ) : fact("Conflicts", "None")}
          {(preview.detach || preview.travel) && (
            <div style={{ fontSize: 11, color: C.mute }}>
              {[preview.detach ? "Detaches only this dated occurrence; future shifts in the series stay unchanged." : "", preview.travel ? "Timekeeping may reconcile generated travel." : ""].filter((x) => x).join(" ")}
            </div>
          )}
          <div style={{ fontSize: 12, color: C.mute }}>{confirmDesc}</div>
          {guardStop ? (
            <div><Button label="Acknowledge refreshed preview" onClick={() => { setGuardStop(false); setMsg(""); }} /></div>
          ) : (
            <ConfirmButton
              label={"Reassign to " + preview.reqName}
              title={"Reassign shift to " + preview.reqName + "?"}
              description={confirmDesc}
              intent="warning"
              confirmLabel="Reassign now"
              cancelLabel="Not yet"
              doneText="Reassigned"
              failedText="Not reassigned"
              presentation="dialog"
              onConfirm={save}
            />
          )}
          <div><Button label="Change destination" variant="quiet" onClick={() => setPreview(null)} /></div>
        </div>
      )}

      {saved ? note(saved, C.ok) : null}
      {msg ? note(msg, C.amber) : null}
    </div>
  );
}


function isStandInName(name: string): boolean {
  const n = (name || "").trim().toLowerCase();
  return !n || n === "unassigned" || n === "unfilled shift" || n.startsWith("*");
}

type OpenCard = { tc: string; emp: string; job: string; team: string; clockIn: string; kind: string; open: boolean };

function parseOpenCard(raw: unknown): OpenCard {
  const dt = dataOf(raw);
  const a = obj(dt.assignment || dt.timecard || dt);
  const emp = str(a.employeeName) || (str(a.employeeFirstName) + " " + str(a.employeeLastName)).trim() || str(obj(a.employee).name);
  const job = str(obj(a.job).displayName) || str(obj(a.job).name) || str(a.jobName);
  const team = str(a.teamName) || (arr(a.grantingTeams).length > 0 ? str(obj(arr(a.grantingTeams)[0]).teamName) : "");
  const clockIn = str(a.clockInDisplay);
  const clockOut = str(a.clockOutDisplay);
  const st = str(a.status).toLowerCase();
  const open = typeof a.open === "boolean" ? a.open : (clockIn.length > 0 && !clockOut && st !== "completed" && st !== "done");
  return { tc: str(a.timecardId) || str(dt.timecardId), emp, job, team, clockIn, kind: str(a.kind).toLowerCase(), open };
}

function ClockOutStep({ r, ctl, onBack }: { r: RowV; ctl: Ctl; onBack: () => void }) {
  const fix = r.fix as FixRef;
  const board = page.tools.shiftBoard.useMutation();
  const det = page.tools.shiftDetail.useMutation();
  const writer = page.tools.clockOut.useMutation();
  const [card, setCard] = useState<OpenCard | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [saved, setSaved] = useState("");
  const [msg, setMsg] = useState("");

  const load = async (knownTc?: string): Promise<OpenCard | null> => {
    try {
      let tc = knownTc || fix.tc;
      if (!tc) {
        const sbRaw = await board.mutateAsync({ selected_date: fix.date || todayRegional() });
        const sb = dataOf(sbRaw);
        const targetEmp = r.name.trim().toLowerCase();
        const targetJob = r.job.trim().toLowerCase();
        const cands: { tc: string; job: string }[] = [];
        for (const t of arr(sb.teams)) {
          for (const j of arr(obj(t).jobs)) {
            const jo = obj(obj(j).job);
            const jn = (str(jo.displayName) || str(jo.name)).trim().toLowerCase();
            for (const sh of arr(obj(j).shifts)) {
              for (const a of arr(obj(sh).assignments)) {
                const ao = obj(a);
                const full = (str(ao.employeeFirstName) + " " + str(ao.employeeLastName)).trim().toLowerCase();
                const isOn = (str(ao.clockInDisplay).length > 0 && !str(ao.clockOutDisplay)) || str(ao.status).toLowerCase() === "on_the_clock" || str(ao.status).toLowerCase() === "in_progress";
                if (!str(ao.timecardId) || !isOn || full !== targetEmp) continue;
                cands.push({ tc: str(ao.timecardId), job: jn });
              }
            }
          }
        }
        let matched = cands;
        if (matched.length > 1 && targetJob) {
          const byJob = matched.filter((c) => c.job === targetJob || c.job.indexOf(targetJob) >= 0 || targetJob.indexOf(c.job) >= 0);
          if (byJob.length > 0) matched = byJob;
        }
        if (matched.length === 0) { setMsg("No open on-the-clock timecard found for this employee (they may have already clocked out)."); return null; }
        if (matched.length > 1) { setMsg("Multiple open timecards found for this employee. Clock them out directly in Chronotek."); return null; }
        tc = matched[0].tc;
      }
      const dRaw = await det.mutateAsync({ timecard_id: tc });
      const parsed = parseOpenCard(dRaw);
      if (!parsed.tc) parsed.tc = tc;
      setCard(parsed);
      if (!parsed.open) setMsg("This employee has already clocked out in Chronotek.");
      else if (parsed.kind === "travel") setMsg("This is an open travel timecard. Assisted clock-out is only for work shifts.");
      return parsed;
    } catch (e) {
      setMsg(errText(errCode(e)));
      return null;
    }
  };

  useEffect(() => { load(); }, [fix.rowKey]);

  const save = async () => {
    if (!card) return;
    setMsg("");
    const freshRaw = await det.mutateAsync({ timecard_id: card.tc });
    const fresh = parseOpenCard(freshRaw);
    if (!fresh.tc) fresh.tc = card.tc;
    if (!fresh.open || fresh.kind === "travel") {
      setCard(fresh);
      setConfirming(false);
      setMsg(fresh.kind === "travel" ? "This is a travel timecard and cannot be clocked out here. Nothing was written." : "This employee already clocked out in Chronotek. Nothing was written.");
      return;
    }
    try {
      const out = await writer.mutateAsync({ timecard_id: fresh.tc });
      const odt = dataOf(out);
      const resSt = str(odt.status);
      if (resSt === "stale_state") {
        setConfirming(false);
        await load(fresh.tc);
        setMsg("This timecard changed in Chronotek before your clock-out landed. Review the refreshed state.");
        return;
      }
      if (resSt === "status_unknown") {
        setConfirming(false);
        await load(fresh.tc);
        setMsg("Outcome unknown from Chronotek. The timecard was re-read above; do not retry without checking.");
        return;
      }
      setConfirming(false);
      const co = str(odt.clockOutDisplay);
      setSaved("Clocked out " + (str(odt.employeeName) || r.name) + (co ? " at " + timeLabel(co) : " now") + ". Refreshing the dashboard.");
      ctl.afterFix(fix.rowKey, "onClock");
      setTimeout(onBack, 2500);
    } catch (e) {
      const c = errCode(e);
      if (c) { setMsg(errText(c)); if (c === "failed" || c === "unconfirmed") { setConfirming(false); await load(fresh.tc); } }
      throw e;
    }
  };

  const fact = (k: string, v: string) => (v ? <div key={k} style={{ display: "flex", gap: 8, fontSize: 12 }}><span style={{ color: C.mute, width: 96, flex: "none" }}>{k}</span><span>{v}</span></div> : null);
  const note = (t: string, c: string) => <div style={{ fontSize: 12, color: c, marginTop: 4 }}>{t}</div>;
  const canClockOut = card !== null && card.open && card.kind !== "travel" && !saved;
  const confirmDesc = "Clocks out " + r.name + " immediately at the current time in Chronotek. Can\u2019t be undone here; adjusting a clock-out time afterward requires a timecard correction.";

  return (
    <div style={{ padding: "8px 4px 16px", display: "flex", flexDirection: "column", gap: 8 }}>
      <div><Button label="Back" variant="quiet" onClick={onBack} /></div>
      <div>
        <div style={{ fontSize: 15, fontWeight: 700 }}>{"Clock out " + r.name}</div>
        <div style={{ fontSize: 12, color: C.mute }}>{(card ? card.job || r.job : r.job) + " · Assisted clock-out"}</div>
      </div>
      {card === null && !msg && note("Reading live open timecard from Chronotek…", C.mute)}

      {canClockOut && !confirming && card !== null && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 3, border: "1px solid " + C.line, borderRadius: 10, padding: "8px 10px" }}>
            {fact("Employee", card.emp || r.name)}
            {fact("Job", card.job || r.job)}
            {card.team ? fact("Team", card.team) : null}
            {card.clockIn ? fact("Clocked in", localLabel(card.clockIn)) : null}
            {fact("Clock-out time", "Current time (now)")}
          </div>
          <div style={{ fontSize: 12, color: C.mute }}>Assisted clock-out ends the open shift right now at the current time.</div>
          <div><Button label="Review and clock out" onClick={() => setConfirming(true)} /></div>
        </div>
      )}

      {canClockOut && confirming && card !== null && (
        <div style={{ display: "flex", flexDirection: "column", gap: 6, border: "1px solid " + C.strong, borderRadius: 12, padding: "10px 12px" }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>{"Clock out " + r.name + " now?"}</div>
          {fact("Employee", card.emp || r.name)}
          {fact("Job", card.job || r.job)}
          {card.clockIn ? fact("Clocked in", localLabel(card.clockIn)) : null}
          {fact("Action", "End open shift at current time")}
          <div style={{ fontSize: 12, color: C.mute }}>{confirmDesc}</div>
          <ConfirmButton
            label={"Clock out " + r.name + " now"}
            title={"Clock out " + r.name + " now?"}
            description={confirmDesc}
            intent="warning"
            confirmLabel="Clock out now"
            cancelLabel="Not yet"
            doneText="Clocked out"
            failedText="Not clocked out"
            presentation="dialog"
            onConfirm={save}
          />
          <div><Button label="Cancel" variant="quiet" onClick={() => setConfirming(false)} /></div>
        </div>
      )}

      {saved ? note(saved, C.ok) : null}
      {msg ? note(msg, C.amber) : null}
    </div>
  );
}

type MsgRecip = { id: string; name: string; label: string; isSup: boolean };

function defaultDraft(r: RowV, isSup: boolean): string {
  const dt = r.fix && r.fix.date ? dayLabel(r.fix.date) : "";
  const job = r.job ? " at " + r.job : "";
  const mode = r.fix ? r.fix.mode : "";
  if (mode === "bc") return isSup
    ? "Hi — could you follow up with " + r.name + " on their " + dt + " Break Compliance ledger and let me know once covered?"
    : "Hi " + r.name + " — could we connect briefly about your " + dt + " Break Compliance ledger?";
  if (mode === "clockout") return isSup
    ? "Hi — quick check-in on " + r.name + "\u2019s current shift" + job + ". Everything on track?"
    : "Hi " + r.name + " — quick check-in on your current shift" + job + ". Everything going okay?";
  if (mode === "reassign") return isSup
    ? "Hi — checking on coverage for " + r.name + "\u2019s " + dt + " shift" + job + "."
    : "Hi " + r.name + " — checking in on your " + dt + " shift" + job + ".";
  const what = r.what === "GPS / location" ? "GPS / Location alert" : r.what.toLowerCase();
  return isSup
    ? "Hi — could you check in with " + r.name + " regarding the " + what + (dt ? " on " + dt : "") + job + "?"
    : "Hi " + r.name + " — quick follow-up on the " + what + (dt ? " on " + dt : "") + job + ".";
}

function MessageStep({ r, onBack }: { r: RowV; onBack: () => void }) {
  const msgReader = page.tools.msgRead.useMutation();
  const mgrReader = page.tools.empMgrs.useMutation();
  const sender = page.tools.msgSend.useMutation();
  const [recips, setRecips] = useState<MsgRecip[]>([]);
  const [pick, setPick] = useState("");
  const [text, setText] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [noSups, setNoSups] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [saved, setSaved] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (isStandInName(r.name)) { setMsg("Stand-in shifts cannot be messaged."); setLoaded(true); return; }
        const dRaw = await msgReader.mutateAsync({ view: "destinations", request: { destination_type: "employee" } });
        const dMap: Record<string, string> = {};
        const nameToId: Record<string, string> = {};
        for (const item of arr(dataOf(dRaw).destinations)) {
          const dest = obj(obj(item).destination);
          const id = str(dest.id), nm = str(dest.name);
          if (id && nm && !isStandInName(nm)) { dMap[id] = nm; nameToId[nm.trim().toLowerCase()] = id; }
        }
        const empId = nameToId[r.name.trim().toLowerCase()] || "";
        const list: MsgRecip[] = [];
        const seen: Record<string, { name: string; teams: string[] }> = {};
        if (empId) {
          try {
            const mRaw = await mgrReader.mutateAsync({ employee_id: empId });
            for (const tm of arr(dataOf(mRaw).teams)) {
              const tName = str(obj(tm).teamName);
              for (const mg of arr(obj(tm).managers)) {
                const mgo = obj(mg);
                const mid = str(mgo.employeeId);
                if (!mid || !dMap[mid] || mid === empId) continue;
                const mName = dMap[mid] || (str(mgo.firstName) + " " + str(mgo.lastName)).trim();
                if (isStandInName(mName)) continue;
                if (!seen[mid]) seen[mid] = { name: mName, teams: [] };
                if (tName && seen[mid].teams.indexOf(tName) < 0) seen[mid].teams.push(tName);
              }
            }
          } catch (_) { /* fall back to employee destination if managers unavailable */ }
        }
        for (const mid of Object.keys(seen)) {
          const info = seen[mid];
          list.push({ id: mid, name: info.name, label: info.name + " · Supervisor" + (info.teams.length > 0 ? " (" + info.teams.join(", ") + ")" : ""), isSup: true });
        }
        const hasSup = list.length > 0;
        if (empId && dMap[empId]) {
          list.push({ id: empId, name: dMap[empId], label: dMap[empId] + " · Direct to employee" + (hasSup ? " (explicit choice)" : ""), isSup: false });
        }
        if (!active) return;
        setRecips(list);
        setNoSups(!hasSup);
        if (list.length === 0) {
          setMsg("No messaging-eligible supervisor or employee destination found in Chronotek for " + r.name + ".");
        } else {
          setPick(list[0].id);
          setText(defaultDraft(r, list[0].isSup));
        }
        setLoaded(true);
      } catch (e) {
        if (!active) return;
        setMsg(errText(errCode(e)));
        setLoaded(true);
      }
    })();
    return () => { active = false; };
  }, [r.name, r.when]);

  const sel = recips.find((x) => x.id === pick) || null;
  const trimmed = text.trim();
  const overLimit = text.length > 420;

  const openPreview = () => {
    if (!sel) return;
    if (trimmed.length === 0) { setMsg("Enter a message before previewing."); return; }
    if (overLimit) { setMsg("Messages are capped at 420 characters."); return; }
    setMsg("");
    setConfirming(true);
  };

  const send = async () => {
    if (!sel) return;
    setMsg("");
    const freshRaw = await msgReader.mutateAsync({ view: "destinations", request: { destination_type: "employee" } });
    const eligible = arr(dataOf(freshRaw).destinations).some((item) => str(obj(obj(item).destination).id) === sel.id);
    if (!eligible) {
      setConfirming(false);
      setMsg(sel.name + " is no longer an eligible messaging recipient in Chronotek. Nothing was sent.");
      return;
    }
    try {
      const out = await sender.mutateAsync({ destination_type: "employee", destination_id: sel.id, message_text: trimmed, required_read: false });
      const resSt = str(dataOf(out).status);
      if (resSt === "status_unknown") {
        setConfirming(false);
        setMsg("Outcome unknown from Chronotek. Check messaging history before sending again.");
        return;
      }
      setConfirming(false);
      setSaved("Message sent to " + sel.name + ".");
      setTimeout(onBack, 2500);
    } catch (e) {
      const c = errCode(e);
      if (c) { setMsg(errText(c)); setConfirming(false); }
      throw e;
    }
  };

  const fact = (k: string, v: string) => (v ? <div key={k} style={{ display: "flex", gap: 8, fontSize: 12 }}><span style={{ color: C.mute, width: 92, flex: "none" }}>{k}</span><span>{v}</span></div> : null);
  const note = (t: string, c: string) => <div style={{ fontSize: 12, color: c, marginTop: 4 }}>{t}</div>;
  const confirmDesc = sel ? "Sends this Chronotek message immediately to " + sel.name + ". Can\u2019t be unsent once delivered." : "";

  return (
    <div style={{ padding: "8px 4px 16px", display: "flex", flexDirection: "column", gap: 8 }}>
      <div><Button label="Back" variant="quiet" onClick={onBack} /></div>
      <div>
        <div style={{ fontSize: 15, fontWeight: 700 }}>{"Message about " + r.name}</div>
        <div style={{ fontSize: 12, color: C.mute }}>{(r.what === "GPS / location" ? "GPS / Location" : r.what) + (r.job ? " · " + r.job : "")}</div>
      </div>
      {!loaded && !msg && note("Loading eligible supervisors and messaging destinations…", C.mute)}

      {loaded && recips.length > 0 && !confirming && !saved && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <Select
            label="Recipient (supervisor first)"
            value={pick}
            onChange={(v: string) => {
              setPick(v);
              const next = recips.find((x) => x.id === v);
              if (next && (!sel || next.isSup !== sel.isSup)) setText(defaultDraft(r, next.isSup));
              setMsg("");
            }}
            options={recips.map((x) => ({ value: x.id, label: x.label }))}
          />
          {noSups && <div style={{ fontSize: 11, color: C.mute }}>No eligible supervisor found on this employee\u2019s teams; direct employee messaging is shown.</div>}
          <Input label={"Message text (" + text.length + " / 420)"} value={text} onChange={(v: string) => setText(v)} placeholder="Write a short, plain note (max 420 chars)" />
          <div style={{ fontSize: 11, color: overLimit ? C.red : C.mute }}>{overLimit ? "Over the 420-character limit." : "Ordinary direct message, no attachments. Nothing sends until you confirm."}</div>
          <div><Button label="Preview message" onClick={openPreview} disabled={overLimit || trimmed.length === 0} /></div>
        </div>
      )}

      {confirming && sel !== null && !saved && (
        <div style={{ display: "flex", flexDirection: "column", gap: 6, border: "1px solid " + C.strong, borderRadius: 12, padding: "10px 12px" }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>{"Send message to " + sel.name + "?"}</div>
          {fact("Recipient", sel.label)}
          {fact("Delivery", "Ordinary direct message · no attachment")}
          {fact("Length", trimmed.length + " / 420 characters")}
          <div style={{ fontSize: 12, background: C.fill, border: "1px solid " + C.line, borderRadius: 8, padding: "8px 10px", whiteSpace: "pre-wrap" }}>{trimmed}</div>
          <div style={{ fontSize: 12, color: C.mute }}>{confirmDesc}</div>
          <ConfirmButton
            label={"Send to " + sel.name}
            title={"Send message to " + sel.name + "?"}
            description={confirmDesc}
            intent="warning"
            confirmLabel="Send now"
            cancelLabel="Not yet"
            doneText="Sent"
            failedText="Not sent"
            presentation="dialog"
            onConfirm={send}
          />
          <div><Button label="Edit message" variant="quiet" onClick={() => setConfirming(false)} /></div>
        </div>
      )}

      {saved ? note(saved, C.ok) : null}
      {msg ? note(msg, C.amber) : null}
    </div>
  );
}

type GpsLoc = { customerId: string; customerName: string; jobsiteId: string; name: string; address: string; threshold: number; minMeters: number; canUpdate: boolean; restriction: string; sharedEffect: string };

function parseGpsLoc(raw: unknown): GpsLoc {
  const o = obj(raw);
  const c = obj(o.constraints);
  return {
    customerId: str(o.customerId),
    customerName: str(o.customerName),
    jobsiteId: str(o.jobsiteId),
    name: str(o.name),
    address: str(o.address),
    threshold: num(o.thresholdMeters) || 0,
    minMeters: num(c.minimumMeters) || 0,
    canUpdate: o.canUpdate === true,
    restriction: str(o.updateRestriction),
    sharedEffect: str(o.sharedLocationEffect),
  };
}

function GpsTuneStep({ r, ctl, onBack }: { r: RowV; ctl: Ctl; onBack: () => void }) {
  const reader = page.tools.gpsRead.useMutation();
  const writer = page.tools.gpsWrite.useMutation();
  const [locs, setLocs] = useState<GpsLoc[]>([]);
  const [pick, setPick] = useState("");
  const [val, setVal] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [saved, setSaved] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const q1 = (r.job || "").split(":")[0].trim();
        let raw = await reader.mutateAsync({ search: q1 || null, page_size: 20 });
        let list = arr(dataOf(raw).locations).map(parseGpsLoc).filter((x) => x.customerId && x.jobsiteId);
        if (list.length === 0 && q1.indexOf("-") > 0) {
          const q2 = q1.split("-")[0].trim();
          if (q2) {
            raw = await reader.mutateAsync({ search: q2, page_size: 20 });
            list = arr(dataOf(raw).locations).map(parseGpsLoc).filter((x) => x.customerId && x.jobsiteId);
          }
        }
        if (!active) return;
        setLocs(list);
        if (list.length === 0) {
          setMsg("No matching location GPS threshold found for " + (r.job || "this job") + ". Adjust it directly in Chronotek.");
        } else {
          setPick(list[0].customerId + "|" + list[0].jobsiteId);
          setVal(String(list[0].threshold));
        }
        setLoaded(true);
      } catch (e) {
        if (!active) return;
        setMsg(errText(errCode(e)));
        setLoaded(true);
      }
    })();
    return () => { active = false; };
  }, [r.job]);

  const sel = locs.find((x) => x.customerId + "|" + x.jobsiteId === pick) || null;
  const parsedVal = Number(val.trim());
  const isInt = /^\d+$/.test(val.trim());
  const validVal = sel !== null && isInt && parsedVal >= sel.minMeters && parsedVal !== sel.threshold;

  const openPreview = () => {
    if (!sel || !sel.canUpdate) return;
    if (!isInt || parsedVal < sel.minMeters) { setMsg("Enter a whole number of meters at least " + sel.minMeters + " m."); return; }
    if (parsedVal === sel.threshold) { setMsg("Enter a different threshold than the current " + sel.threshold + " m."); return; }
    setMsg("");
    setConfirming(true);
  };

  const save = async () => {
    if (!sel) return;
    setMsg("");
    const freshRaw = await reader.mutateAsync({ customer_id: sel.customerId, jobsite_id: sel.jobsiteId, page_size: 5 });
    const freshList = arr(dataOf(freshRaw).locations).map(parseGpsLoc);
    const fresh = freshList.find((x) => x.customerId === sel.customerId && x.jobsiteId === sel.jobsiteId) || freshList[0];
    if (!fresh || !fresh.canUpdate || fresh.threshold !== sel.threshold) {
      if (fresh) {
        setLocs((prev) => prev.map((x) => (x.customerId === fresh.customerId && x.jobsiteId === fresh.jobsiteId ? fresh : x)));
        setVal(String(fresh.threshold));
      }
      setConfirming(false);
      setMsg(!fresh ? "Could not re-read this location in Chronotek. Nothing was written." : !fresh.canUpdate ? (fresh.restriction || "This location can no longer be updated.") : "The GPS threshold changed in Chronotek since you opened it (now " + fresh.threshold + " m). Review and confirm again.");
      return;
    }
    try {
      const out = await writer.mutateAsync({ customer_id: fresh.customerId, jobsite_id: fresh.jobsiteId, threshold_meters: parsedVal });
      const odt = dataOf(out);
      const resSt = str(odt.status);
      if (resSt === "stale_state" || resSt === "status_unknown") {
        setConfirming(false);
        setMsg(resSt === "stale_state" ? "This location changed before your update landed. Re-open to check current value." : "Outcome unknown from Chronotek. Re-read the location before retrying.");
        return;
      }
      setConfirming(false);
      setSaved("Updated GPS accuracy threshold for " + (fresh.name || fresh.customerName) + " from " + fresh.threshold + " m to " + parsedVal + " m.");
      ctl.afterFix("", "gps");
      setTimeout(onBack, 2500);
    } catch (e) {
      const c = errCode(e);
      if (c) { setMsg(errText(c)); setConfirming(false); }
      throw e;
    }
  };

  const fact = (k: string, v: string) => (v ? <div key={k} style={{ display: "flex", gap: 8, fontSize: 12 }}><span style={{ color: C.mute, width: 108, flex: "none" }}>{k}</span><span>{v}</span></div> : null);
  const note = (t: string, c: string) => <div style={{ fontSize: 12, color: c, marginTop: 4 }}>{t}</div>;
  const confirmDesc = sel ? "Changes the GPS accuracy threshold for all jobs at " + (sel.customerName ? sel.customerName + " · " : "") + sel.name + " from " + sel.threshold + " m to " + parsedVal + " m. Affects future punches only; past alerts do not change. Can\u2019t be undone here." : "";

  return (
    <div style={{ padding: "8px 4px 16px", display: "flex", flexDirection: "column", gap: 8 }}>
      <div><Button label="Back" variant="quiet" onClick={onBack} /></div>
      <div>
        <div style={{ fontSize: 15, fontWeight: 700 }}>Location GPS accuracy threshold</div>
        <div style={{ fontSize: 12, color: C.mute }}>{r.job || r.name}</div>
      </div>
      {!loaded && !msg && note("Reading live GPS threshold settings from Chronotek…", C.mute)}

      {loaded && sel !== null && !confirming && !saved && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {locs.length > 1 && (
            <Select
              label="Location"
              value={pick}
              onChange={(v: string) => {
                setPick(v);
                const next = locs.find((x) => x.customerId + "|" + x.jobsiteId === v);
                if (next) setVal(String(next.threshold));
                setMsg("");
              }}
              options={locs.map((x) => ({ value: x.customerId + "|" + x.jobsiteId, label: (x.customerName ? x.customerName + " · " : "") + (x.name || "Location") + " (" + x.threshold + " m)" }))}
            />
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 3, border: "1px solid " + C.line, borderRadius: 10, padding: "8px 10px" }}>
            {fact("Location", (sel.customerName ? sel.customerName + " · " : "") + sel.name)}
            {fact("Current threshold", sel.threshold + " meters")}
            {fact("Minimum allowed", sel.minMeters + " meters (integer only)")}
          </div>
          <div style={{ fontSize: 11, color: C.mute }}>Sets required phone GPS fix accuracy (not the geofence radius). Applies to every job sharing this location for future punches only.</div>
          {!sel.canUpdate && note(sel.restriction || "This location\u2019s GPS threshold cannot be updated right now.", C.amber)}
          {sel.canUpdate && (
            <>
              <Input label={"Proposed threshold in meters (min " + sel.minMeters + ")"} value={val} onChange={(v: string) => setVal(v)} placeholder={String(sel.threshold)} />
              <div><Button label="Preview threshold change" onClick={openPreview} disabled={!validVal} /></div>
            </>
          )}
        </div>
      )}

      {confirming && sel !== null && !saved && (
        <div style={{ display: "flex", flexDirection: "column", gap: 6, border: "1px solid " + C.strong, borderRadius: 12, padding: "10px 12px" }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>Update GPS accuracy threshold?</div>
          {fact("Location", (sel.customerName ? sel.customerName + " · " : "") + sel.name)}
          {fact("Current", sel.threshold + " meters")}
          {fact("Proposed", parsedVal + " meters")}
          {fact("Scope", "All jobs at this location · future punches only")}
          <div style={{ fontSize: 12, color: C.mute }}>{confirmDesc}</div>
          <ConfirmButton
            label={"Set threshold to " + parsedVal + " m"}
            title="Update GPS accuracy threshold?"
            description={confirmDesc}
            intent="warning"
            confirmLabel="Save threshold"
            cancelLabel="Not yet"
            doneText="Saved"
            failedText="Not saved"
            presentation="dialog"
            onConfirm={save}
          />
          <div><Button label="Change" variant="quiet" onClick={() => setConfirming(false)} /></div>
        </div>
      )}

      {saved ? note(saved, C.ok) : null}
      {msg ? note(msg, C.amber) : null}
    </div>
  );
}

type TripInfo = {
  templateId: string; fromJobId: string; toJobId: string; fromName: string; toName: string;
  autoEnabled: boolean; maxMin: number | null; maxMiles: number | null;
  estMin: number | null; estMiles: number | null; estStatus: string; bufferMin: number;
  canManage: boolean; restriction: string; lastChanged: string;
};

function parseTrip(raw: unknown): TripInfo {
  const dt = dataOf(raw);
  const f = obj(dt.from), t = obj(dt.to), def = obj(dt.defaults), ge = obj(dt.googleEstimate);
  return {
    templateId: str(dt.templateId),
    fromJobId: str(f.jobId),
    toJobId: str(t.jobId),
    fromName: str(f.jobName) || str(f.locationName),
    toName: str(t.jobName) || str(t.locationName),
    autoEnabled: def.autoApprovalEnabled === true,
    maxMin: num(def.maximumTimeMinutes),
    maxMiles: num(def.maximumMileage),
    estMin: num(ge.timeMinutes),
    estMiles: num(ge.mileage),
    estStatus: str(ge.status),
    bufferMin: num(dt.autoApprovalBufferMinutes) || 0,
    canManage: dt.canManage === true,
    restriction: str(dt.manageRestriction),
    lastChanged: str(dt.lastChangedDate),
  };
}

function TripTuneStep({ r, ctl, onBack }: { r: RowV; ctl: Ctl; onBack: () => void }) {
  const fix = r.fix as FixRef;
  const infReader = page.tools.infRead.useMutation();
  const reader = page.tools.tripRead.useMutation();
  const writer = page.tools.tripWrite.useMutation();
  const [trip, setTrip] = useState<TripInfo | null>(null);
  const [autoOn, setAutoOn] = useState(true);
  const [calcMode, setCalcMode] = useState<"explicit" | "estimate_plus_buffer">("explicit");
  const [minStr, setMinStr] = useState("");
  const [milesStr, setMilesStr] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [saved, setSaved] = useState("");
  const [msg, setMsg] = useState("");

  const applyTrip = (t: TripInfo) => {
    setTrip(t);
    setAutoOn(t.autoEnabled);
    setMinStr(t.maxMin !== null ? String(t.maxMin) : t.estMin !== null ? String(t.estMin + t.bufferMin) : "");
    setMilesStr(t.maxMiles !== null ? String(round1(t.maxMiles)) : t.estMiles !== null ? String(round1(t.estMiles)) : "");
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        let tc = fix.tc;
        if (!tc) {
          const listRaw = await infReader.mutateAsync({ view: "list", request: { start_date: fix.date, end_date: fix.date, category: "travel", status: "unresolved" } });
          const items = arr(dataOf(listRaw).items).map(obj);
          const empL = r.name.trim().toLowerCase();
          const matched = items.filter((x) => (str(obj(x.employee).name) || str(x.employeeName)).trim().toLowerCase() === empL);
          if (matched.length !== 1) { setMsg(matched.length === 0 ? "No matching travel record found in Chronotek." : "Multiple matching travel records found. Open this route in Chronotek."); return; }
          tc = str(matched[0].timecardId);
        }
        const detRaw = await infReader.mutateAsync({ view: "detail", request: { timecard_id: tc, work_date: fix.date } });
        const tr = obj(dataOf(detRaw).travel);
        if (tr.durationOnly === true) { setMsg("Duration-only travel has no directional route setting in Chronotek."); return; }
        const tplId = str(tr.settingsTemplateId);
        const fId = str(obj(tr.settingsFromJob).id);
        const tId = str(obj(tr.settingsToJob).id);
        if (!tplId && (!fId || !tId)) { setMsg("Chronotek did not return a directional route for this travel timecard."); return; }
        const sRaw = await reader.mutateAsync(tplId ? { template_id: tplId } : { from_job_id: fId, to_job_id: tId });
        if (!active) return;
        applyTrip(parseTrip(sRaw));
      } catch (e) {
        if (!active) return;
        setMsg(errText(errCode(e)));
      }
    })();
    return () => { active = false; };
  }, [fix.rowKey]);

  const hasEst = trip !== null && trip.estMin !== null && trip.estMiles !== null;
  const minVal = Number(minStr.trim());
  const milesVal = Number(milesStr.trim());
  const explicitOk = !isNaN(minVal) && minVal > 0 && !isNaN(milesVal) && milesVal >= 0;
  const propMin = calcMode === "estimate_plus_buffer" && trip && trip.estMin !== null ? trip.estMin + trip.bufferMin : Math.round(minVal);
  const propMiles = calcMode === "estimate_plus_buffer" && trip && trip.estMiles !== null ? round2(trip.estMiles) : round2(milesVal);

  const openPreview = () => {
    if (!trip || !trip.canManage) return;
    if (calcMode === "explicit" && !explicitOk) { setMsg("Enter valid maximum minutes (> 0) and mileage (>= 0)."); return; }
    if (calcMode === "estimate_plus_buffer" && !hasEst) { setMsg("No stored Google estimate is available on this route; use explicit maximums."); return; }
    setMsg("");
    setConfirming(true);
  };

  const save = async () => {
    if (!trip) return;
    setMsg("");
    const query: { [k: string]: string | null } = trip.templateId ? { template_id: trip.templateId, from_job_id: null, to_job_id: null } : { template_id: null, from_job_id: trip.fromJobId, to_job_id: trip.toJobId };
    const freshRaw = await reader.mutateAsync(query);
    const fresh = parseTrip(freshRaw);
    const same = fresh.canManage === trip.canManage && fresh.lastChanged === trip.lastChanged && fresh.autoEnabled === trip.autoEnabled && fresh.maxMin === trip.maxMin && fresh.maxMiles === trip.maxMiles;
    if (!fresh.canManage || !same) {
      applyTrip(fresh);
      setConfirming(false);
      setMsg(!fresh.canManage ? (fresh.restriction || "This route can no longer be managed.") : "This route\u2019s settings changed in Chronotek since you opened it. Review the refreshed values and confirm again.");
      return;
    }
    try {
      const payload = calcMode === "estimate_plus_buffer"
        ? { operation: "update_defaults", ...query, confirmed: true, auto_approval_enabled: autoOn, calculation_mode: "estimate_plus_buffer" }
        : { operation: "update_defaults", ...query, confirmed: true, auto_approval_enabled: autoOn, calculation_mode: "explicit", maximum_time_minutes: propMin, maximum_mileage: propMiles };
      const out = await writer.mutateAsync(payload);
      const resSt = str(dataOf(out).status);
      if (resSt === "stale_state" || resSt === "status_unknown") {
        setConfirming(false);
        const reRaw = await reader.mutateAsync(query);
        applyTrip(parseTrip(reRaw));
        setMsg(resSt === "stale_state" ? "This route changed before your save landed. Review the refreshed values." : "Outcome unknown from Chronotek. The route was re-read above; do not retry without checking.");
        return;
      }
      setConfirming(false);
      setSaved("Updated travel route defaults (" + (autoOn ? "auto-approval on, " : "auto-approval off, ") + propMin + " min · " + round1(propMiles) + " mi).");
      ctl.afterFix("", "travel");
      setTimeout(onBack, 2500);
    } catch (e) {
      const c = errCode(e);
      if (c) { setMsg(errText(c)); setConfirming(false); }
      throw e;
    }
  };

  const fact = (k: string, v: string) => (v ? <div key={k} style={{ display: "flex", gap: 8, fontSize: 12 }}><span style={{ color: C.mute, width: 112, flex: "none" }}>{k}</span><span>{v}</span></div> : null);
  const note = (t: string, c: string) => <div style={{ fontSize: 12, color: c, marginTop: 4 }}>{t}</div>;
  const routeLabel = trip ? (trip.fromName + " → " + trip.toName) : (r.job || "Travel route");
  const confirmDesc = "Updates auto-approval defaults for future trips on " + routeLabel + " only (reverse route is separate). Historical trips and timecards will not change, and the stored Google estimate is not refreshed. Can\u2019t be undone here.";

  return (
    <div style={{ padding: "8px 4px 16px", display: "flex", flexDirection: "column", gap: 8 }}>
      <div><Button label="Back" variant="quiet" onClick={onBack} /></div>
      <div>
        <div style={{ fontSize: 15, fontWeight: 700 }}>Travel route defaults</div>
        <div style={{ fontSize: 12, color: C.mute }}>{routeLabel}</div>
      </div>
      {trip === null && !msg && note("Reading directional route defaults from Chronotek…", C.mute)}

      {trip !== null && !confirming && !saved && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 3, border: "1px solid " + C.line, borderRadius: 10, padding: "8px 10px" }}>
            {fact("Route (directional)", routeLabel)}
            {fact("Current defaults", (trip.autoEnabled ? "Auto-approval On" : "Auto-approval Off") + (trip.maxMin !== null ? " · " + trip.maxMin + " min" : "") + (trip.maxMiles !== null ? " · " + round1(trip.maxMiles) + " mi" : ""))}
            {fact("Stored Google est.", hasEst ? trip.estMin + " min · " + round1(trip.estMiles as number) + " mi (stored snapshot)" : "None stored")}
            {fact("Regional buffer", "+" + trip.bufferMin + " min (minutes only; no mileage padding)")}
          </div>
          {!trip.canManage && note(trip.restriction || "This route\u2019s defaults cannot be edited right now.", C.amber)}
          {trip.canManage && (
            <>
              <Toggle label="Auto-approval enabled for this directional route" value={autoOn} onChange={(v: boolean) => setAutoOn(v)} />
              <Select
                label="Limit calculation mode"
                value={calcMode}
                onChange={(v: string) => setCalcMode(v as "explicit" | "estimate_plus_buffer")}
                options={hasEst ? [
                  { value: "explicit", label: "Explicit maximums" },
                  { value: "estimate_plus_buffer", label: "Stored Google estimate + buffer (" + ((trip.estMin as number) + trip.bufferMin) + " min · " + round1(trip.estMiles as number) + " mi)" },
                ] : [{ value: "explicit", label: "Explicit maximums" }]}
              />
              {calcMode === "explicit" && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <Input label="Max paid minutes" value={minStr} onChange={(v: string) => setMinStr(v)} placeholder="e.g. 25" />
                  <Input label="Max mileage" value={milesStr} onChange={(v: string) => setMilesStr(v)} placeholder="e.g. 12.5" />
                </div>
              )}
              <div style={{ fontSize: 11, color: C.mute }}>Applies only to future trips on this directional route; historical trips and timecards won\u2019t change.</div>
              <div><Button label="Preview route update" onClick={openPreview} /></div>
            </>
          )}
        </div>
      )}

      {trip !== null && confirming && !saved && (
        <div style={{ display: "flex", flexDirection: "column", gap: 6, border: "1px solid " + C.strong, borderRadius: 12, padding: "10px 12px" }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>Update travel route defaults?</div>
          {fact("Route", routeLabel)}
          {fact("Current", (trip.autoEnabled ? "On" : "Off") + (trip.maxMin !== null ? " · " + trip.maxMin + " min" : "") + (trip.maxMiles !== null ? " · " + round1(trip.maxMiles) + " mi" : ""))}
          {fact("Proposed", (autoOn ? "On" : "Off") + " · " + propMin + " min · " + round1(propMiles) + " mi" + (calcMode === "estimate_plus_buffer" ? " (est. + buffer)" : " (explicit)"))}
          {fact("Scope", "Future trips on this directional route only")}
          <div style={{ fontSize: 12, color: C.mute }}>{confirmDesc}</div>
          <ConfirmButton
            label="Save route defaults"
            title="Update travel route defaults?"
            description={confirmDesc}
            intent="warning"
            confirmLabel="Save defaults"
            cancelLabel="Not yet"
            doneText="Saved"
            failedText="Not saved"
            presentation="dialog"
            onConfirm={save}
          />
          <div><Button label="Change" variant="quiet" onClick={() => setConfirming(false)} /></div>
        </div>
      )}

      {saved ? note(saved, C.ok) : null}
      {msg ? note(msg, C.amber) : null}
    </div>
  );
}

function bcRank(r: RowV): number {
  const s = r.status.toLowerCase();
  if (s.indexOf("employee") >= 0 || s.indexOf("action") >= 0 || s.indexOf("pending") >= 0) return 0;
  if (s.indexOf("review") >= 0) return 1;
  return 2;
}

function Detail({ d, panel, ctl, onClose }: { d: Data; panel: PanelT; ctl: Ctl; onClose: () => void }) {
  const D = detailsOf(d);
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const [fixing, setFixing] = useState<RowV | null>(null);
  const [subAct, setSubAct] = useState<{ r: RowV; mode: "msg" | "gpstune" | "triptune" } | null>(null);
  const measure = () => {
    const el = ref.current;
    if (el) setMore(el.scrollTop + el.clientHeight < el.scrollHeight - 6);
  };
  useEffect(() => {
    measure();
    const t = setTimeout(measure, 80);
    return () => clearTimeout(t);
  }, [panel, fixing, subAct]);
  const allRows: RowV[] = panel.picker ? [] : panel.idx.map((i) => D.events[i]).filter((e) => e !== undefined).map((e) => toRow(e, D));
  const rowsRaw: RowV[] = allRows.filter((r) => !(r.fix && ctl.resolved.indexOf(r.fix.rowKey) >= 0));
  const rows: RowV[] = rowsRaw.length > 1 && rowsRaw.every((r) => r.fix && r.fix.mode === "bc")
    ? rowsRaw.slice().sort((a, b) => bcRank(a) - bcRank(b) || (a.fix ? a.fix.date : "").localeCompare(b.fix ? b.fix.date : ""))
    : rowsRaw;
  const gone = allRows.length - rows.length;
  const tmx = /(\d{1,2}:\d{2} [AP]M)/.exec(D.asOf);
  const sub = (gone > 0 ? Math.max(0, panel.total - gone) + (panel.total - gone === 1 ? " item" : " items") + " · times {{TZ_ABBR}}" : panel.sub) + (usingFallback(d) ? " · Showing saved detail from " + (tmx ? tmx[1] : D.asOf) : "") + (ctl.updating ? " · Updating" : "");
  return (
    <div onClick={onClose} style={MOBILE ? { position: "fixed", inset: 0, top: 0, left: 0, right: 0, bottom: 0, padding: 12, boxSizing: "border-box", background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 } : { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
      <div onClick={(ev: { stopPropagation: () => void }) => ev.stopPropagation()} style={{ width: MOBILE ? "100%" : "min(560px, 94%)", maxWidth: MOBILE ? 560 : undefined, maxHeight: MOBILE ? "100%" : "86%", background: C.tile, border: "1px solid " + C.strong, borderRadius: 16, display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 12px 40px rgba(0,0,0,0.5)", color: C.text, fontFamily: "inherit" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "10px 8px 6px 16px", borderBottom: "1px solid " + C.line }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 16, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{panel.title}</div>
            <div style={{ fontSize: 12, color: C.mute }}>{sub}</div>
          </div>
          <div role="button" aria-label="Close" onClick={onClose} style={{ width: 44, height: 44, borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: 22, color: C.mute, flex: "none" }}>×</div>
        </div>
        <div style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
          <div ref={ref} onScroll={measure} style={{ overflowY: "auto", padding: "0 12px 28px", flex: 1, minHeight: 0 }}>
            {subAct !== null ? (
              subAct.mode === "msg" ? (
                <MessageStep r={subAct.r} onBack={() => setSubAct(null)} />
              ) : subAct.mode === "gpstune" ? (
                <GpsTuneStep r={subAct.r} ctl={ctl} onBack={() => setSubAct(null)} />
              ) : (
                <TripTuneStep r={subAct.r} ctl={ctl} onBack={() => setSubAct(null)} />
              )
            ) : fixing !== null ? (
              fixing.fix && fixing.fix.mode === "bc" ? (
                <BcStep r={fixing} ctl={ctl} onBack={() => setFixing(null)} />
              ) : fixing.fix && fixing.fix.mode === "reassign" ? (
                <ReassignStep r={fixing} ctl={ctl} onBack={() => setFixing(null)} />
              ) : fixing.fix && fixing.fix.mode === "clockout" ? (
                <ClockOutStep r={fixing} ctl={ctl} onBack={() => setFixing(null)} />
              ) : (
                <ResolveStep r={fixing} ctl={ctl} onBack={() => setFixing(null)} />
              )
            ) : (
              <div>
                {panel.picker && panel.picker.map((p, i) => (
                  <div key={i} role="button" onClick={() => ctl.open(p.title, p.g, p.extra)} style={{ minHeight: 52, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "0 6px", borderBottom: "1px solid " + C.line, cursor: "pointer" }}>
                    <span style={{ fontSize: 14 }}>{p.title}</span>
                    <span style={{ fontSize: 18, fontWeight: 700 }}>{p.count + "  ›"}</span>
                  </div>
                ))}
                {rows.map((r, i) => <RowCard key={i} r={r} onResolve={(x: RowV) => setFixing(x)} onSub={(x: RowV, m: "msg" | "gpstune" | "triptune") => setSubAct({ r: x, mode: m })} />)}
                {!panel.picker && rows.length === 0 && <div style={{ padding: 20, color: C.mute, fontSize: 13 }}>No events to show for this item.</div>}
              </div>
            )}
          </div>
          {more && (
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 56, pointerEvents: "none", background: "linear-gradient(to bottom, rgba(0,0,0,0), " + C.tile + " 85%)", display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: 6 }}>
              <span style={{ fontSize: 11, color: C.mute }}>Scroll for more ↓</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Preview({ d, hov }: { d: Data; hov: PanelT }) {
  const D = detailsOf(d);
  const names = hov.idx.map((i) => D.events[i]).filter((e) => e !== undefined).map((e) => (hasN(e.emp) && e.emp !== undefined ? D.people[e.emp].name : "")).filter((x) => x.length > 0);
  const uniq = names.filter((x, i, a) => a.indexOf(x) === i).slice(0, 2);
  const low = (hov.row === undefined ? 0 : hov.row) >= 3;
  const top = low ? 218 : 398;
  return (
    <div style={{ position: "absolute", left: 375, top: top, width: 202, background: C.tile, border: "1px solid " + C.strong, borderRadius: 8, padding: "4px 8px", pointerEvents: "none", zIndex: 10, boxShadow: "0 6px 18px rgba(0,0,0,0.45)" }}>
      <div style={{ fontSize: 11, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{uniq.join(", ") + (hov.total > uniq.length ? " +" + (hov.total - uniq.length) : "")}</div>
      <div style={{ fontSize: 10, color: C.mute }}>{"Click to open (" + hov.total + ")"}</div>
    </div>
  );
}

function board(d: Data, refresh: ReactNode, mobile: boolean, ctl: Ctl) {
  const D = detailsOf(d);
  const kp = (k: string, title: string): (() => void) | undefined => (pickG(D.kpi, k) ? () => ctl.open(title, pickG(D.kpi, k)) : undefined);
  const H = d.headline;
  const J = d.coverage.jobs;
  const tot = (k: "onClock" | "done" | "awaiting" | "pastEnd" | "upcoming" | "anyTime"): number => J.reduce((s, j) => s + j[k], 0);
  const started = tot("onClock") + tot("done");
  const due = started + tot("awaiting") + tot("pastEnd");
  const covPct = due > 0 ? (started / due) * 100 : 0;
  const ledgers = d.breakCompliance.periods.reduce((s, p) => s + p.ledgers, 0);
  const fin = d.breakCompliance.periods.reduce((s, p) => s + p.finalized, 0);
  const finPct = ledgers > 0 ? (fin / ledgers) * 100 : 0;
  const W = d.trends.weeks;
  const byType = (t: string): number[] => (d.trends.types.find((x) => x.type === t) || { counts: [0, 0, 0, 0] }).counts;
  const otherArr = sumArr(byType("Late clock-in"), byType("GPS / location"), byType("Other"));
  const blockers = sumArr(byType("Missed clock-out"), byType("Travel approval"));
  const att = (k: string): number => (d.attention.find((a) => a.what.indexOf(k) === 0) || { count: 0 }).count;
  const pk: PickItem[] = d.attention.filter((a) => { const g = a.key ? pickG(D.attention, a.key) : undefined; return g !== undefined && g.idx.length > 0; }).map((a) => { const g = pickG(D.attention, a.key as string) as Grp; return { title: attTitle(a.what), count: a.count, g: g, extra: revExtra(g) }; });
  const risks = d.attention.filter((a) => a.count > 0 && a.what.indexOf("Older") !== 0).slice(0, 5);
  const jobs = J.slice(0, 7);
  const maxSched = Math.max(1, ...jobs.map((j) => Math.max(j.schedMin, j.actualMin)));
  const worked = d.overtime.employees.filter((e) => e.workedMin > 0);
  const risk = (e: { workedMin: number; remainingMin: number }): number => e.workedMin + e.remainingMin;
  const ot = worked.slice().sort((a, b) => risk(b) - risk(a)).slice(0, 5);
  const near = ot.some((e) => risk(e) >= 36 * 60);
  const maxOt = Math.max(1, ...ot.map((e) => risk(e)));
  const lead = d.trends.repeaters.slice(0, 5);
  const heatMax = Math.max(1, ...lead.map((r) => Math.max(...r.weeks)));
  const skipped = d.notes.filter((n) => /skip/i.test(n));
  const trendRows: { label: string; v: number[] }[] = [
    { label: "All", v: W.map((w) => w.total) },
    { label: "Missed shift", v: byType("Missed shift") },
    { label: "No-show", v: byType("No-show") },
    { label: "Missed clock-out", v: byType("Missed clock-out") },
    { label: "Travel approval", v: byType("Travel approval") },
    { label: "Other", v: otherArr },
  ];
  const diff = H.shiftsToday - H.yesterday.scheduled;
  const shiftsDelta = (diff > 0 ? "+" : diff < 0 ? "−" : "±") + Math.abs(diff) + " vs yesterday";
  const unf = d.coverage.unfilledToday;
  const ocSorted = d.onClock.slice().sort((a, b) => (a.leftMin === undefined ? 0 : a.leftMin) - (b.leftMin === undefined ? 0 : b.leftMin));
  const ocCap = ocSorted.length > 3 ? 2 : 3;
  const ocShown = ocSorted.slice(0, ocCap);
  const ocMore = ocSorted.length - ocShown.length;
  const ocTeams = ocShown.map((o) => o.team || "").filter((t, i, a) => t.length > 0 && a.indexOf(t) === i).join(" · ");
  const tm = /(\d{1,2}:\d{2} [AP]M)/.exec(d.asOf);
  const asOfTime = tm ? tm[1] : d.asOf;
  return (
    <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr 1fr" : "repeat(12, 1fr)", gridTemplateRows: mobile ? undefined : "48px 112px 1fr 1fr 16px", gap: 8, padding: 10, boxSizing: "border-box", height: mobile ? undefined : 740, width: mobile ? "100%" : 1440 }}>
      <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", minHeight: 44, rowGap: mobile ? 6 : undefined, padding: mobile ? "2px 2px 0" : undefined }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap", rowGap: mobile ? 2 : undefined, minWidth: 0 }}>
          <div style={{ fontSize: 20, fontWeight: 700, whiteSpace: mobile ? "nowrap" : undefined }}>Chronotek Operations Dashboard</div>
          <div style={{ fontSize: 12, color: C.mute }}>{d.region + " · " + d.weekLabel}</div>
          <div style={{ fontSize: 12, color: C.text }}>{d.asOf}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginLeft: mobile ? "auto" : undefined }}>
          <div title={d.notes.join("\n")} style={{ fontSize: 11, color: C.mute, border: "1px solid " + C.strong, borderRadius: 999, padding: "4px 10px", background: C.fill }}>{"Notes " + d.notes.length}</div>
          {refresh}
        </div>
      </div>

      <Kpi onClick={kp("onClock", "On the clock")} label="On the clock" value={String(H.onClock)} delta={"of " + H.peopleToday + " scheduled"}>
        <Seg parts={[{ v: H.onClock, c: C.blue }, { v: Math.max(0, H.peopleToday - H.onClock), c: C.rest }]} />
        <div style={{ display: "flex", gap: 10, marginTop: 4, flexWrap: MOBILE ? "wrap" : undefined, rowGap: MOBILE ? 2 : undefined }}><Swatch c={C.blue} label="On clock" /><Swatch c={C.rest} label="Not on clock" /></div>
      </Kpi>
      <Kpi onClick={kp("shiftsToday", "Shifts today")} label="Shifts today" value={String(H.shiftsToday)} delta={shiftsDelta}>
        <Seg parts={[{ v: tot("done"), c: C.blue }, { v: tot("onClock"), c: C.cyan }, { v: tot("awaiting") + tot("pastEnd"), c: C.amber }, { v: tot("upcoming"), c: C.gray }, { v: tot("anyTime"), c: C.rest }]} />
        <div style={{ display: "flex", gap: 12, marginTop: 4, flexWrap: MOBILE ? "wrap" : "nowrap", whiteSpace: "nowrap", rowGap: MOBILE ? 2 : undefined }}>
          <Dot c={C.blue} n={tot("done")} tip={"Done: " + tot("done")} /><Dot c={C.cyan} n={tot("onClock")} tip={"On the clock: " + tot("onClock")} /><Dot c={C.amber} n={tot("awaiting") + tot("pastEnd")} tip={"Not clocked in: " + (tot("awaiting") + tot("pastEnd"))} /><Dot c={C.gray} n={tot("upcoming")} tip={"Later today: " + tot("upcoming")} /><Dot c={C.rest} n={tot("anyTime")} tip={"Any Time: " + tot("anyTime")} />
        </div>
      </Kpi>
      <Kpi onClick={kp("notClockedIn", "Not clocked in")} label="Not clocked in" value={String(H.notClockedIn)} valueColor={H.notClockedIn > 0 ? C.amber : C.text} delta={"Yesterday missed " + H.yesterday.missed}>
        <Seg parts={[{ v: tot("awaiting"), c: C.amber }, { v: tot("pastEnd"), c: C.red }]} />
        <div style={{ display: "flex", gap: 10, marginTop: 4, flexWrap: MOBILE ? "wrap" : undefined, rowGap: MOBILE ? 2 : undefined }}><Swatch c={C.amber} label={"In window " + tot("awaiting")} /><Swatch c={C.red} label={"Past end " + tot("pastEnd")} /></div>
      </Kpi>
      <Kpi onClick={kp("alerts", "Alerts to review")} label="Alerts to review" value={ctl.updating ? "…" : String(H.alertsToReview)} delta={ctl.updating ? "Updating" : "+" + H.missedShifts + " missed shifts"}>
        <Spark v={W.map((w) => w.unresolved)} color={C.blue} />
        <div style={{ fontSize: 10, color: C.mute }}>Unresolved per week · 4 weeks</div>
      </Kpi>
      <Kpi onClick={kp("payrollBlockers", "Payroll blockers")} label="Payroll blockers" value={ctl.updating ? "…" : String(H.payrollBlockers)} valueColor={H.payrollBlockers > 0 ? C.red : C.text} delta={ctl.updating ? "Updating" : att("Missed clock") + " clock-out · " + att("Travel") + " travel"}>
        <Spark v={blockers} color={C.cyan} />
        <div style={{ fontSize: 10, color: C.mute }}>Blockers per week · 4 weeks</div>
      </Kpi>
      <Kpi onClick={kp("overtimeEarned", "Overtime earned")} label="Overtime earned (h)" value={hh(H.otEarnedMin)} delta={H.otUnresolvedPeople > 0 ? H.otUnresolvedPeople + " not computable" : ""}>
        <Seg parts={[{ v: Math.max(0, d.overtime.employees.length - H.otUnresolvedPeople), c: C.blue }, { v: H.otUnresolvedPeople, c: C.rest }]} />
        <div style={{ display: "flex", gap: 10, marginTop: 4, flexWrap: MOBILE ? "wrap" : undefined, rowGap: MOBILE ? 2 : undefined }}><Swatch c={C.blue} label="Computed" /><Swatch c={C.rest} label="Unresolved time" /></div>
      </Kpi>

      <Tile
        title="On the clock"
        span={3}
        onClick={kp("onClock", "On the clock")}
        icon={<svg viewBox="0 0 16 16" width={13} height={13}><circle cx="8" cy="8" r="6.5" fill="none" stroke={C.mute} strokeWidth={1.4} /><path d="M8 4.5V8l2.3 1.6" fill="none" stroke={C.mute} strokeWidth={1.4} strokeLinecap="round" /></svg>}
        right={<span style={{ fontSize: 11, color: C.mute, whiteSpace: "nowrap" }}>{(ctl.updating && ctl.updatingKey === "onClock" ? "Updating" : d.onClock.length + " working · as of " + asOfTime)}</span>}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0, gap: 5 }}>
          {ocShown.map((o, i) => {
            const left = o.leftMin === undefined ? 0 : o.leftMin;
            const over = left < 0;
            const total = Math.max(1, o.totalMin || o.shiftMin || o.onClockMin);
            const pct = over ? 100 : Math.min(100, (o.onClockMin / total) * 100);
            const col = over ? C.amber : C.ok;
            const ini = o.employee.split(" ").filter((x) => x.length > 0).slice(0, 2).map((x) => x.charAt(0).toUpperCase()).join("");
            return (
              <div key={i} title={o.job} style={{ flex: "none", background: C.fill, border: "1px solid " + C.line, borderRadius: 12, padding: "6px 8px", display: "flex", flexDirection: "column", gap: 3 }}>
                <div style={{ display: "grid", gridTemplateColumns: "28px 1fr auto", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 28, height: 28, borderRadius: 999, background: C.avBg, color: C.avText, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700 }}>{ini}</div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{o.employee}</div>
                    <div style={{ fontSize: 11, color: C.mute, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{o.job}</div>
                  </div>
                  <div style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                    <div style={{ fontSize: 18, fontWeight: 700, lineHeight: 1.05 }}>{dur(o.onClockMin)}</div>
                    <div style={{ fontSize: 10, color: C.mute }}>{"since " + o.clockedIn}</div>
                  </div>
                </div>
                <div style={{ height: 4, borderRadius: 2, background: C.line }}>
                  <div style={{ height: 4, borderRadius: 2, background: col, width: pct + "%" }} />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, whiteSpace: "nowrap", gap: 8 }}>
                  <span style={{ color: C.mute, overflow: "hidden", textOverflow: "ellipsis" }}>{over ? (o.endBasis === "duration" ? "Shift ended " + (o.endsAbout || "") : "Scheduled end " + (o.scheduledEnd || o.endsAbout || "")) : "Ends about " + (o.endsAbout || "") + " · " + dur(o.shiftMin || o.totalMin || 0) + " shift"}</span>
                  <span style={{ color: col, fontWeight: 600 }}>{over ? dur(-left) + " over" : dur(left) + " left"}</span>
                </div>
              </div>
            );
          })}
          {d.onClock.length === 0 && <div style={{ color: C.mute, fontSize: 13 }}>Nobody on the clock</div>}
          <div style={{ marginTop: "auto", display: "flex", justifyContent: "space-between", fontSize: 10, color: C.mute, whiteSpace: "nowrap", gap: 8 }}>
            <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{(ocMore > 0 ? "+" + ocMore + " more · " : "") + ocTeams}</span>
            <span title="Stand-in shifts today that still need a person">{"Unfilled today " + H.unfilledToday}</span>
          </div>
        </div>
      </Tile>

      <Tile title="Attention" span={2} right={pk.length > 5 ? <span role="button" onClick={() => ctl.picker(pk)} style={{ fontSize: 10, color: C.text, border: "1px solid " + C.strong, borderRadius: 999, padding: "2px 7px", cursor: "pointer", background: C.fill, whiteSpace: "nowrap" }}>{"All " + pk.length + " ›"}</span> : undefined}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between" }}>
          {risks.map((a, i) => {
            const g = D && a.key ? pickG(D.attention, a.key) : undefined;
            const title = attTitle(a.what);
            const extra = revExtra(g);
            return (
              <ARow key={i} clickable={g !== undefined} onClick={() => ctl.open(title, g, extra)} onEnter={() => ctl.hover(title, g, i)} onLeave={() => ctl.hover(null)}>
                <div title={title} style={{ fontSize: 12, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</div>
                <div style={{ fontSize: 19, fontWeight: 700, color: toneColor(a.tone), flex: "none" }}>{ctl.updating && a.key === ctl.updatingKey ? "…" : a.count}</div>
              </ARow>
            );
          })}
        </div>
      </Tile>

      <Tile title="Overtime risk · worked h" span={3} right={<span style={{ fontSize: 11, color: near ? C.amber : C.mute }}>{near ? "Near or over 36 h" : "Nobody near overtime"}</span>}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          {ot.length === 0 && <div style={{ color: C.mute, fontSize: 13 }}>Nobody has worked yet this week</div>}
          {ot.map((e, i) => (
            <div key={i} style={{ minHeight: 44, display: "flex", flexDirection: "column", justifyContent: "center", borderBottom: "1px solid " + C.line, gap: 4 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: 13, gap: 6, whiteSpace: "nowrap" }}>
                <span title={e.name} style={{ fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minWidth: 0, flex: 1 }}>{e.name}</span>
                <span title={e.unresolved ? "Overtime not computable: unresolved time" : undefined} style={{ whiteSpace: "nowrap" }}><b style={{ fontSize: 18 }}>{hh(e.workedMin)}</b><span style={{ color: C.mute, fontSize: 11 }}>{" h worked · +" + hh(e.remainingMin) + " h left · " + (e.unresolved ? "OT n/a" : "OT " + hh(e.otMin))}</span></span>
              </div>
              <div style={{ height: 6, borderRadius: 3, background: C.fill, position: "relative" }}>
                <div style={{ height: 6, borderRadius: 3, background: C.blue, width: Math.min(100, (e.workedMin / Math.max(maxOt, 40 * 60)) * 100) + "%" }} />
              </div>
            </div>
          ))}
        </div>
      </Tile>

      <Tile title="Coverage by job (h)" span={4} right={<><Swatch c={C.gray} label="Scheduled" /><Swatch c={C.blue} label="Worked" /></>}>
        <div style={{ display: "flex", flexDirection: "column", gap: 5, flex: 1, justifyContent: "space-between" }}>
          {jobs.map((j, i) => (
            <div key={i} style={mobile ? { display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", alignItems: "center", columnGap: 10, rowGap: 3, fontSize: 12 } : { display: "grid", gridTemplateColumns: "200px 1fr 70px", alignItems: "center", gap: 8, fontSize: 12 }}>
              <div style={mobile ? { gridColumn: "1 / -1", lineHeight: 1.2, overflowWrap: "anywhere" } : { lineHeight: 1.15, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" } as CSSProperties}>{j.job}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                <div style={{ height: 6, borderRadius: 3, background: C.gray, width: (j.schedMin / maxSched) * 100 + "%", minWidth: 2 }} />
                <div style={{ height: 6, borderRadius: 3, background: C.blue, width: (j.actualMin / maxSched) * 100 + "%", minWidth: 2 }} />
              </div>
              <div style={{ textAlign: "right", color: C.mute, whiteSpace: mobile ? "nowrap" : undefined }}>{hh(j.actualMin) + " / " + hh(j.schedMin)}</div>
            </div>
          ))}
        </div>
      </Tile>

      <Tile title="Infractions · 4 weeks" span={4} right={<span style={{ fontSize: 10, color: C.mute }}>Faded bar = week to date</span>}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between" }}>
          {trendRows.map((r, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 96px 64px", alignItems: "center", gap: 10, fontSize: 12 }}>
              <div style={{ fontWeight: i === 0 ? 700 : 400 }}>{r.label}</div>
              <MiniCols v={r.v} />
              <div style={{ textAlign: "right" }}><span style={{ fontSize: 15, fontWeight: 600 }}>{r.v[3]}</span><span style={{ color: C.mute, fontSize: 10 }}>{" to date"}</span></div>
            </div>
          ))}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 96px 64px", gap: 10, fontSize: 9, color: C.mute }}>
            <span />
            <span style={{ display: "flex", justifyContent: "space-between" }}>{W.map((w, i) => <span key={i} title={w.label} style={{ whiteSpace: "nowrap" }}>{wkMD(w.label)}</span>)}</span>
            <span />
          </div>
        </div>
      </Tile>

      {(() => {
        const slotMode = d.bottomSlot === "travel" ? "travel" : d.bottomSlot === "cac" ? "cac" : (d.compliance ? "cac" : "travel");
        if (slotMode === "cac") {
          if (!d.compliance) return null;
        const bcGrp = pickG(D.attention, "bcReview") || (() => {
          const idx = D.events.map((e, i) => (e.kind === "compliance" ? i : -1)).filter((i) => i >= 0);
          return idx.length > 0 ? { total: idx.length, idx } : undefined;
        })();
        const bcUpd = ctl.updating && ctl.updatingKey === "bcReview";
        return (
        <Tile title="California Compliance" span={4} onClick={bcGrp ? () => ctl.open("Break compliance", bcGrp, revExtra(bcGrp)) : undefined} right={<span style={{ fontSize: 10, color: C.mute }}>{bcUpd ? "Updating" : "Week to date"}</span>}>
          <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "1fr 1.15fr", gap: 14, flex: 1, minHeight: 0 }}>
            <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: 0 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {[{ k: "Violations", cur: d.compliance.thisWeek.violations, prev: d.compliance.lastWeekSameDays.violations }, { k: "Exceptions", cur: d.compliance.thisWeek.exceptions, prev: d.compliance.lastWeekSameDays.exceptions }].map((m, i) => {
                  const diff = m.cur - m.prev;
                  const dc = diff > 0 ? C.red : diff < 0 ? C.ok : C.mute;
                  return (
                    <div key={i} title={m.k + " this week to date vs the same days last week"}>
                      <div style={{ fontSize: 10, color: C.mute, letterSpacing: 0.5, textTransform: "uppercase" }}>{m.k}</div>
                      <div style={{ fontSize: 34, fontWeight: 700, lineHeight: 1.05 }}>{m.cur}</div>
                      <div style={{ fontSize: 11, fontWeight: 600, color: dc, whiteSpace: "nowrap" }}>{diff > 0 ? "▲ +" + diff : diff < 0 ? "▼ −" + Math.abs(diff) : "= no change"}</div>
                    </div>
                  );
                })}
              </div>
              <div style={{ fontSize: 11, color: C.mute }}>{"vs " + d.compliance.lastWeekSameDays.label + " (last week, same days)"}</div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, whiteSpace: "nowrap", borderTop: "1px solid " + C.line, paddingTop: 6 }}>
                <span title="Ledgers waiting for an admin review this week">{"Review pending: " + (bcUpd ? "…" : d.compliance.thisWeek.reviewPending)}</span>
                <span title="Ledgers needing employee or timecard action this week">{"Action: " + (bcUpd ? "…" : d.compliance.thisWeek.actionPending)}</span>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: 0, borderLeft: mobile ? undefined : "1px solid " + C.line, paddingLeft: mobile ? 0 : 12, borderTop: mobile ? "1px solid " + C.line : undefined, paddingTop: mobile ? 8 : undefined, gap: mobile ? 6 : undefined }}>
              <svg viewBox="0 0 220 74" width="100%" height={74} style={{ display: "block" }}>
                {d.compliance.weeks.map((w, g) => {
                  const mx = Math.max(1, ...d.compliance!.weeks.map((x) => Math.max(x.violations, x.exceptions)));
                  const hv = (w.violations / mx) * 42, he = (w.exceptions / mx) * 42;
                  const last = g === d.compliance!.weeks.length - 1;
                  return (
                    <g key={g} opacity={last ? 0.7 : 1}>
                      <rect x={g * 55 + 8} y={56 - hv} width={16} height={Math.max(1, hv)} rx={2} fill={C.blue} />
                      <rect x={g * 55 + 27} y={56 - he} width={16} height={Math.max(1, he)} rx={2} fill={C.yellow} />
                      <text x={g * 55 + 16} y={52 - hv} textAnchor="middle" fontSize="9" fill={C.mute}>{w.violations}</text>
                      <text x={g * 55 + 35} y={52 - he} textAnchor="middle" fontSize="9" fill={C.mute}>{w.exceptions}</text>
                      <text x={g * 55 + 25} y={70} textAnchor="middle" fontSize="9" fill={C.mute}>{wkMD(w.label)}</text>
                    </g>
                  );
                })}
              </svg>
              <div style={{ display: "flex", gap: 12, fontSize: 10, color: C.mute, whiteSpace: "nowrap" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: C.blue, display: "inline-block" }} />Violations</span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: C.yellow, display: "inline-block" }} />Exceptions</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 2, borderTop: "1px solid " + C.line, paddingTop: 4 }}>
                {d.compliance.topEmployees.slice(0, 3).map((e, i) => (
                  <div key={i} title={d.compliance!.topLabel} style={{ display: "flex", justifyContent: "space-between", fontSize: 11, whiteSpace: "nowrap", gap: 8 }}>
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", minWidth: 0 }}>{e.name}</span>
                    <span style={{ color: C.mute }}>{e.violations + " viol · " + e.exceptions + " exc"}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Tile>
    );
        }
        return (() => {
        const trIdx = D.events.map((e, i) => (e.kind === "infraction" && e.cat === "travel" ? i : -1)).filter((i) => i >= 0);
        const trEv = trIdx.map((i) => D.events[i]);
        const trAtt = d.attention.find((a) => a.key === "travel");
        const trGrp = pickG(D.attention, "travel") || (trIdx.length > 0 ? { total: trIdx.length, idx: trIdx } : undefined);
        const waiting = trAtt ? trAtt.count : trEv.filter((e) => e.status === "unresolved").length;
        const resolvedN = trEv.filter((e) => e.status === "resolved").length;
        const totalN = Math.max(trEv.length, waiting);
        const wk = d.trends.types.find((x) => x.type === "Travel approval");
        const wkCounts = [0, 1, 2, 3].map((i) => (wk && typeof wk.counts[i] === "number" ? wk.counts[i] : 0));
        const wkTotal = wkCounts.reduce((s, x) => s + x, 0);
        const empty = waiting === 0 && trEv.length === 0 && wkTotal === 0;
        const byEmp: Record<string, { n: number; unres: number }> = {};
        for (const e of trEv) {
          const nm = e.emp !== undefined && D.people[e.emp] ? D.people[e.emp].name : "";
          if (!nm || nm.charAt(0) === "*") continue;
          byEmp[nm] = byEmp[nm] || { n: 0, unres: 0 };
          byEmp[nm].n += 1;
          if (e.status === "unresolved") byEmp[nm].unres += 1;
        }
        const top = Object.keys(byEmp).map((k) => ({ name: k, n: byEmp[k].n, unres: byEmp[k].unres })).sort((a, b) => b.n - a.n || b.unres - a.unres || a.name.localeCompare(b.name)).slice(0, 3);
        const trUpd = ctl.updating && ctl.updatingKey === "travel";
        const mx = Math.max(1, ...wkCounts);
        return (
        <Tile title="Travel" span={4} onClick={!empty && trGrp && trGrp.idx.length > 0 ? () => ctl.open("Travel approvals", trGrp, revExtra(trGrp)) : undefined} right={<span style={{ fontSize: 10, color: C.mute }}>{trUpd ? "Updating" : "4 weeks"}</span>}>
          {empty ? (
            <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center" }}>
              <div style={{ color: C.mute, fontSize: 13 }}>No travel approvals in this window</div>
            </div>
          ) : (
          <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "1fr 1.15fr", gap: 14, flex: 1, minHeight: 0 }}>
            <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: 0 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div title="Unresolved travel approvals waiting for review">
                  <div style={{ fontSize: 10, color: C.mute, letterSpacing: 0.5, textTransform: "uppercase" }}>Waiting</div>
                  <div style={{ fontSize: 34, fontWeight: 700, lineHeight: 1.05, color: waiting > 0 ? C.red : C.text }}>{trUpd ? "…" : waiting}</div>
                  <div style={{ fontSize: 11, fontWeight: 600, color: C.mute, whiteSpace: "nowrap" }}>unresolved</div>
                </div>
                <div title="Total travel approval records in the 4-week window (unresolved + resolved)">
                  <div style={{ fontSize: 10, color: C.mute, letterSpacing: 0.5, textTransform: "uppercase" }}>Total (4 wks)</div>
                  <div style={{ fontSize: 34, fontWeight: 700, lineHeight: 1.05 }}>{Math.max(totalN, wkTotal)}</div>
                  <div style={{ fontSize: 11, fontWeight: 600, color: C.mute, whiteSpace: "nowrap" }}>{resolvedN + " resolved"}</div>
                </div>
              </div>
              <div style={{ fontSize: 10, color: C.mute, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{"4 wks · " + d.trends.weeks.map((w) => wkMD(w.label)).join(", ")}</div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, whiteSpace: "nowrap", borderTop: "1px solid " + C.line, paddingTop: 6 }}>
                <span title="Travel approvals this week to date">{"This week: " + wkCounts[3]}</span>
                <span title="Travel approvals last week">{"Last week: " + wkCounts[2]}</span>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: 0, borderLeft: mobile ? undefined : "1px solid " + C.line, paddingLeft: mobile ? 0 : 12, borderTop: mobile ? "1px solid " + C.line : undefined, paddingTop: mobile ? 8 : undefined, gap: mobile ? 6 : undefined }}>
              <svg viewBox="0 0 220 74" width="100%" height={74} style={{ display: "block" }}>
                {wkCounts.map((v, g) => {
                  const hv = (v / mx) * 42;
                  const last = g === wkCounts.length - 1;
                  const x = g * 55 + 17;
                  return (
                    <g key={g} opacity={last ? 0.7 : 1}>
                      <rect x={x} y={56 - hv} width={20} height={Math.max(1, hv)} rx={2} fill={C.blue} />
                      <text x={x + 10} y={52 - hv} textAnchor="middle" fontSize="9" fill={C.mute}>{v}</text>
                      <text x={x + 10} y={70} textAnchor="middle" fontSize="9" fill={C.mute}>{d.trends.weeks[g] ? wkMD(d.trends.weeks[g].label) : ""}</text>
                    </g>
                  );
                })}
              </svg>
              <div style={{ display: "flex", gap: 12, fontSize: 10, color: C.mute, whiteSpace: "nowrap" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: C.blue, display: "inline-block" }} />Travel approvals</span>
                <span>Faded = week to date</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 2, borderTop: "1px solid " + C.line, paddingTop: 4 }}>
                {top.map((e, i) => (
                  <div key={i} title="Travel approvals in the window" style={{ display: "flex", justifyContent: "space-between", fontSize: 11, whiteSpace: "nowrap", gap: 8 }}>
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", minWidth: 0 }}>{e.name}</span>
                    <span style={{ color: C.mute }}>{e.n + " travel · " + e.unres + " unresolved"}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          )}
        </Tile>
        );
        })();
      })()}

      <Tile title="Repeat offenders" span={4}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "grid", gridTemplateColumns: mobile ? "minmax(0, 1fr) repeat(4, 34px) 36px 36px" : "120px repeat(4, 1fr) 44px 44px", gap: 4, fontSize: 10, color: C.mute, alignItems: "center", minHeight: 18 }}>
            <span />
            {W.map((w, i) => <span key={i} title={w.label} style={{ textAlign: "center", whiteSpace: "nowrap" }}>{wkMD(w.label)}</span>)}
            <span style={{ textAlign: "right" }}>Alerts</span>
            <span style={{ textAlign: "right" }}>Missed</span>
          </div>
          {lead.map((r, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: mobile ? "minmax(0, 1fr) repeat(4, 34px) 36px 36px" : "120px repeat(4, 1fr) 44px 44px", gap: 4, alignItems: "center", flex: 1, minHeight: 34, fontSize: 12 }}>
              <span title={mobile ? r.name : undefined} style={mobile ? { fontWeight: 600, lineHeight: 1.15, overflowWrap: "anywhere" } : { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: 600 }}>{r.name}</span>
              {r.weeks.map((v, k) => (
                <HCell key={k} v={v} faded={k === 3} bg={"rgba(79,157,255," + (0.12 + 0.7 * (v / heatMax)).toFixed(2) + ")"} g={heatOf(D, r.name, k)} onOpen={(g) => ctl.open(r.name + " · week of " + wkMD(W[k].label), g)} />
              ))}
              <span style={{ textAlign: "right" }}>{r.alerts}</span>
              <span style={{ textAlign: "right", color: C.mute }}>{r.missed}</span>
            </div>
          ))}
        </div>
      </Tile>

      <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 10, color: C.mute, gap: 10, flexWrap: "wrap" }}>
        <span style={{ color: skipped.length > 0 ? C.amber : C.mute }}>{skipped.length > 0 ? "Skipped: " + skipped.join(" · ") : "No skipped reads"}</span>
        <span>Operational figures; not certified payroll.</span>
      </div>
    </div>
  );
}

export default function App() {
  const theme = useGrokTheme();
  C = {
    bg: theme.bg.base,
    tile: theme.bg.elevated,
    fill: theme.fill.secondary,
    line: theme.border.default,
    strong: theme.border.strong,
    text: theme.text.primary,
    mute: theme.text.secondary,
    blue: theme.dataviz.categorical[0],
    cyan: theme.dataviz.categorical[2],
    yellow: theme.dataviz.categorical[1],
    gray: theme.dataviz.other,
    rest: theme.dataviz.singleSeriesRest,
    amber: theme.text.warning,
    red: theme.text.danger,
    ok: theme.text.success,
    avBg: theme.fill.accentSubtle,
    avText: theme.text.accent,
  };
  const q = page.routines.brief.useQuery<Data>({ select: (raw: unknown) => raw as Data });
  const run = page.routines.brief.useMutation();
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState<number>(1440);
  useEffect(() => {
    const measure = () => {
      const el = ref.current;
      const x = el ? el.getBoundingClientRect().width : 0;
      setW(x > 0 ? x : (typeof window !== "undefined" ? window.innerWidth : 1440));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  const mobile = w < 820;
  MOBILE = mobile;
  const [panel, setPanel] = useState<PanelT | null>(null);
  const [hov, setHov] = useState<PanelT | null>(null);
  const [updating, setUpdating] = useState(false);
  const [updatingKey, setUpdatingKey] = useState("");
  const [resolved, setResolved] = useState<string[]>([]);
  useEffect(() => {
    const onKey = (ev: { key: string }) => { KBD = true; if (ev.key === "Escape") setPanel(null); };
    const onMouse = () => { KBD = false; };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onMouse);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("mousedown", onMouse); };
  }, []);
  const ctl: Ctl = {
    open: (title, g, extra) => { if (g) { setHov(null); setPanel({ title, sub: subOf(g, extra), idx: g.idx, total: g.total }); } },
    hover: (title, g, row) => { setHov(title && g && g.idx.length > 0 && !mobile ? { title, sub: "", idx: g.idx.slice(0, 3), total: g.total, row } : null); },
    picker: (items) => { setHov(null); setPanel({ title: "All alert categories", sub: "Pick one to see who and when", idx: [], total: items.length, picker: items }); },
    afterFix: (rowKey, attKey) => {
      setResolved((p: string[]) => p.concat([rowKey]));
      setUpdating(true);
      setUpdatingKey(attKey);
      return run.mutateAsync().then(() => undefined).finally(() => { setUpdating(false); setUpdatingKey(""); setResolved([]); });
    },
    updating,
    updatingKey,
    resolved,
  };
  const s = mobile ? 1 : Math.min(1, w / 1440);
  const refresh = (
    <div style={{ borderRadius: 12, minHeight: 44, minWidth: 44, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Button label="Refresh" icon="refresh" onClick={() => run.mutateAsync()} />
    </div>
  );
  return (
    <div ref={ref} style={{ width: "100%", background: theme.bg.base, color: theme.text.primary, fontFamily: theme.font.family, height: mobile ? undefined : 740 * s, overflow: "hidden", borderRadius: 12 }}>
      <Await of={q}>
        {(d: Data) => (
          <div style={{ position: "relative", width: "100%", height: mobile ? undefined : 740 * s, minHeight: mobile ? 600 : undefined }}>
            <div style={{ position: "relative", width: mobile ? "100%" : 1440, height: mobile ? undefined : 740, transform: mobile ? undefined : "scale(" + s + ")", transformOrigin: "0 0", marginLeft: mobile ? 0 : Math.max(0, (w - 1440) / 2) }}>
              {board(d, refresh, mobile, ctl)}
              {hov && !panel && <Preview d={d} hov={hov} />}
            </div>
            {panel && <Detail d={d} panel={panel} ctl={ctl} onClose={() => setPanel(null)} />}
          </div>
        )}
      </Await>
    </div>
  );
}
