import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search") || "";
  const sort = searchParams.get("sort") || "created_at";
  const order = searchParams.get("order") || "desc";
  const status = searchParams.get("status") || "";
  const date = searchParams.get("date") || ""; // YYYY-MM-DD

  let query = supabase
    .from("jobs")
    .select("*, profiles(id, first_name, last_name)")
    .eq("user_id", user.id);

  if (status && status !== "all") {
    query = query.eq("status", status);
  }

  if (date) {
    query = query.gte("created_at", `${date}T00:00:00.000Z`)
                 .lt("created_at", `${date}T23:59:59.999Z`);
  }

  if (search) {
    query = query.or(
      `title.ilike.%${search}%,company.ilike.%${search}%,location.ilike.%${search}%`
    );
  }

  const ascending = order === "asc";
  query = query.order(sort, { ascending });

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, data });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { data, error } = await supabase
    .from("jobs")
    .insert({
      user_id: user.id,
      title: body.title || body.jobTitle,
      company: body.company || body.companyName || null,
      location: body.location || null,
      description: body.description || body.jobDescription || null,
      url: body.url || body.jobLink || null,
      status: body.status || "saved",
      applied_date: body.applied_date || null,
      notes: body.notes || null,
      profile_id: body.profile_id || null,
    })
    .select("*, profiles(id, first_name, last_name)")
    .single();

  if (error) return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  return NextResponse.json({ success: true, message: "Application saved", data }, { status: 201 });
}
