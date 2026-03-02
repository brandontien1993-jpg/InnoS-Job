import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"
import OpenAI from "openai"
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
  const { profileId, jobDescription, jobTitle, companyName } = body

  if (!profileId || !jobDescription) {
    return NextResponse.json(
      { error: "Missing profile or job description" },
      { status: 400 }
    )
  }

  // Look up the full profile from the database
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", profileId)
    .single()

  if (profileError || !profile) {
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

  try {
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    })

    const prompt = buildResumePrompt(profile, jobDescription, settings?.custom_prompt)

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are a professional resume writer. Return only valid JSON.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 4000,
    })

    const responseText = completion.choices[0]?.message?.content || ""

    // Extract JSON from potential markdown code blocks
    let jsonStr = responseText
    const jsonMatch = responseText.match(/```(?:json)?\s*([\s\S]*?)```/)
    if (jsonMatch) {
      jsonStr = jsonMatch[1].trim()
    }

    const resumeJson = JSON.parse(jsonStr)

    return NextResponse.json({
      success: true,
      resumeJson,
      jobTitle,
      companyName,
    })
  } catch (error) {
    console.error("Resume generation error:", error)
    return NextResponse.json(
      { error: "Failed to generate resume. Please check your OpenAI API key." },
      { status: 500 }
    )
  }
}
