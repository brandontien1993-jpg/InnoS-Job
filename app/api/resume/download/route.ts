import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { generateResumeDocx } from "@/lib/generate-docx";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { resumeJson, fileName } = body;

  if (!resumeJson) {
    return NextResponse.json(
      { error: "Missing resume data" },
      { status: 400 }
    );
  }

  try {
    // Fetch user's template config from settings
    const { data: settings } = await supabase
      .from("user_settings")
      .select("docx_template_config")
      .eq("user_id", user.id)
      .single();

    const templateConfig = settings?.docx_template_config ?? undefined;

    const buffer = await generateResumeDocx(resumeJson, templateConfig);
    const safeName = (fileName || "resume")
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9\-]/g, "");

    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${safeName}.docx"`,
      },
    });
  } catch (error) {
    console.error("DOCX generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate .docx file" },
      { status: 500 }
    );
  }
}
