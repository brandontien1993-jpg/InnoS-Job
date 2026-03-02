"use client";

import type { TemplateConfig, SectionKey } from "@/lib/generate-docx";

/* ─── Sample data for the preview ─── */
const SAMPLE = {
  contact: {
    name: "John Doe",
    address: "123 Main St, San Francisco, CA 94105",
    email: "john.doe@email.com",
    phone: "(555) 123-4567",
    linkedin: "linkedin.com/in/johndoe",
  },
  summary:
    "Results-driven software engineer with 5+ years of experience designing, developing, and deploying full-stack web applications. Proficient in React, Node.js, TypeScript, and cloud platforms. Adept at collaborating with cross-functional teams to deliver scalable, high-quality solutions.",
  skills: [
    { "Languages": "TypeScript, JavaScript, Python, SQL, HTML, CSS" },
    { "Frameworks": "React, Next.js, Node.js, Express, Tailwind CSS" },
    { "Tools & Platforms": "AWS, Docker, Git, PostgreSQL, Redis, CI/CD" },
  ],
  experiences: [
    {
      jobTitle: "Senior Software Engineer",
      jobType: "Full-time",
      companyName: "TechCorp Inc.",
      companyLocation: "San Francisco, CA",
      startDate: "Jan 2022",
      endDate: "Present",
      bullets: [
        { content: "Led development of a microservices architecture serving 2M+ daily active users, reducing API response times by 40%." },
        { content: "Mentored a team of 4 junior developers, conducting code reviews and establishing best practices." },
        { content: "Designed and implemented a real-time notification system using WebSockets and Redis pub/sub." },
      ],
    },
    {
      jobTitle: "Software Engineer",
      jobType: "Full-time",
      companyName: "StartupXYZ",
      companyLocation: "Austin, TX",
      startDate: "Jun 2019",
      endDate: "Dec 2021",
      bullets: [
        { content: "Built and maintained 15+ RESTful APIs supporting mobile and web clients with 99.9% uptime." },
        { content: "Migrated legacy codebase from JavaScript to TypeScript, reducing production bugs by 30%." },
      ],
    },
  ],
  educations: [
    {
      universityDegree: "B.S. Computer Science",
      universityName: "University of California, Berkeley",
      universityLocation: "Berkeley, CA",
      enterDate: "Aug 2015",
      gradDate: "May 2019",
    },
  ],
  certificates: [
    { certificateName: "AWS Certified Solutions Architect - Associate" },
    { certificateName: "Google Cloud Professional Data Engineer" },
  ],
};

const SECTION_TITLES: Record<SectionKey, string> = {
  summary: "Professional Summary",
  skills: "Technical Skills",
  experience: "Professional Experience",
  education: "Education",
  certificates: "Certifications",
};

/* ─── Section renderers ─── */

function SummarySection({ cfg }: { cfg: TemplateConfig }) {
  return (
    <div>
      <p style={{ fontSize: cfg.bodyFontSize / 2, lineHeight: 1.5 }}>{SAMPLE.summary}</p>
    </div>
  );
}

function SkillsSection({ cfg }: { cfg: TemplateConfig }) {
  return (
    <div className="space-y-0.5">
      {SAMPLE.skills.map((s, i) => {
        const obj = s as unknown as Record<string, string>;
        const cat = Object.keys(obj)[0];
        return (
          <p key={i} style={{ fontSize: cfg.bodyFontSize / 2, lineHeight: 1.5 }}>
            <strong>{cat}:</strong> {obj[cat]}
          </p>
        );
      })}
    </div>
  );
}

