import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"
import { buildResumePrompt } from "@/lib/resume-prompt"

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const { profileId, jobDescription } = body

  if (!profileId || !jobDescription) {
    return NextResponse.json(
      { error: "Missing profile or job description" },
      { status: 400 }
    )
  }

  // Look up the full profile from the database
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", profileId)
    .single()

  if (error || !profile) {
    return NextResponse.json(
      { error: "Profile not found" },
      { status: 404 }
    )
  }

  // Fetch user's custom prompt from settings
  const { data: settings } = await supabase
    .from("user_settings")
    .select("custom_prompt")
    .eq("user_id", user.id)
    .single()

  const prompt = buildResumePrompt(profile, jobDescription, settings?.custom_prompt)

  return NextResponse.json({ success: true, prompt })
}
