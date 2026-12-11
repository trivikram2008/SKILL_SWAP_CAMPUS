import { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { CATEGORIES, Profile, UserSkill } from "../types";
import { computeMatch, MatchResult } from "../lib/matching";
import { Badge, Empty, ErrorMsg, Spinner } from "../components/Ui";

type Row = { profile: Profile; skills: UserSkill[]; match: MatchResult };
export function useStudents() {
  const uid = useAuth().session!.user.id;
  const [rows, setRows] = useState<Row[]>([]); const [loading, setLoading] = useState(true); const [err, setErr] = useState("");
  const [mine, setMine] = useState<UserSkill[]>([]);
  useEffect(() => { (async () => {
    const [p, s] = await Promise.all([supabase.from("profiles").select("id,full_name,institution,department,year,bio,availability"), supabase.from("user_skills").select("*, skills(id,name,category)")]);
    if (p.error || s.error) { setErr((p.error || s.error)!.message); setLoading(false); return; }
    const all = (s.data ?? []) as unknown as UserSkill[]; const my = all.filter(x => x.user_id === uid); setMine(my);
    setRows((p.data as Profile[]).filter(x => x.id !== uid).map(pr => { const sk = all.filter(x => x.user_id === pr.id); return { profile: pr, skills: sk, match: computeMatch(my, sk) }; }));
    setLoading(false); })(); }, [uid]);
  return { rows, mine, loading, err };
}

export default function Discover() {
  const uid = useAuth().session!.user.id;
  const { rows, mine, loading, err } = useStudents();
  const [q, setQ] = useState(""); const [cat, setCat] = useState(""); const [level, setLevel] = useState(""); const [dept, setDept] = useState("");
  const [sort, setSort] = useState("match"); const [msg, setMsg] = useState(""); const [e2, setE2] = useState("");
  const [open, setOpen] = useState<Row | null>(null); const [mode, setMode] = useState("Online"); const [note, setNote] = useState(""); const [time, setTime] = useState("");
  const filtered = useMemo(() => rows.filter(r => {
    const t = q.trim().toLowerCase();
    if (t && !(r.profile.full_name.toLowerCase().includes(t) || r.skills.some(s => s.skills.name.toLowerCase().includes(t)))) return false;
    if (cat && !r.skills.some(s => s.skills.category === cat)) return false;
    if (level && !r.skills.some(s => s.proficiency === level)) return false;
    if (dept && !(r.profile.department ?? "").toLowerCase().includes(dept.toLowerCase())) return false;
    return true; }).sort((a, b) => sort === "match" ? b.match.score - a.match.score : a.profile.full_name.localeCompare(b.profile.full_name)), [rows, q, cat, level, dept, sort]);

  async function send() {
    if (!open) return; setE2(""); setMsg("");
    const find = (n: string) => mine.concat(open.skills).find(s => s.skills.name === n)?.skills.id;
    const teachName = open.match.iTeachThem[0] ?? mine.find(s => s.direction === "teach")?.skills.name;
    const learnName = open.match.theyTeachMe[0] ?? open.skills.find(s => s.direction === "teach")?.skills.name;
    if (!teachName || !learnName) return setE2("Add a skill you teach, and pick a student who teaches something, first.");
    const { error } = await supabase.from("exchange_requests").insert({ sender_id: uid, receiver_id: open.profile.id, teach_skill_id: find(teachName), learn_skill_id: find(learnName), message: note || null, mode, preferred_time: time || null });
    if (error) setE2(error.code === "23505" ? "You already have an active request for this exchange." : error.message);
    else { setMsg(`Request sent to ${open.profile.full_name}.`); setOpen(null); setNote(""); setTime(""); }
  }
  if (loading) return <Spinner />;
  return (<div className="mx-auto max-w-5xl space-y-4">
    <h1 className="text-2xl font-bold text-brand">Find a partner</h1>
    {err && <ErrorMsg msg={err} />}{msg && <p role="status" className="rounded-lg bg-mint-soft p-3 text-sm">{msg}</p>}
    <div className="grid gap-2 md:grid-cols-5">
      <input aria-label="Search by name or skill" className="input md:col-span-2" placeholder="Search skill or name" value={q} onChange={e => setQ(e.target.value)} />
      <select aria-label="Category" className="input" value={cat} onChange={e => setCat(e.target.value)}><option value="">All categories</option>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select>
      <select aria-label="Proficiency" className="input" value={level} onChange={e => setLevel(e.target.value)}><option value="">Any level</option><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select>
      <input aria-label="Department" className="input" placeholder="Department" value={dept} onChange={e => setDept(e.target.value)} />
      <select aria-label="Sort" className="input" value={sort} onChange={e => setSort(e.target.value)}><option value="match">Best match</option><option value="name">Name A–Z</option></select></div>
    {filtered.length === 0 ? <Empty>No students found. Try different filters.</Empty> :
      <div className="grid gap-4 md:grid-cols-2">{filtered.map(r => (
        <article key={r.profile.id} className="card space-y-2">
          <div className="flex items-start justify-between"><div><h2 className="font-semibold">{r.profile.full_name}</h2><p className="text-xs text-slate-500">{[r.profile.department, r.profile.year, r.profile.institution].filter(Boolean).join(" · ")}</p></div>
            {r.match.kind === "mutual" ? <Badge tone="mint">Mutual match · {r.match.score}</Badge> : r.match.kind === "potential" ? <Badge tone="amber">Potential match · {r.match.score}</Badge> : null}</div>
          <p className="text-sm"><b>Teaches:</b> {r.skills.filter(s => s.direction === "teach").map(s => s.skills.name).join(", ") || "—"}</p>
          <p className="text-sm"><b>Wants:</b> {r.skills.filter(s => s.direction === "learn").map(s => s.skills.name).join(", ") || "—"}</p>
          {r.match.kind !== "none" && <p className="text-sm text-teal-800">{r.match.explanation}</p>}
          <button className="btn" onClick={() => setOpen(r)}>Request exchange</button></article>))}</div>}
    {open && <div role="dialog" aria-modal="true" aria-label="Send request" className="fixed inset-0 z-10 flex items-center justify-center bg-black/40 p-4">
      <div className="card w-full max-w-md space-y-3"><h2 className="font-semibold">Request to {open.profile.full_name}</h2>
        <p className="text-sm text-slate-600">{open.match.explanation}</p>
        <label className="block text-sm font-medium">Message<textarea className="input mt-1" rows={3} value={note} onChange={e => setNote(e.target.value)} /></label>
        <label className="block text-sm font-medium">Mode<select className="input mt-1" value={mode} onChange={e => setMode(e.target.value)}><option>Online</option><option>In person</option></select></label>
        <label className="block text-sm font-medium">Preferred time (optional)<input className="input mt-1" value={time} onChange={e => setTime(e.target.value)} /></label>
        {e2 && <ErrorMsg msg={e2} />}
        <div className="flex gap-2"><button className="btn" onClick={send}>Send request</button><button className="btn-alt" onClick={() => setOpen(null)}>Cancel</button></div></div></div>}
  </div>);
}
