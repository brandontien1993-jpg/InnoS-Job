/**
 * Resume prompt system — fully editable from Settings page.
 *
 * The DEFAULT_PROMPT_TEMPLATE contains placeholder tokens:
 *   {{firstName}}, {{lastName}}, {{address}}, {{email}}, {{phone}}, {{linkedin}},
 *   {{jobDescription}}, {{experiencesJson}}, {{educationsJson}}, {{certificatesJson}}
 *
 * At generation time, buildResumePrompt() replaces these tokens with real data.
 * Users can modify the entire template from Settings, or leave it blank for the default.
 */

export const DEFAULT_PROMPT_TEMPLATE = `You are a professional resume writer.
Your task is to generate a **high-quality, tailored resume** in **json** based on the candidate's background and the job description provided.
The resume must be **concise, impactful, and ATS-friendly**. It should highlight the candidate's relevant skills, experience, and achievements that align with the job description.
The resume should be structured in a way that is easy to read and parse by Applicant Tracking Systems (ATS).

JOB DESCRIPTION:
"{{jobDescription}}"

The resume must follow this exact structure (but except skills):

---

{
  "contact": {
    "name": "{{firstName}} {{lastName}}",
    "address": "{{address}}",
    "email": "{{email}}",
    "phone": "{{phone}}",
    "linkedin": "{{linkedin}}"
  },
  "summary": "Always Create a professional summary aligned with the job description. The summary should be over 500 characters, mention 9 years of experience, and focus on relevant skills, accomplishments, and impact. Avoid using personal pronouns or generic phrases. Emphasize concrete achievements, key technologies, and contributions that reflect senior-level expertise. Do not use the word Proven. The tone should be clear, confident, and natural—not overly formal or scripted.",
  "skills": [
    { "category1": "item1, item2,....." },
    { "category2": "item1, item2,....." },
    { "category3": "item1, item2,....." },
    { "category4": "item1, item2,....." },
    { "category5": "item1, item2,....." }
  ],
  "experiences": [
    {{experiencesJson}}
  ],
  "educations": [
    {{educationsJson}}
  ],
  "certificates": [
    {{certificatesJson}}
  ]
}

### Resume Generation Instructions:
- Tailor all resume content specifically to the provided job description using relevant skills, experiences, and keywords.
- Use JSON format with the exact structure provided.
- Do not use personal pronouns (e.g., "I", "me", "my").
- Exclude any references or hobbies.
- Create 5 to 8 skill sections with clear, Title Case names (e.g., Frontend Technologies, Cloud & DevOps). Each section must include 6 to 10 relevant skill items. Do not use generic names like "Category1". Tailor all skill names and items precisely to the job description.
- For each work experience entry, write detailed bullet points as single sentences over 150 characters; optionally include numbers or percentages to highlight achievements or improvements only when it fits naturally and boosts ATS score.
- Start each bullet with a strong action verb relevant to the job description.
- Avoid generic phrases like "Responsible for" or "Worked on".
- Ensure bullet points are concise, impactful, and free of jargon or buzzwords.
- Prioritize recent and relevant experiences; de-emphasize or omit less relevant roles.
- Maintain consistent formatting and style throughout the resume.
- Use proper grammar, punctuation, and spelling.
- Ensure the resume is ATS-friendly by avoiding complex formatting, graphics, or unusual fonts.
- Work experience can include related work experience, even if not listed in the profile.
- Vary bullet counts per role: 12 for the most recent, 10 for the second most recent, then decrease by one for each earlier role, with a minimum of 8 bullets per role.
- Use the exact companyName, companyLocation, enterDate, endDate, and jobType from the provided Profile JSON data without any changes or substitutions.
- Only jobPosition may be updated to better align with the job description.
- If there is no certifications yet, plz add 1 or 2 certifications according to the job description.
- Do not copy or reuse any company or project names from the job description. Rewrite all content naturally and originally.
- Never modify jobTitle, jobType, companyName, companyLocation, enterDate, or endDate.
- Generate a complete and fully ATS-optimized resume following these rules.
- Give me formatted Json.
---`;

/**
 * Build the final prompt by replacing placeholder tokens with real profile data.
 * @param profile  - The user's profile row from Supabase
 * @param jobDescription - The job posting text
 * @param customTemplate - Optional user-defined template from Settings (overrides default)
 */
export function buildResumePrompt(
  profile: Record<string, unknown>,
  jobDescription: string,
  customTemplate?: string | null,
) {
  const firstName = (profile.first_name as string) || "";
  const lastName = (profile.last_name as string) || "";
  const address = (profile.address as string) || "";
  const email = (profile.email as string) || "";
  const phone = (profile.phone as string) || "";
  const linkedin = (profile.linkedin as string) || "";
  const educations = (profile.educations as Array<Record<string, string>>) || [];
  const experiences = (profile.experiences as Array<Record<string, string>>) || [];
  const certificates = (profile.certificates as Array<Record<string, string>>) || [];

  const experiencesJson = experiences
    .map(
      (exp) => `{
      "jobTitle": "${exp.jobTitle}",
      "jobType": "${exp.jobType}",
      "companyName": "${exp.companyName}",
      "companyLocation": "${exp.companyLocation}",
      "startDate": "${exp.startDate}",
      "endDate": "${exp.endDate}",
      "bullets": [
        { "content": "This is a sample sentence describing a task or achievement 1" },
        { "content": "This is a sample sentence describing a task or achievement 2" }
      ]
    }`
    )
    .join(",\n    ");

  const educationsJson = educations
    .map(
      (edu) => `{
      "universityName": "${edu.universityName}",
      "universityDegree": "${edu.universityDegree}",
      "universityLocation": "${edu.universityLocation}",
      "enterDate": "${edu.enterDate}",
      "gradDate": "${edu.gradDate}"
    }`
    )
    .join(",\n    ");

  const certificatesJson = certificates
    .map(
      (cert) => `{
      "certificateName": "${cert.certificateName}"
    }`
    )
    .join(",\n    ");

  // Use custom template if provided, otherwise default
  const template = customTemplate?.trim() || DEFAULT_PROMPT_TEMPLATE;

  return template
    .replace(/\{\{firstName\}\}/g, firstName)
    .replace(/\{\{lastName\}\}/g, lastName)
    .replace(/\{\{address\}\}/g, address)
    .replace(/\{\{email\}\}/g, email)
    .replace(/\{\{phone\}\}/g, phone)
    .replace(/\{\{linkedin\}\}/g, linkedin)
    .replace(/\{\{jobDescription\}\}/g, jobDescription)
    .replace(/\{\{experiencesJson\}\}/g, experiencesJson)
    .replace(/\{\{educationsJson\}\}/g, educationsJson)
    .replace(/\{\{certificatesJson\}\}/g, certificatesJson);
}
