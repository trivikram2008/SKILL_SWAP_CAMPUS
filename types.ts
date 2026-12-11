export const CATEGORIES = ["Programming","Web Development","Data & AI","Design","Productivity Tools","Communication","Languages","Academics","Other"] as const;
export const LEVELS = ["Beginner","Intermediate","Advanced"] as const;
export type Direction = "teach" | "learn";
export interface Profile { id:string; full_name:string; institution:string|null; department:string|null; year:string|null; bio:string|null; availability:string|null; }
export interface UserSkill { id:string; user_id:string; direction:Direction; proficiency:string|null; description:string|null; skills:{id:string;name:string;category:string}; }
export interface ExchangeRequest { id:string; sender_id:string; receiver_id:string; message:string|null; mode:string; preferred_time:string|null; status:string; created_at:string;
  teach:{name:string}; learn:{name:string}; sender:{full_name:string}; receiver:{full_name:string}; }
