import { FormEvent, useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { CATEGORIES, LEVELS, Direction, Profile, UserSkill } from "../types";
import { Empty, ErrorMsg, Spinner } from "../components/Ui";

export default function ProfilePage() {
  const uid = useAuth().session!.user.id;
  const [p, setP] = useState<Profile | null>(null);
  const [skills, setSkills] = useState<UserSkill[]>([]);
  const [err, setErr] = useState(""); const [ok, setOk] = useState(""); const [loading, setLoading] = useState(true);
  const [sk, setSk] = useState({ name: "", category: "Programming", direction: "teach" as Direction, proficiency: "Beginner", description: "" });
  const load = useCallback(async () => {
    const [a, b] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", uid).single(),
      supabase.from("user_skills").select("*, skills(id,name,category)").eq("user_id", uid)]);
    if (a.error || b.error) setErr((a.error || b.error)!.message);
    setP(a.data as Profile); setSkills((b.data ?? []) as unknown as UserSkill[]); setLoading(false);
  }, [uid]);
  useEffect(() => { load(); }, [load]);

  async function saveProfile(e: FormEvent) {
    e.preventDefault(); if (!p) return; setErr(""); setOk("");
    if (!p.full_name.trim()) return setErr("Full name is required.");
    const { error } = await supabase.from("profiles").update({ full_name: p.full_name, institution: p.institution, department: p.department, year: p.year, bio: p.bio, availability: p.availability }).eq("id", uid);
    error ? setErr(error.message) : setOk("Profile saved.");
  }
  async function addSkill(e: FormEvent) {
    e.preventDefault(); setErr(""); setOk("");
    const name = sk.name.trim().replace(/\s+/g, " ");
    if (!name) return setErr("Skill name is required.");
    let { data: ex } = await supabase.from("skills").select("id").ilike("name", name).maybeSingle();
    if (!ex) {
      const ins = await supabase.from("skills").insert({ name, category: sk.category, skill_type: sk.category === "Languages" ? "language" : "technical" }).select("id").single();
      if (ins.error) return setErr(ins.error.message); ex = ins.data;
    }
    const { error } = await supabase.from("user_skills").insert({ user_id: uid, skill_id: ex!.id, direction: sk.direction, proficiency: sk.proficiency, description: sk.description || null });
    if (error) return setErr(error.code === "23505" ? "You already listed this skill." : error.message);
    setSk({ ...sk, name: "", description: "" }); setOk("Skill added."); load();
  }
  async function remove(s: UserSkill) {
    if (!window.confirm(`Remove "${s.skills.name}" from your list?`)) return;
    const { error } = await supabase.from("user_skills").delete().eq("id", s.id);
    error ? setErr(error.message) : load();
  }
  if (loading) return <Spinner />;
  const list = (d: Direction, title: string) => { const items = skills.filter(s => s.direction === d); return (
    <div className="card"><h3 className="mb-2 font-semibold">{title}</h3>
      {items.length === 0 ? <p className="text-sm text-slate-500">Nothing here yet.</p> :
        <ul className="space-y-2">{items.map(s => <li key={s.id} className="flex items-center justify-between text-sm">
          <span>{s.skills.name} <span className="text-slate-500">· {s.skills.category} · {s.proficiency}</span></span>
          <button className="text-red-600" onClick={() => remove(s)} aria-label={`Remove ${s.skills.name}`}>Remove</button></li>)}</ul>}</div>); };
  const inp = (k: keyof Profile, label: string) => <div><label className="mb-1 block text-sm font-medium" htmlFor={"p" + k}>{label}</label>
    <input id={"p" + k} className="input" value={(p?.[k] as string) ?? ""} onChange={e => setP({ ...p!, [k]: e.target.value })} /></div>;
  return (<div className="mx-auto max-w-4xl space-y-6">
    <h1 className="text-2xl font-bold text-brand">My profile</h1>
    {err && <ErrorMsg msg={err} />}{ok && <p role="status" className="rounded-lg bg-mint-soft p-3 text-sm">{ok}</p>}
    {p && <form onSubmit={saveProfile} className="card grid gap-3 md:grid-cols-2">
      {inp("full_name", "Full name")}{inp("institution", "Institution")}{inp("department", "Department")}{inp("year", "Year / semester")}
      <div className="md:col-span-2"><label className="mb-1 block text-sm font-medium" htmlFor="bio">Short bio</label>
        <textarea id="bio" className="input" rows={3} value={p.bio ?? ""} onChange={e => setP({ ...p, bio: e.target.value })} /></div>
      <div className="md:col-span-2">{inp("availability", "Availability (e.g. weekday evenings)")}</div>
      <button className="btn md:w-40">Save profile</button></form>}
    <div className="grid gap-4 md:grid-cols-2">{list("teach", "Can teach")}{list("learn", "Wants to learn")}</div>
    <form onSubmit={addSkill} className="card grid gap-3 md:grid-cols-2" aria-label="Add a skill">
      <h2 className="font-semibold md:col-span-2">Add a skill</h2>
      <div><label htmlFor="sn" className="mb-1 block text-sm font-medium">Skill name</label><input id="sn" className="input" value={sk.name} onChange={e => setSk({ ...sk, name: e.target.value })} placeholder="e.g. Python, Telugu" /></div>
      <div><label htmlFor="sd" className="mb-1 block text-sm font-medium">I want to</label>
        <select id="sd" className="input" value={sk.direction} onChange={e => setSk({ ...sk, direction: e.target.value as Direction })}><option value="teach">Teach this</option><option value="learn">Learn this</option></select></div>
      <div><label htmlFor="sc" className="mb-1 block text-sm font-medium">Category</label>
        <select id="sc" className="input" value={sk.category} onChange={e => setSk({ ...sk, category: e.target.value })}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></div>
      <div><label htmlFor="sp" className="mb-1 block text-sm font-medium">Proficiency</label>
        <select id="sp" className="input" value={sk.proficiency} onChange={e => setSk({ ...sk, proficiency: e.target.value })}>{LEVELS.map(c => <option key={c}>{c}</option>)}</select></div>
      <div className="md:col-span-2"><label htmlFor="sx" className="mb-1 block text-sm font-medium">Description (optional)</label><input id="sx" className="input" value={sk.description} onChange={e => setSk({ ...sk, description: e.target.value })} /></div>
      <button className="btn md:w-40">Add skill</button></form>
    {skills.length === 0 && <Empty>Add at least one skill you can teach and one you want to learn to get matches.</Empty>}
  </div>);
}
