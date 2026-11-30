"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";

export type DeleteState = { error?: string };

/** Deletes one of the signed-in student's analyses. RLS guarantees they can only delete their own. */
export async function deleteAnalysis(_prev: DeleteState, formData: FormData): Promise<DeleteState> {
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return { error: "That analysis couldn't be found." };

  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("analyses").delete().eq("id", id.data).select("id");

  if (error) {
    console.error("Deleting analysis failed:", error);
    return { error: "Couldn't delete this analysis. Please try again." };
  }
  if (!data?.length) return { error: "That analysis was already deleted." };

  revalidatePath("/dashboard");
  redirect("/dashboard");
}
