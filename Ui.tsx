import { ReactNode } from "react";
export const Spinner = () => <p role="status" className="text-sm text-slate-500">Loading…</p>;
export const ErrorMsg = ({ msg }: { msg: string }) => <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{msg}</p>;
export const Empty = ({ children }: { children: ReactNode }) => <div className="card text-center text-sm text-slate-500">{children}</div>;
export const Badge = ({ children, tone = "slate" }: { children: ReactNode; tone?: "slate" | "mint" | "amber" | "red" }) => {
  const t = { slate: "bg-slate-100 text-slate-700", mint: "bg-mint-soft text-teal-800", amber: "bg-amber-100 text-amber-800", red: "bg-red-100 text-red-700" }[tone];
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${t}`}>{children}</span>;
};
