import {
  Document,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  BorderStyle,
  TabStopPosition,
  TabStopType,
  Packer,
} from "docx";

/* ─── Template Config Types ─── */

export interface TemplateConfig {
  font: string;
  nameFontSize: number;       // half-points (32 = 16pt)
  contactFontSize: number;
  headingFontSize: number;
  bodyFontSize: number;
  subFontSize: number;
  lineSpacing: number;        // spacing.after in twips
  sectionSpacing: number;     // spacing.before for sections
  margins: { top: number; bottom: number; left: number; right: number }; // twips
  headerAlignment: "left" | "center" | "right";
  showDividers: boolean;
  dividerColor: string;       // hex without #
  sectionOrder: SectionKey[];
  hiddenSections: SectionKey[];
  nameUppercase: boolean;
  headingUppercase: boolean;
  contactSeparator: string;
}

export type SectionKey = "summary" | "skills" | "experience" | "education" | "certificates";

export const DEFAULT_TEMPLATE_CONFIG: TemplateConfig = {
  font: "Calibri",
  nameFontSize: 32,
  contactFontSize: 18,
  headingFontSize: 22,
  bodyFontSize: 20,
  subFontSize: 18,
  lineSpacing: 120,
  sectionSpacing: 240,
  margins: { top: 720, bottom: 720, left: 720, right: 720 },
  headerAlignment: "center",
  showDividers: true,
  dividerColor: "000000",
  sectionOrder: ["summary", "skills", "experience", "education", "certificates"],
  hiddenSections: [],
  nameUppercase: true,
  headingUppercase: true,
  contactSeparator: "  |  ",
};

/* ─── Resume Data Types ─── */

interface ResumeContact {
  name: string;
  address: string;
  email: string;
  phone: string;
  linkedin: string;
}

interface ResumeExperience {
  jobTitle: string;
  jobType: string;
  companyName: string;
  companyLocation: string;
  startDate: string;
  endDate: string;
  bullets: { content: string }[];
}

interface ResumeEducation {
  universityName: string;
  universityDegree: string;
  universityLocation: string;
  enterDate: string;
  gradDate: string;
}

interface ResumeCertificate {
  certificateName: string;
}

interface ResumeData {
  contact: ResumeContact;
  summary: string;
  skills: Record<string, string>[];
  experiences: ResumeExperience[];
  educations: ResumeEducation[];
  certificates: ResumeCertificate[];
}

/* ─── Helpers ─── */

function alignmentFromString(a: string): (typeof AlignmentType)[keyof typeof AlignmentType] {
  if (a === "left") return AlignmentType.LEFT;
  if (a === "right") return AlignmentType.RIGHT;
  return AlignmentType.CENTER;
}

function divider(cfg: TemplateConfig) {
  if (!cfg.showDividers) return null;
  return new Paragraph({
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 6, color: cfg.dividerColor },
    },
    spacing: { after: 100 },
  });
}

function heading(text: string, cfg: TemplateConfig) {
  return new Paragraph({
    children: [
      new TextRun({
        text: cfg.headingUppercase ? text.toUpperCase() : text,
        bold: true,
        size: cfg.headingFontSize,
        font: cfg.font,
      }),
    ],
    heading: HeadingLevel.HEADING_2,
    spacing: { before: cfg.sectionSpacing, after: 80 },
  });
}

/* ─── Section Builders ─── */

function buildHeader(data: ResumeData, cfg: TemplateConfig): Paragraph[] {
  const out: Paragraph[] = [];

  out.push(
    new Paragraph({
      children: [
        new TextRun({
          text: cfg.nameUppercase ? data.contact.name.toUpperCase() : data.contact.name,
          bold: true,
          size: cfg.nameFontSize,
          font: cfg.font,
        }),
      ],
      alignment: alignmentFromString(cfg.headerAlignment),
      spacing: { after: 40 },
    })
  );

  const contactParts = [
    data.contact.address,
    data.contact.email,
    data.contact.phone,
    data.contact.linkedin,
  ].filter(Boolean);

  out.push(
    new Paragraph({
      children: [
        new TextRun({
          text: contactParts.join(cfg.contactSeparator),
          size: cfg.contactFontSize,
          font: cfg.font,
        }),
      ],
      alignment: alignmentFromString(cfg.headerAlignment),
      spacing: { after: cfg.lineSpacing },
    })
  );

  return out;
}

function buildSummary(data: ResumeData, cfg: TemplateConfig): Paragraph[] {
  const out: Paragraph[] = [];
  const d = divider(cfg);
  if (d) out.push(d);
  out.push(heading("Professional Summary", cfg));
  out.push(
    new Paragraph({
      children: [new TextRun({ text: data.summary, size: cfg.bodyFontSize, font: cfg.font })],
      spacing: { after: cfg.lineSpacing },
    })
  );
  return out;
}

