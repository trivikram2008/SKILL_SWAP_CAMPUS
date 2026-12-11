import { FormEvent, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { Logo } from "../components/Layout";
import { ErrorMsg } from "../components/Ui";
type Mode = "in" | "up" | "reset";
export default function AuthPage() {
  const { session } = useAuth();
  const [params] = useSearchParams();
  const [mode, setMode] = useState<Mode>(params.get("mode") === "up" ? "up" : "in");
  const [f, setF] = useState({ full_name: "", email: "", password: "", institution: "", department: "", year: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  if (session) return <Navigate to="/app" replace />;
  const set = (k: string) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  function validate() {
    const e: Record<string, string> = {};
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = "Enter a valid email address.";
    if (mode !== "reset" && f.password.length < 8) e.password = "Password must be at least 8 characters.";
    if (mode === "up") { if (!f.full_name.trim()) e.full_name = "Full name is required."; if (!f.department.trim()) e.department = "Department is required."; if (!f.year.trim()) e.year = "Year/semester is required."; if (!/\d/.test(f.password)) e.password = "Password needs at least 8 characters and a number."; }
    setErrs(e); return Object.keys(e).length === 0;
  }
  async function submit(ev: FormEvent) {
    ev.preventDefault(); setErr(""); setMsg(""); if (!validate()) return; setBusy(true);
    try {
      if (mode === "in") { const { error } = await supabase.auth.signInWithPassword({ email: f.email, password: f.password }); if (error) throw error; }
      else if (mode === "up") {
        const { error } = await supabase.auth.signUp({ email: f.email, password: f.password, options: { data: { full_name: f.full_name, institution: f.institution, department: f.department, year: f.year } } });
        if (error) throw error; setMsg("Account created. Check your email if confirmation is enabled, then sign in.");
      } else { const { error } = await supabase.auth.resetPasswordForEmail(f.email, { redirectTo: window.location.origin + "/login" }); if (error) throw error; setMsg("If that email exists, a reset link has been sent."); }
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  const field = (k: keyof typeof f, label: string, type = "text", req = true) => (
    <div><label htmlFor={k} className="mb-1 block text-sm font-medium">{label}{!req && " (optional)"}</label>
      <input id={k} type={type} className="input" value={f[k]} onChange={set(k)} aria-invalid={!!errs[k]} aria-describedby={errs[k] ? k + "-e" : undefined} />
      {errs[k] && <p id={k + "-e"} className="mt-1 text-xs text-red-600">{errs[k]}</p>}</div>);
  return (
    <div className="mx-auto max-w-md p-6"><div className="mb-6 text-center"><Logo /></div>
      <form onSubmit={submit} className="card space-y-3" noValidate>
        <h1 className="text-lg font-semibold">{mode === "in" ? "Welcome back" : mode === "up" ? "Create your account" : "Reset password"}</h1>
        {mode === "up" && field("full_name", "Full name")}
        {field("email", "Email", "email")}
        {mode !== "reset" && field("password", "Password", "password")}
        {mode === "up" && <>{field("institution", "College / institution", "text", false)}{field("department", "Department")}{field("year", "Year / semester")}</>}
        {err && <ErrorMsg msg={err} />}{msg && <p role="status" className="rounded-lg bg-mint-soft p-3 text-sm text-teal-900">{msg}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "Please wait…" : mode === "in" ? "Sign in" : mode === "up" ? "Sign up" : "Send reset link"}</button>
        <div className="flex justify-between text-sm text-brand-600">
          <button type="button" onClick={() => setMode(mode === "up" ? "in" : "up")}>{mode === "up" ? "I have an account" : "Create account"}</button>
          {mode === "in" && <button type="button" onClick={() => setMode("reset")}>Forgot password?</button>}
        </div></form></div>);
}
