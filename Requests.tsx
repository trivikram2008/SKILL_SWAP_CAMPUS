import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { ExchangeRequest } from "../types";
import { Badge, Empty, ErrorMsg, Spinner } from "../components/Ui";
const tone = (s: string) => s === "Accepted" || s === "Completed" ? "mint" : s === "Pending" ? "amber" : s === "Declined" ? "red" : "slate";
export default function Requests() {
  const uid = useAuth().session!.user.id;
  const [tab, setTab] = useState<"in" | "out">("in");
  const [rows, setRows] = useState<ExchangeRequest[]>([]); const [loading, setLoading] = useState(true); const [err, setErr] = useState("");
  const load = useCallback(async () => {
    const { data, error } = await supabase.from("exchange_requests")
      .select("*, teach:skills!teach_skill_id(name), learn:skills!learn_skill_id(name), sender:profiles!sender_id(full_name), receiver:profiles!receiver_id(full_name)").order("created_at", { ascending: false });
    if (error) setErr(error.message); setRows((data ?? []) as unknown as ExchangeRequest[]); setLoading(false);
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [load]); // polling refresh every 30s
  async function setStatus(r: ExchangeRequest, status: string, confirmMsg?: string) {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    const { error } = await supabase.from("exchange_requests").update({ status }).eq("id", r.id);
    error ? setErr(error.message) : load();
  }
  if (loading) return <Spinner />;
  const list = rows.filter(r => tab === "in" ? r.receiver_id === uid : r.sender_id === uid);
  return (<div className="mx-auto max-w-3xl space-y-4">
    <h1 className="text-2xl font-bold text-brand">Requests</h1>
    <div role="tablist" className="flex gap-2">{(["in", "out"] as const).map(t => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={tab === t ? "btn" : "btn-alt"}>{t === "in" ? "Inbox" : "Sent"}</button>)}</div>
    {err && <ErrorMsg msg={err} />}
    {list.length === 0 ? <Empty>No {tab === "in" ? "incoming" : "sent"} requests yet.</Empty> :
      list.map(r => (<article key={r.id} className="card space-y-2">
        <div className="flex items-center justify-between"><h2 className="font-semibold">{tab === "in" ? r.sender.full_name : r.receiver.full_name}</h2><Badge tone={tone(r.status)}>{r.status}</Badge></div>
        <p className="text-sm">{tab === "in" ? `Offers ${r.teach.name}, wants ${r.learn.name}` : `You teach ${r.teach.name}, you learn ${r.learn.name}`} · {r.mode}{r.preferred_time ? ` · ${r.preferred_time}` : ""}</p>
        {r.message && <p className="text-sm text-slate-600">“{r.message}”</p>}
        <p className="text-xs text-slate-500">{new Date(r.created_at).toLocaleString()}</p>
        <div className="flex gap-2">
          {tab === "in" && r.status === "Pending" && <><button className="btn" onClick={() => setStatus(r, "Accepted")}>Accept</button><button className="btn-alt" onClick={() => setStatus(r, "Declined", "Decline this request?")}>Decline</button></>}
          {tab === "out" && r.status === "Pending" && <button className="btn-alt" onClick={() => setStatus(r, "Cancelled", "Cancel this request?")}>Cancel request</button>}
        </div></article>))}
  </div>);
}