function ExperienceSection({ cfg }: { cfg: TemplateConfig }) {
  return (
    <div className="space-y-3">
      {SAMPLE.experiences.map((exp, i) => (
        <div key={i}>
          <p style={{ fontSize: cfg.bodyFontSize / 2 }}>
            <strong>{exp.jobTitle}</strong>
            <span className="opacity-80"> | {exp.companyName}</span>
          </p>
          <p className="opacity-60" style={{ fontSize: cfg.subFontSize / 2, fontStyle: "italic" }}>
            {exp.companyLocation}  |  {exp.startDate} - {exp.endDate}  |  {exp.jobType}
          </p>
          <ul className="list-disc ml-5 mt-1 space-y-0.5">
            {exp.bullets.map((b, j) => (
              <li key={j} style={{ fontSize: cfg.bodyFontSize / 2, lineHeight: 1.4 }}>{b.content}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function EducationSection({ cfg }: { cfg: TemplateConfig }) {
  return (
    <div className="space-y-2">
      {SAMPLE.educations.map((edu, i) => (
        <div key={i}>
          <p style={{ fontSize: cfg.bodyFontSize / 2 }}><strong>{edu.universityDegree}</strong></p>
          <p className="opacity-60" style={{ fontSize: cfg.subFontSize / 2, fontStyle: "italic" }}>
            {edu.universityName}  |  {edu.universityLocation}  |  {edu.enterDate} - {edu.gradDate}
          </p>
        </div>
      ))}
    </div>
  );
}

function CertificatesSection({ cfg }: { cfg: TemplateConfig }) {
  return (
    <ul className="list-disc ml-5 space-y-0.5">
      {SAMPLE.certificates.map((c, i) => (
        <li key={i} style={{ fontSize: cfg.bodyFontSize / 2, lineHeight: 1.4 }}>{c.certificateName}</li>
      ))}
    </ul>
  );
}

const SECTION_RENDERERS: Record<SectionKey, React.FC<{ cfg: TemplateConfig }>> = {
  summary: SummarySection,
  skills: SkillsSection,
  experience: ExperienceSection,
  education: EducationSection,
  certificates: CertificatesSection,
};

/* ─── Main Preview ─── */

export function ResumePreview({ config }: { config: TemplateConfig }) {
  const alignMap = { left: "left" as const, center: "center" as const, right: "right" as const };
  const align = alignMap[config.headerAlignment] || "center";
  const name = config.nameUppercase ? SAMPLE.contact.name.toUpperCase() : SAMPLE.contact.name;
  const contactLine = [SAMPLE.contact.address, SAMPLE.contact.email, SAMPLE.contact.phone, SAMPLE.contact.linkedin]
    .filter(Boolean)
    .join(config.contactSeparator);

  // Approximate twips -> px: 1 inch = 1440 twips = 96px, so 1 twip = 0.0667px
  const px = (twips: number) => Math.round(twips * 0.0667);

  return (
    <div className="border border-slate-600/50 rounded-lg overflow-hidden bg-white shadow-xl shadow-black/30">
      {/* "Page" */}
      <div
        style={{
          fontFamily: config.font,
          padding: `${px(config.margins.top)}px ${px(config.margins.right)}px ${px(config.margins.bottom)}px ${px(config.margins.left)}px`,
          color: "#1a1a1a",
          minHeight: 500,
        }}
      >
        {/* Header */}
        <div style={{ textAlign: align, marginBottom: px(config.lineSpacing) }}>
          <h1
            style={{
              fontSize: config.nameFontSize / 2,
              fontWeight: 700,
              lineHeight: 1.2,
              marginBottom: 4,
              letterSpacing: config.nameUppercase ? "0.05em" : undefined,
            }}
          >
            {name}
          </h1>
          <p style={{ fontSize: config.contactFontSize / 2, color: "#555", lineHeight: 1.4 }}>
            {contactLine}
          </p>
        </div>

        {/* Sections */}
        {config.sectionOrder.map((key) => {
          if (config.hiddenSections.includes(key)) return null;
          const Renderer = SECTION_RENDERERS[key];
          if (!Renderer) return null;
          const title = config.headingUppercase
            ? SECTION_TITLES[key].toUpperCase()
            : SECTION_TITLES[key];

          return (
            <div key={key} style={{ marginTop: px(config.sectionSpacing) }}>
              {config.showDividers && (
                <hr
                  style={{
                    border: "none",
                    borderTop: `1px solid #${config.dividerColor}`,
                    marginBottom: 8,
                  }}
                />
              )}
              <h2
                style={{
                  fontSize: config.headingFontSize / 2,
                  fontWeight: 700,
                  marginBottom: 6,
                  letterSpacing: config.headingUppercase ? "0.03em" : undefined,
                }}
              >
                {title}
              </h2>
              <Renderer cfg={config} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
