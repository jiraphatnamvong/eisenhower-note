import type { SupabaseClient } from "@supabase/supabase-js";

import { createClient } from "@/lib/supabase/client";

import type { Tag } from "./types";

// Tags have no UI yet (M5 uses them only for full-fidelity export, FR-P1).

export async function listTags(
  client: SupabaseClient = createClient(),
): Promise<Tag[]> {
  const { data, error } = await client.from("tags").select("*").order("name");
  if (error) throw new Error(error.message);
  return (data ?? []) as Tag[];
}
