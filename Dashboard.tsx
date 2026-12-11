import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { useStudents } from "./Discover";
import { Empty, Spinner } from "../components/Ui";
export default function Dashboard() {
  const uid = useAuth().session!.user.id;
  const { rows, mine, loading } = useStudents();
  const [pending, setPending] = useState(0); const [done, setDone] = useState(0);
  useEffect(() => { (async () => {
    const p = await supabase.from("exchange_requests").select("id", { count: "exact", head: true }).eq("receiver_id", uid).eq("status", "Pending");
    const c = await supabase.from("exchange_requests").select("id", { count: "exact", head: true }).eq("status", "Completed");
    setPending(p.count ?? 0); setDone(c.count ?? 0); })(); }, [uid]);
  if (loading) return <Spinner />;
  const teach = mine.filter(s => s.direction === "teach").length, learn = mine.length - teach;
  const completion = Math.round(((teach > 0 ? 1 : 0) + (learn > 0 ? 1 : 0)) * 50); // 50% per skill list started
  const recs = rows.filter(r => r.match.kind !== "none").sort((a, b) => b.match.score - a.match.score).slice(0, 3);
  const cards: [string, number][] = [["Skills offered", teach], ["Skills wanted", learn], ["Pending requests", pending], ["Completed exchanges", done]];
  return (<div className="mx-auto max-w-5xl space-y-6">
    <h1 className="text-2xl font-bold text-brand">Welcome to SkillSwap 👋</h1>
    <div className="card"><p className="text-sm">Profile progress: {completion}% (add one skill you teach and one you want)</p>
      <div className="mt-2 h-2 rounded bg-slate-200" role="progressbar" aria-valuenow={completion} aria-valuemin={0} aria-valuemax={100}><div className="h-2 rounded bg-mint" style={{ width: completion + "%" }} /></div></div>
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{cards.map(([l, n]) => <div key={l} className="card"><p className="text-2xl font-bold text-brand">{n}</p><p className="text-sm text-slate-500">{l}</p></div>)}</div>
    <div className="flex flex-wrap gap-2"><Link to="/app/profile" className="btn">Add a skill</Link><Link to="/app/discover" className="btn-alt">Find a partner</Link><Link to="/app/requests" className="btn-alt">View requests</Link></div>
    <section><h2 className="mb-2 font-semibold">Recommended matches</h2>
      {recs.length === 0 ? <Empty>No matches yet. Add skills you teach and want to learn to see recommendations.</Empty> :
        <div className="grid gap-3 md:grid-cols-3">{recs.map(r => <div key={r.profile.id} className="card"><p className="font-semibold">{r.profile.full_name}</p><p className="text-sm text-slate-600">{r.match.explanation}</p></div>)}</div>}</section>
  </div>);
}
