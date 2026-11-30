"use client";

import { useActionState, useState } from "react";
import { deleteAnalysis, type DeleteState } from "@/app/(app)/analyses/actions";

/** Two-step delete: click "Delete", then confirm inline. */
export function DeleteAnalysisButton({ id, jobTitle }: { id: string; jobTitle: string }) {
  const [confirming, setConfirming] = useState(false);
  const [state, formAction, pending] = useActionState<DeleteState, FormData>(deleteAnalysis, {});

  if (!confirming) {
    return (
      <div className="flex flex-col items-end gap-1">
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-500 transition hover:bg-rose-50 hover:text-rose-700"
          aria-label={`Delete analysis for ${jobTitle}`}
        >
          Delete
        </button>
        {state.error && <p className="text-xs text-rose-600">{state.error}</p>}
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-wrap items-center justify-end gap-2">
      <input type="hidden" name="id" value={id} />
      <span className="text-sm text-slate-600">Delete permanently?</span>
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-rose-600 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
      >
        {pending ? "Deleting…" : "Delete"}
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => setConfirming(false)}
        className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
      >
        Cancel
      </button>
    </form>
  );
}
