import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();

  // Build update object dynamically so partial updates work
  const allowed = [
    "title", "company", "location", "description", "url",
    "status", "notes", "applied_date", "profile_id",
    "checked", "resume_json", "resume_file_name",
  ];
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const key of allowed) {
    if (key in body) updates[key] = body[key];
  }
  // Support legacy field names from old frontend
  if ("jobTitle" in body) updates.title = body.jobTitle;
  if ("companyName" in body) updates.company = body.companyName;
  if ("jobDescription" in body) updates.description = body.jobDescription;
  if ("jobLink" in body) updates.url = body.jobLink;

  const { data, error } = await supabase
    .from("jobs")
    .update(updates)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*, profiles(id, first_name, last_name)")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { error } = await supabase
    .from("jobs")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
