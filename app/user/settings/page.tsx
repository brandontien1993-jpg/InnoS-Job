"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Navbar from "@/components/navbar";
import { Sidebar } from "@/components/sidebar";
import SystemInitializingOverlay from "@/components/loading";
import { DEFAULT_PROMPT_TEMPLATE } from "@/lib/resume-prompt";
import {
  DEFAULT_TEMPLATE_CONFIG,
  type TemplateConfig,
  type SectionKey,
} from "@/lib/generate-docx";
import {
  HardDrive,
  Cloud,
  Database,
  RotateCcw,
  Save,
  Upload,
  Check,
  GripVertical,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  FileText,
  PanelRightOpen,
  PanelRightClose,
} from "lucide-react";
import { ResumePreview } from "@/components/resume-preview";

/* ─── Types ─── */
interface Settings {
  id: string;
  resume_storage: string;
  custom_prompt: string | null;
  resume_type: string;
  template_file_url: string | null;
  docx_template_config: Partial<TemplateConfig> | null;
}

const STORAGE_OPTIONS = [
  { value: "local", label: "Local Device", description: "Download resume files directly to your device", icon: HardDrive },
  { value: "google_cloud", label: "Google Cloud", description: "Save resumes to Google Cloud Storage (requires setup)", icon: Cloud },
  { value: "supabase_storage", label: "Supabase Storage", description: "Save resumes to your Supabase project storage", icon: Database },
];

const RESUME_TYPES = [
  { value: "default", label: "Default" },
  { value: "technical", label: "Technical" },
  { value: "creative", label: "Creative" },
  { value: "academic", label: "Academic" },
  { value: "executive", label: "Executive" },
  { value: "custom", label: "Custom Template" },
];

const FONT_OPTIONS = ["Calibri", "Arial", "Times New Roman", "Garamond", "Georgia", "Helvetica", "Cambria", "Verdana"];

const SECTION_LABELS: Record<SectionKey, string> = {
  summary: "Professional Summary",
  skills: "Technical Skills",
  experience: "Professional Experience",
  education: "Education",
  certificates: "Certifications",
};

