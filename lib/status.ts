import type { Requirement, RequirementStatus } from "./schema";

/** Shared status metadata so the chart, badges, and lists always agree. */
export const STATUS: Record<
  RequirementStatus,
  { label: string; description: string; hex: string; icon: string; iconClass: string }
> = {
  strong: {
    label: "Strong",
    description: "Clearly shown in your coursework, projects, or experience",
    hex: "#0ca30c",
    icon: "✓",
    iconClass: "bg-strong text-white",
  },
  developing: {
    label: "Developing",
    description: "Some exposure, but limited depth in your profile",
    hex: "#fab219",
    icon: "~",
    iconClass: "bg-developing text-slate-950",
  },
  missing: {
    label: "Missing",
    description: "Not shown in your profile yet",
    hex: "#d03b3b",
    icon: "✕",
    iconClass: "bg-missing text-white",
  },
};

export const STATUS_ORDER: RequirementStatus[] = ["strong", "developing", "missing"];

export function countByStatus(reqs: Requirement[]) {
  const counts: Record<RequirementStatus, number> = { strong: 0, developing: 0, missing: 0 };
  for (const r of reqs) counts[r.status]++;
  return counts;
}
