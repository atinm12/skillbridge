"use client";

import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Requirement, RequirementStatus } from "@/lib/schema";
import { STATUS, STATUS_ORDER, countByStatus } from "@/lib/status";

type Row = { group: string; total: number } & Record<RequirementStatus, number> & {
    names: Record<RequirementStatus, string[]>;
  };

const INK = { primary: "#0f172a", secondary: "#475569", muted: "#94a3b8", grid: "#e2e8f0" };

/**
 * Horizontal stacked bars: one row per priority (Required / Preferred), split by status.
 * Answers "are my gaps in the things this job actually requires?"
 */
export function SkillBreakdownChart({ requirements }: { requirements: Requirement[] }) {
  const rows: Row[] = (["required", "preferred"] as const)
    .map((importance) => {
      const reqs = requirements.filter((r) => r.importance === importance);
      const names = { strong: [], developing: [], missing: [] } as Row["names"];
      for (const r of reqs) names[r.status].push(r.skill);
      return {
        group: importance === "required" ? "Required" : "Preferred",
        total: reqs.length,
        ...countByStatus(reqs),
        names,
      };
    })
    .filter((row) => row.total > 0);

  const totals = countByStatus(requirements);
  const max = Math.max(...rows.map((r) => r.total));

  return (
    <div>
      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm" aria-label="Legend">
        {STATUS_ORDER.map((s) => (
          <li key={s} className="flex items-center gap-2 text-slate-600">
            <span className="h-3 w-3 rounded-sm" style={{ background: STATUS[s].hex }} />
            {STATUS[s].label}
            <span className="font-semibold tabular-nums text-slate-900">{totals[s]}</span>
          </li>
        ))}
      </ul>

      <div className="mt-4" style={{ height: rows.length * 64 + 36 }} role="img" aria-label={describe(rows)}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 8, bottom: 0, left: 0 }} barCategoryGap={14}>
            <CartesianGrid horizontal={false} stroke={INK.grid} strokeWidth={1} />
            <XAxis
              type="number"
              domain={[0, max]}
              allowDecimals={false}
              tickCount={Math.min(max, 6) + 1}
              tick={{ fill: INK.muted, fontSize: 12 }}
              axisLine={{ stroke: INK.grid }}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="group"
              width={78}
              tick={{ fill: INK.secondary, fontSize: 13, fontWeight: 500 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip cursor={{ fill: "rgba(15,23,42,0.04)" }} content={<BreakdownTooltip />} />
            {STATUS_ORDER.map((s) => (
              <Bar key={s} dataKey={s} name={STATUS[s].label} stackId="skills" fill={STATUS[s].hex} stroke="#ffffff" strokeWidth={2} isAnimationActive={false}>
                <LabelList
                  dataKey={s}
                  position="center"
                  formatter={(v) => (Number(v) > 0 ? v : "")}
                  fill={s === "developing" ? "#0b0b0b" : "#ffffff"}
                  fontSize={12}
                  fontWeight={600}
                />
              </Bar>
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function describe(rows: Row[]) {
  return rows
    .map((r) => `${r.group}: ${r.strong} strong, ${r.developing} developing, ${r.missing} missing`)
    .join(". ");
}

function BreakdownTooltip({ active, payload }: { active?: boolean; payload?: { payload: Row }[] }) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  return (
    <div className="max-w-xs rounded-xl border border-slate-200 bg-white p-3 text-sm shadow-lg">
      <p className="font-semibold text-slate-900">
        {row.group} skills <span className="font-normal text-slate-500">· {row.total}</span>
      </p>
      <ul className="mt-2 space-y-1.5">
        {STATUS_ORDER.filter((s) => row[s] > 0).map((s) => (
          <li key={s} className="flex gap-2">
            <span className="mt-1.5 h-0.5 w-3 shrink-0 rounded" style={{ background: STATUS[s].hex }} />
            <span className="text-slate-600">
              <span className="font-semibold tabular-nums text-slate-900">{row[s]}</span> {STATUS[s].label.toLowerCase()}:{" "}
              {row.names[s].join(", ")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