/* ─── Component ─── */
export default function SettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [settings, setSettings] = useState<Settings | null>(null);

  // general settings
  const [customPrompt, setCustomPrompt] = useState("");
  const [resumeStorage, setResumeStorage] = useState("local");
  const [resumeType, setResumeType] = useState("default");
  const [templateFileName, setTemplateFileName] = useState<string | null>(null);

  // template config
  const [tpl, setTpl] = useState<TemplateConfig>({ ...DEFAULT_TEMPLATE_CONFIG });
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) { router.push("/auth/login"); return; }
      fetchSettings();
    });
  }, [router]);

  const fetchSettings = async () => {
    const res = await fetch("/api/settings");
    if (res.ok) {
      const data: Settings = await res.json();
      setSettings(data);
      setResumeStorage(data.resume_storage || "local");
      setCustomPrompt(data.custom_prompt || "");
      setResumeType(data.resume_type || "default");
      setTemplateFileName(data.template_file_url || null);
      if (data.docx_template_config) {
        setTpl({ ...DEFAULT_TEMPLATE_CONFIG, ...data.docx_template_config });
      }
    }
    setLoading(false);
  };

  const save = async () => {
    setSaving(true);
    setSaved(false);
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resume_storage: resumeStorage,
        custom_prompt: (customPrompt && customPrompt !== DEFAULT_PROMPT_TEMPLATE) ? customPrompt : null,
        resume_type: resumeType,
        docx_template_config: tpl,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setSettings(data);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
    setSaving(false);
  };

  const handleTemplateUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith(".docx")) { alert("Please upload a .docx file"); return; }
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const filePath = `templates/${user.id}/${Date.now()}_${file.name}`;
    const { error: uploadError } = await supabase.storage.from("resume-templates").upload(filePath, file, { upsert: true });
    if (uploadError) { alert("Upload failed: " + uploadError.message); return; }
    const { data: urlData } = supabase.storage.from("resume-templates").getPublicUrl(filePath);
    setTemplateFileName(file.name);
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ template_file_url: urlData.publicUrl }),
    });
  };

  /* Template helpers */
  const updateTpl = (partial: Partial<TemplateConfig>) => setTpl((prev) => ({ ...prev, ...partial }));

  const toggleSection = (key: SectionKey) => {
    setTpl((prev) => {
      const hidden = prev.hiddenSections.includes(key)
        ? prev.hiddenSections.filter((s) => s !== key)
        : [...prev.hiddenSections, key];
      return { ...prev, hiddenSections: hidden };
    });
  };

  const moveSection = (key: SectionKey, direction: "up" | "down") => {
    setTpl((prev) => {
      const order = [...prev.sectionOrder];
      const idx = order.indexOf(key);
      if (idx < 0) return prev;
      const target = direction === "up" ? idx - 1 : idx + 1;
      if (target < 0 || target >= order.length) return prev;
      [order[idx], order[target]] = [order[target], order[idx]];
      return { ...prev, sectionOrder: order };
    });
  };

  const resetTemplate = () => setTpl({ ...DEFAULT_TEMPLATE_CONFIG });

  if (loading) return <SystemInitializingOverlay />;

  /* ─── Shared classes ─── */
  const inputCls = "bg-slate-800/50 border-slate-700/50 text-slate-200 placeholder:text-slate-500";
  const selectTriggerCls = "bg-slate-800/50 border-slate-700/50 text-slate-300";
  const selectContentCls = "bg-slate-900 border-slate-700";
  const selectItemCls = "text-slate-300 focus:bg-slate-800 focus:text-slate-100";

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      <div className="container mx-auto p-4 relative z-10">
        <Navbar />
        <div className="grid grid-cols-12 gap-6">
          <Sidebar />
          <div className="col-span-12 md:col-span-9 lg:col-span-10">
            <div className="grid gap-6">
              <Card className="bg-slate-900/50 border-slate-700/50 backdrop-blur-sm">
                <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-700/50 pb-4">
                  <CardTitle className="text-xl font-bold text-slate-100 tracking-tight">Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6 pt-6">

                  {/* ═══════ Resume Storage ═══════ */}
                  <Card className="bg-slate-900/50 border-slate-700/50 backdrop-blur-sm">
                    <CardHeader className="border-b border-slate-700/50 pb-4">
                      <CardTitle className="text-lg text-slate-100">Resume Storage</CardTitle>
                      <CardDescription className="text-slate-400">Choose where generated resume files are saved</CardDescription>
                    </CardHeader>
                    <CardContent className="pt-4">
                      <div className="grid gap-3">
                        {STORAGE_OPTIONS.map((opt) => {
                          const Icon = opt.icon;
                          return (
                            <label key={opt.value}
                              className={`flex items-start gap-3 rounded-lg border p-4 cursor-pointer transition-all duration-200 ${
                                resumeStorage === opt.value
                                  ? "border-cyan-500/60 bg-cyan-950/20 shadow-inner shadow-cyan-500/5"
                                  : "border-slate-700/50 hover:border-slate-600/50 hover:bg-slate-800/20"
                              }`}
                            >
                              <input type="radio" name="storage" value={opt.value} checked={resumeStorage === opt.value} onChange={() => setResumeStorage(opt.value)} className="mt-1 accent-cyan-500" />
                              <Icon className={`h-5 w-5 mt-0.5 ${resumeStorage === opt.value ? "text-cyan-400" : "text-slate-500"}`} />
                              <div>
                                <div className={`font-medium text-sm ${resumeStorage === opt.value ? "text-cyan-300" : "text-slate-300"}`}>{opt.label}</div>
                                <div className="text-xs text-slate-500">{opt.description}</div>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>

                  {/* ═══════ Resume Prompt ═══════ */}
                  <Card className="bg-slate-900/50 border-slate-700/50 backdrop-blur-sm">
                    <CardHeader className="border-b border-slate-700/50 pb-4">
                      <CardTitle className="text-lg text-slate-100">Resume Generation Prompt</CardTitle>
                      <CardDescription className="text-slate-400">
                        Edit the full prompt template. Use placeholder tokens replaced at generation time.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3 pt-4">
                      <div className="rounded-lg border border-slate-700/50 bg-slate-800/30 p-3">
                        <p className="text-xs font-medium text-slate-300 mb-2">Available Placeholder Tokens:</p>
                        <div className="flex flex-wrap gap-1.5">
                          {["{{firstName}}", "{{lastName}}", "{{address}}", "{{email}}", "{{phone}}", "{{linkedin}}", "{{jobDescription}}", "{{experiencesJson}}", "{{educationsJson}}", "{{certificatesJson}}"].map((token) => (
                            <button key={token} type="button" onClick={() => {
                              const el = document.getElementById("prompt-textarea") as HTMLTextAreaElement;
                              if (el) { const s = el.selectionStart, e2 = el.selectionEnd; const v = customPrompt || DEFAULT_PROMPT_TEMPLATE; setCustomPrompt(v.substring(0, s) + token + v.substring(e2)); }
                            }}
                              className="rounded bg-slate-700/60 px-2 py-0.5 text-[10px] font-mono text-cyan-400 hover:bg-slate-700 hover:text-cyan-300 transition-colors cursor-pointer"
                            >{token}</button>
                          ))}
                        </div>
                      </div>
                      <Textarea id="prompt-textarea" rows={24} placeholder="Paste or write your full prompt template here..."
                        value={customPrompt || DEFAULT_PROMPT_TEMPLATE} onChange={(e) => setCustomPrompt(e.target.value)}
                        className={`${inputCls} font-mono text-xs leading-relaxed`}
                      />
                      <div className="flex items-center gap-2 flex-wrap">
                        <Button size="sm" onClick={save} disabled={saving} className="bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg shadow-cyan-500/20">
                          <Save className="mr-1 h-3 w-3" />{saving ? "Saving..." : "Save Prompt"}
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => setCustomPrompt("")} className="border-slate-700/50 text-slate-300 hover:bg-slate-800/50 hover:text-slate-100">
                          <RotateCcw className="mr-1 h-3 w-3" />Reset to Default
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => navigator.clipboard.writeText(customPrompt || DEFAULT_PROMPT_TEMPLATE)} className="border-slate-700/50 text-slate-300 hover:bg-slate-800/50 hover:text-slate-100">
                          Copy Prompt
                        </Button>
                        <span className="text-xs text-slate-500">
                          {customPrompt && customPrompt !== DEFAULT_PROMPT_TEMPLATE ? "Using custom prompt" : "Using default prompt"}
                        </span>
                        {saved && <span className="text-xs text-emerald-400 flex items-center gap-1"><Check className="h-3 w-3" /> Saved</span>}
                      </div>
                    </CardContent>
                  </Card>

                  {/* ═══════ Resume Template Designer ═══════ */}
                  <Card className="bg-slate-900/50 border-slate-700/50 backdrop-blur-sm">
                    <CardHeader className="border-b border-slate-700/50 pb-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-lg text-slate-100">Resume Template Designer</CardTitle>
                          <CardDescription className="text-slate-400 mt-1">
                            Customize font, sizes, spacing, section order, and visibility for your .docx resume output.
                          </CardDescription>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setShowPreview(!showPreview)}
                          className={`gap-2 shrink-0 ${showPreview ? "border-cyan-500/50 text-cyan-400 bg-cyan-950/20" : "border-slate-700/50 text-slate-300 hover:bg-slate-800/50 hover:text-slate-100"}`}
                        >
                          {showPreview ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
                          {showPreview ? "Hide Preview" : "Show Preview"}
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-6 pt-4">

                      {/* Live Preview Panel */}
                      {showPreview && (
                        <div className="space-y-3">
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-cyan-400" />
                            <h3 className="text-sm font-semibold text-slate-200">Live Preview</h3>
                            <span className="text-[10px] text-slate-500 bg-slate-800/50 rounded px-2 py-0.5">Sample Data</span>
                          </div>
                          <div className="max-h-[600px] overflow-y-auto rounded-lg">
                            <ResumePreview config={tpl} />
                          </div>
                        </div>
                      )}

                      {/* Typography */}
                      <div>
                        <h3 className="text-sm font-semibold text-slate-200 mb-3">Typography</h3>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                          <div className="space-y-1">
                            <Label className="text-xs text-slate-400">Font Family</Label>
                            <Select value={tpl.font} onValueChange={(v) => updateTpl({ font: v })}>
                              <SelectTrigger className={selectTriggerCls}><SelectValue /></SelectTrigger>
                              <SelectContent className={selectContentCls}>
                                {FONT_OPTIONS.map((f) => <SelectItem key={f} value={f} className={selectItemCls}>{f}</SelectItem>)}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs text-slate-400">Name Size (pt)</Label>
                            <Input type="number" value={tpl.nameFontSize / 2} onChange={(e) => updateTpl({ nameFontSize: Number(e.target.value) * 2 })} className={inputCls} min={8} max={36} />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs text-slate-400">Heading Size (pt)</Label>
                            <Input type="number" value={tpl.headingFontSize / 2} onChange={(e) => updateTpl({ headingFontSize: Number(e.target.value) * 2 })} className={inputCls} min={8} max={24} />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs text-slate-400">Body Size (pt)</Label>
                            <Input type="number" value={tpl.bodyFontSize / 2} onChange={(e) => updateTpl({ bodyFontSize: Number(e.target.value) * 2 })} className={inputCls} min={8} max={18} />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs text-slate-400">Contact Size (pt)</Label>
                            <Input type="number" value={tpl.contactFontSize / 2} onChange={(e) => updateTpl({ contactFontSize: Number(e.target.value) * 2 })} className={inputCls} min={6} max={16} />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs text-slate-400">Sub-text Size (pt)</Label>
                            <Input type="number" value={tpl.subFontSize / 2} onChange={(e) => updateTpl({ subFontSize: Number(e.target.value) * 2 })} className={inputCls} min={6} max={16} />
                          </div>
                        </div>
                      </div>

                      {/* Layout & Spacing */}
                      <div>
                        <h3 className="text-sm font-semibold text-slate-200 mb-3">Layout & Spacing</h3>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                          <div className="space-y-1">
                            <Label className="text-xs text-slate-400">Header Alignment</Label>
                            <Select value={tpl.headerAlignment} onValueChange={(v) => updateTpl({ headerAlignment: v as "left" | "center" | "right" })}>
                              <SelectTrigger className={selectTriggerCls}><SelectValue /></SelectTrigger>
                              <SelectContent className={selectContentCls}>
                                <SelectItem value="left" className={selectItemCls}>Left</SelectItem>
                                <SelectItem value="center" className={selectItemCls}>Center</SelectItem>
                                <SelectItem value="right" className={selectItemCls}>Right</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs text-slate-400">Contact Separator</Label>
                            <Input value={tpl.contactSeparator} onChange={(e) => updateTpl({ contactSeparator: e.target.value })} className={inputCls} />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs text-slate-400">Line Spacing (twips)</Label>
                            <Input type="number" value={tpl.lineSpacing} onChange={(e) => updateTpl({ lineSpacing: Number(e.target.value) })} className={inputCls} min={40} max={400} step={20} />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs text-slate-400">Section Spacing (twips)</Label>
                            <Input type="number" value={tpl.sectionSpacing} onChange={(e) => updateTpl({ sectionSpacing: Number(e.target.value) })} className={inputCls} min={80} max={600} step={20} />
                          </div>
                        </div>
                      </div>

                      {/* Margins */}
                      <div>
                        <h3 className="text-sm font-semibold text-slate-200 mb-3">Page Margins (twips, 720 = 0.5 inch)</h3>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                          {(["top", "bottom", "left", "right"] as const).map((side) => (
                            <div key={side} className="space-y-1">
                              <Label className="text-xs text-slate-400 capitalize">{side}</Label>
                              <Input type="number" value={tpl.margins[side]} onChange={(e) => updateTpl({ margins: { ...tpl.margins, [side]: Number(e.target.value) } })} className={inputCls} min={0} max={2880} step={72} />
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Formatting options */}
                      <div>
                        <h3 className="text-sm font-semibold text-slate-200 mb-3">Formatting</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                          <div className="flex items-center justify-between rounded-lg border border-slate-700/50 p-3">
                            <Label className="text-xs text-slate-300">Name Uppercase</Label>
                            <Switch checked={tpl.nameUppercase} onCheckedChange={(c) => updateTpl({ nameUppercase: c })} />
                          </div>
                          <div className="flex items-center justify-between rounded-lg border border-slate-700/50 p-3">
                            <Label className="text-xs text-slate-300">Heading Uppercase</Label>
                            <Switch checked={tpl.headingUppercase} onCheckedChange={(c) => updateTpl({ headingUppercase: c })} />
                          </div>
                          <div className="flex items-center justify-between rounded-lg border border-slate-700/50 p-3">
                            <Label className="text-xs text-slate-300">Show Dividers</Label>
                            <Switch checked={tpl.showDividers} onCheckedChange={(c) => updateTpl({ showDividers: c })} />
                          </div>
                          {tpl.showDividers && (
                            <div className="space-y-1">
                              <Label className="text-xs text-slate-400">Divider Color (hex)</Label>
                              <div className="flex items-center gap-2">
                                <span className="text-slate-500 text-xs">#</span>
                                <Input value={tpl.dividerColor} onChange={(e) => updateTpl({ dividerColor: e.target.value.replace(/[^0-9a-fA-F]/g, "").slice(0, 6) })} className={`${inputCls} font-mono`} maxLength={6} />
                                <div className="h-8 w-8 rounded border border-slate-700/50 shrink-0" style={{ backgroundColor: `#${tpl.dividerColor}` }} />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Section Order & Visibility */}
                      <div>
                        <h3 className="text-sm font-semibold text-slate-200 mb-3">Section Order & Visibility</h3>
                        <p className="text-xs text-slate-500 mb-3">Drag sections up/down to reorder. Toggle visibility with the eye icon.</p>
                        <div className="space-y-2">
                          {tpl.sectionOrder.map((key, idx) => {
                            const isHidden = tpl.hiddenSections.includes(key);
                            return (
                              <div
                                key={key}
                                className={`flex items-center gap-3 rounded-lg border p-3 transition-all duration-200 ${
                                  isHidden
                                    ? "border-slate-800/50 bg-slate-900/30 opacity-50"
                                    : "border-slate-700/50 bg-slate-800/20"
                                }`}
                              >
                                <GripVertical className="h-4 w-4 text-slate-600 shrink-0" />
                                <span className={`flex-1 text-sm font-medium ${isHidden ? "text-slate-600 line-through" : "text-slate-200"}`}>
                                  {SECTION_LABELS[key]}
                                </span>
                                <div className="flex items-center gap-1">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 w-7 p-0 text-slate-500 hover:text-slate-200 disabled:opacity-30"
                                    disabled={idx === 0}
                                    onClick={() => moveSection(key, "up")}
                                  >
                                    <ArrowUp className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 w-7 p-0 text-slate-500 hover:text-slate-200 disabled:opacity-30"
                                    disabled={idx === tpl.sectionOrder.length - 1}
                                    onClick={() => moveSection(key, "down")}
                                  >
                                    <ArrowDown className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className={`h-7 w-7 p-0 ${isHidden ? "text-slate-600 hover:text-cyan-400" : "text-cyan-400 hover:text-slate-400"}`}
                                    onClick={() => toggleSection(key)}
                                  >
                                    {isHidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                                  </Button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Template Actions */}
                      <div className="flex items-center gap-2 flex-wrap pt-2">
                        <Button size="sm" onClick={save} disabled={saving} className="bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg shadow-cyan-500/20">
                          <Save className="mr-1 h-3 w-3" />{saving ? "Saving..." : "Save Template"}
                        </Button>
                        <Button variant="outline" size="sm" onClick={resetTemplate} className="border-slate-700/50 text-slate-300 hover:bg-slate-800/50 hover:text-slate-100">
                          <RotateCcw className="mr-1 h-3 w-3" />Reset to Default
                        </Button>
                        {saved && <span className="text-xs text-emerald-400 flex items-center gap-1"><Check className="h-3 w-3" /> Saved</span>}
                      </div>
                    </CardContent>
                  </Card>

                  {/* ═══════ Resume Type & Custom Upload ═══════ */}
                  <Card className="bg-slate-900/50 border-slate-700/50 backdrop-blur-sm">
                    <CardHeader className="border-b border-slate-700/50 pb-4">
                      <CardTitle className="text-lg text-slate-100">Resume Type</CardTitle>
                      <CardDescription className="text-slate-400">Select the style/format for generated resumes</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4 pt-4">
                      <Select value={resumeType} onValueChange={setResumeType}>
                        <SelectTrigger className={`max-w-xs ${selectTriggerCls}`}><SelectValue /></SelectTrigger>
                        <SelectContent className={selectContentCls}>
                          {RESUME_TYPES.map((t) => <SelectItem key={t.value} value={t.value} className={selectItemCls}>{t.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      {resumeType === "custom" && (
                        <div className="space-y-3 rounded-lg border border-slate-700/50 bg-slate-800/20 p-4">
                          <Label className="text-sm font-medium text-slate-300">Upload Custom .docx Template</Label>
                          <p className="text-xs text-slate-500">Upload a .docx file to use as your resume template.</p>
                          <div className="flex items-center gap-3">
                            <label className="flex items-center gap-2 cursor-pointer rounded-lg border border-slate-700/50 bg-slate-800/50 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700/50 hover:text-slate-100 transition-colors">
                              <Upload className="h-4 w-4" />Choose File
                              <input type="file" accept=".docx" onChange={handleTemplateUpload} className="hidden" />
                            </label>
                          </div>
                          {templateFileName && (
                            <div className="text-xs text-emerald-400 flex items-center gap-1">
                              <Check className="h-3 w-3" />Current template: {templateFileName}
                            </div>
                          )}
                          {settings?.template_file_url && (
                            <div className="text-xs text-slate-600 truncate max-w-md">URL: {settings.template_file_url}</div>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* ═══════ Global Save ═══════ */}
                  <div className="flex items-center gap-3 pb-6">
                    <Button onClick={save} disabled={saving} className="bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg shadow-cyan-500/20">
                      <Save className="mr-2 h-4 w-4" />{saving ? "Saving..." : "Save All Settings"}
                    </Button>
                    {saved && <span className="text-sm text-emerald-400 flex items-center gap-1"><Check className="h-4 w-4" />Settings saved successfully</span>}
                  </div>

                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
