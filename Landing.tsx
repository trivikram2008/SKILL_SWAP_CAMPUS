import { Link } from "react-router-dom";
import { Logo } from "../components/Layout";
import { CATEGORIES } from "../types";
const steps = [["1. Offer a skill","List what you can teach, from Python to Telugu."],["2. Find a match","We pair you with students whose skills complement yours."],["3. Exchange knowledge","Agree on a time and learn from each other."]];
export default function Landing() {
  return (<div>
    <header className="flex items-center justify-between p-4 md:px-10"><Logo />
      <nav className="flex gap-3 text-sm"><Link to="/login?mode=in" className="btn-alt">Log in</Link><Link to="/login?mode=up" className="btn">Sign up</Link></nav></header>
    <section className="mx-auto max-w-3xl px-4 py-16 text-center">
      <h1 className="text-4xl font-bold text-brand md:text-5xl">Learn together. Grow together.</h1>
      <p className="mt-4 text-slate-600">SkillSwap Campus lets students trade technical and language skills. Teach what you know, learn what you want, completely free.</p>
      <div className="mt-8 flex justify-center gap-3"><Link to="/login?mode=up" className="btn">Get started</Link><a href="#categories" className="btn-alt">Explore skills</a></div>
    </section>
    <section className="mx-auto grid max-w-5xl gap-4 px-4 md:grid-cols-3">
      {steps.map(([t, d]) => <div key={t} className="card"><h2 className="font-semibold text-brand">{t}</h2><p className="mt-1 text-sm text-slate-600">{d}</p></div>)}
    </section>
    <section id="categories" className="mx-auto max-w-5xl px-4 py-14"><h2 className="mb-4 text-xl font-semibold">Popular skill categories</h2>
      <div className="flex flex-wrap gap-2">{CATEGORIES.map(c => <span key={c} className="rounded-full bg-mint-soft px-3 py-1 text-sm text-teal-800">{c}</span>)}</div></section>
    <footer className="border-t p-6 text-center text-sm text-slate-500">© SkillSwap Campus, a peer-to-peer learning project.</footer>
  </div>);
}
