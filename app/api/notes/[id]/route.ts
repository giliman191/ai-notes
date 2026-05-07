import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Neautentificat." }, { status: 401 });
  }

  const { data: existing, error: selectError } = await supabase
    .from("notes")
    .select("id, user_id")
    .eq("id", params.id)
    .maybeSingle();

  if (selectError) {
    return NextResponse.json(
      { error: "Eroare la verificarea notiței." },
      { status: 500 }
    );
  }

  if (!existing || existing.user_id !== user.id) {
    return NextResponse.json({ error: "Notița nu a fost găsită." }, { status: 404 });
  }

  const { error: deleteError } = await supabase
    .from("notes")
    .delete()
    .eq("id", params.id);

  if (deleteError) {
    return NextResponse.json(
      { error: "Nu s-a putut șterge notița." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
