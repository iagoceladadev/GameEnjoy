import { createClient } from "@supabase/supabase-js";

/**
 * Cliente administrativo exclusivo de servidor (usa SUPABASE_SERVICE_ROLE_KEY).
 * Se utiliza únicamente en operaciones privilegiadas como la eliminación de cuenta.
 */
export function createAdminSupabaseClient() {
  if (typeof window !== "undefined") {
    throw new Error("createAdminSupabaseClient solo puede ejecutarse en el servidor.");
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceRoleKey || url.includes("tu-proyecto.supabase.co")) {
    return null;
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
