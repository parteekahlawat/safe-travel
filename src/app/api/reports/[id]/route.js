import { getSupabase } from "@/lib/supabase-server";
import { NextResponse } from "next/server";

export async function PATCH(request, { params }) {
  const supabase = getSupabase();
  if (!supabase)
    return NextResponse.json({ error: "Not configured" }, { status: 503 });

  const { id } = await params;
  const body = await request.json();
  const { vote_type, user_id } = body;

  const { error: voteError } = await supabase.from("votes").upsert(
    { report_id: id, user_id, vote_type },
    { onConflict: "report_id,user_id" }
  );

  if (voteError) {
    return NextResponse.json({ error: voteError.message }, { status: 500 });
  }

  const field = vote_type === "up" ? "upvotes" : "downvotes";
  const { data: report } = await supabase
    .from("reports")
    .select(field)
    .eq("id", id)
    .single();

  if (report) {
    await supabase
      .from("reports")
      .update({ [field]: report[field] + 1 })
      .eq("id", id);
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(request, { params }) {
  const supabase = getSupabase();
  if (!supabase)
    return NextResponse.json({ error: "Not configured" }, { status: 503 });

  const { id } = await params;

  const { error } = await supabase.from("reports").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
