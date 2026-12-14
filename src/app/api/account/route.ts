import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const VALID_CONFIRMATIONS = new Set(["ELIMINAR", "DELETE"]);

export async function DELETE(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "supabase_not_configured" },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: { confirmation?: string } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const confirmation = (body.confirmation ?? "").trim().toUpperCase();
  if (!VALID_CONFIRMATIONS.has(confirmation)) {
    return NextResponse.json(
      { error: "confirmation_mismatch" },
      { status: 400 }
    );
  }

  const adminClient = createAdminSupabaseClient();
  if (!adminClient) {
    return NextResponse.json(
      { error: "admin_not_configured" },
      { status: 503 }
    );
  }

  // Al eliminar el usuario en auth.users, ON DELETE CASCADE borra profiles y todas sus tablas.
  const { error: deleteError } = await adminClient.auth.admin.deleteUser(user.id);
  if (deleteError) {
    console.error("Account deletion failed:", deleteError.message);
    return NextResponse.json({ error: "delete_failed" }, { status: 500 });
  }

  await supabase.auth.signOut();
  return NextResponse.json({ deleted: true });
}