function buildSkills(data: ResumeData, cfg: TemplateConfig): Paragraph[] {
  const out: Paragraph[] = [];
  const d = divider(cfg);
  if (d) out.push(d);
  out.push(heading("Technical Skills", cfg));
  for (const skillObj of data.skills) {
    const category = Object.keys(skillObj)[0];
    const skillsLine = skillObj[category];
    out.push(
      new Paragraph({
        children: [
          new TextRun({ text: `${category}: `, bold: true, size: cfg.bodyFontSize, font: cfg.font }),
          new TextRun({ text: skillsLine, size: cfg.bodyFontSize, font: cfg.font }),
        ],
        spacing: { after: 40 },
      })
    );
  }
  return out;
}

function buildExperience(data: ResumeData, cfg: TemplateConfig): Paragraph[] {
  const out: Paragraph[] = [];
  const d = divider(cfg);
  if (d) out.push(d);
  out.push(heading("Professional Experience", cfg));
  for (const exp of data.experiences) {
    out.push(
      new Paragraph({
        children: [
          new TextRun({ text: exp.jobTitle, bold: true, size: cfg.bodyFontSize, font: cfg.font }),
          new TextRun({ text: ` | ${exp.companyName}`, size: cfg.bodyFontSize, font: cfg.font }),
        ],
        tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
        spacing: { before: cfg.lineSpacing, after: 20 },
      })
    );
    out.push(
      new Paragraph({
        children: [
          new TextRun({ text: exp.companyLocation, italics: true, size: cfg.subFontSize, font: cfg.font }),
          new TextRun({ text: `  |  ${exp.startDate} - ${exp.endDate}`, italics: true, size: cfg.subFontSize, font: cfg.font }),
          exp.jobType
            ? new TextRun({ text: `  |  ${exp.jobType}`, italics: true, size: cfg.subFontSize, font: cfg.font })
            : new TextRun({ text: "" }),
        ],
        spacing: { after: 60 },
      })
    );
    for (const bullet of exp.bullets || []) {
      out.push(
        new Paragraph({
          children: [new TextRun({ text: bullet.content, size: cfg.bodyFontSize, font: cfg.font })],
          bullet: { level: 0 },
          spacing: { after: 20 },
        })
      );
    }
  }
  return out;
}

function buildEducation(data: ResumeData, cfg: TemplateConfig): Paragraph[] {
  const out: Paragraph[] = [];
  const d = divider(cfg);
  if (d) out.push(d);
  out.push(heading("Education", cfg));
  for (const edu of data.educations) {
    out.push(
      new Paragraph({
        children: [new TextRun({ text: edu.universityDegree, bold: true, size: cfg.bodyFontSize, font: cfg.font })],
        spacing: { before: 80, after: 20 },
      })
    );
    out.push(
      new Paragraph({
        children: [
          new TextRun({ text: edu.universityName, size: cfg.bodyFontSize, font: cfg.font }),
          new TextRun({ text: `  |  ${edu.universityLocation}`, italics: true, size: cfg.subFontSize, font: cfg.font }),
          new TextRun({ text: `  |  ${edu.enterDate} - ${edu.gradDate}`, italics: true, size: cfg.subFontSize, font: cfg.font }),
        ],
        spacing: { after: 60 },
      })
    );
  }
  return out;
}

function buildCertificates(data: ResumeData, cfg: TemplateConfig): Paragraph[] {
  if (!data.certificates || data.certificates.length === 0) return [];
  const out: Paragraph[] = [];
  const d = divider(cfg);
  if (d) out.push(d);
  out.push(heading("Certifications", cfg));
  for (const cert of data.certificates) {
    out.push(
      new Paragraph({
        children: [new TextRun({ text: cert.certificateName, size: cfg.bodyFontSize, font: cfg.font })],
        bullet: { level: 0 },
        spacing: { after: 20 },
      })
    );
  }
  return out;
}

/* ─── Section Map ─── */

const SECTION_BUILDERS: Record<SectionKey, (data: ResumeData, cfg: TemplateConfig) => Paragraph[]> = {
  summary: buildSummary,
  skills: buildSkills,
  experience: buildExperience,
  education: buildEducation,
  certificates: buildCertificates,
};

/* ─── Main Export ─── */

export async function generateResumeDocx(
  data: ResumeData,
  templateConfig?: Partial<TemplateConfig>
): Promise<Buffer> {
  const cfg: TemplateConfig = { ...DEFAULT_TEMPLATE_CONFIG, ...templateConfig };

  const children: Paragraph[] = [...buildHeader(data, cfg)];

  for (const section of cfg.sectionOrder) {
    if (cfg.hiddenSections.includes(section)) continue;
    const builder = SECTION_BUILDERS[section];
    if (builder) children.push(...builder(data, cfg));
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: cfg.margins.top,
              bottom: cfg.margins.bottom,
              left: cfg.margins.left,
              right: cfg.margins.right,
            },
          },
        },
        children,
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  return buffer as Buffer;
}
