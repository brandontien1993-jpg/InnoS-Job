"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Navbar from "@/components/navbar";
import { Sidebar } from "@/components/sidebar";
import SystemInitializingOverlay from "@/components/loading";
import {
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  ChevronLeft,
  ChevronRight,
  CalendarIcon,
  Plus,
  Search,
  FileText,
  Download,
  RefreshCw,
  Pencil,
  Trash2,
  Eye,
  Copy,
  Check,
  X,
} from "lucide-react";

/* ---------- types ---------- */
interface Profile {
  id: string;
  first_name: string;
  last_name: string;
}
interface Application {
  id: string;
  title: string;
  company: string | null;
  location: string | null;
  description: string | null;
  url: string | null;
  status: string;
  applied_date: string | null;
  notes: string | null;
  checked: boolean;
  profile_id: string | null;
  resume_json: Record<string, unknown> | null;
  resume_file_name: string | null;
  created_at: string;
  profiles: Profile | null;
}

const STATUS_FILTERS = ["all", "saved", "applied", "interview", "offer", "rejected"];
const STATUS_EDIT_OPTIONS = ["saved", "applied", "interview", "offer", "rejected"];
const statusColor: Record<string, string> = {
  saved: "bg-slate-700/60 text-slate-300 border border-slate-600/50",
  applied: "bg-cyan-900/60 text-cyan-300 border border-cyan-700/50",
  interview: "bg-yellow-900/60 text-yellow-300 border border-yellow-700/50",
  offer: "bg-emerald-900/60 text-emerald-300 border border-emerald-700/50",
  rejected: "bg-red-900/60 text-red-300 border border-red-700/50",
};

/* ---------- helpers ---------- */
function fmtDate(d: Date) {
  return d.toISOString().split("T")[0]; // YYYY-MM-DD
}
function prettyDate(d: Date) {
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
function addDays(d: Date, n: number) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}
function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

type SortDir = "asc" | "desc" | null;
interface ColSort {
  field: string;
  dir: SortDir;
}

export default function ApplicationsPage() {
  const router = useRouter();

  /* ---- state ---- */
  const [apps, setApps] = useState<Application[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [colSort, setColSort] = useState<ColSort>({ field: "created_at", dir: "desc" });

  // Date navigation
  const [selectedDate, setSelectedDate] = useState<Date | null>(null); // null = "all dates"
  const [showCalendar, setShowCalendar] = useState(false);
  const [calMonth, setCalMonth] = useState(new Date());

  // Add / Edit dialog
  const [showForm, setShowForm] = useState(false);
  const [editingApp, setEditingApp] = useState<Application | null>(null);
  const [form, setForm] = useState({
    title: "",
    company: "",
    location: "",
    description: "",
    url: "",
    status: "saved",
    applied_date: "",
    notes: "",
    profile_id: "",
  });

  // View JD dialog
  const [jdApp, setJdApp] = useState<Application | null>(null);

  // Resume dialog
  const [resumeApp, setResumeApp] = useState<Application | null>(null);
  const [resumeMethod, setResumeMethod] = useState<"openai" | "chatgpt" | null>(null);
  const [resumeLoading, setResumeLoading] = useState(false);
  const [generatedPrompt, setGeneratedPrompt] = useState("");
  const [chatgptResponse, setChatgptResponse] = useState("");
  const [resumeResult, setResumeResult] = useState<Record<string, unknown> | null>(null);
  const [promptCopied, setPromptCopied] = useState(false);

  /* ---- fetch ---- */
  const fetchApps = useCallback(async () => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (colSort.field && colSort.dir && colSort.field !== "profile") {
      params.set("sort", colSort.field);
      params.set("order", colSort.dir);
    }
    if (selectedDate) {
      params.set("date", fmtDate(selectedDate));
    }
    const res = await fetch(`/api/jobs?${params}`);
    const json = await res.json();
    if (json.success) setApps(json.data || []);
    setLoading(false);
  }, [search, statusFilter, colSort, selectedDate]);

  const fetchProfiles = useCallback(async () => {
    const res = await fetch("/api/profiles");
    const json = await res.json();
    if (json.success) setProfiles(json.data || []);
  }, []);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) {
        router.push("/auth/login");
        return;
      }
      fetchApps();
      fetchProfiles();
    });
  }, [router, fetchApps, fetchProfiles]);

  useEffect(() => {
    if (!loading) fetchApps();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, statusFilter, colSort, selectedDate]);

  /* ---- column sort ---- */
  const toggleSort = (field: string) => {
    setColSort((prev) => {
      if (prev.field !== field) return { field, dir: "asc" };
      if (prev.dir === "asc") return { field, dir: "desc" };
      if (prev.dir === "desc") return { field: "created_at", dir: "desc" }; // reset
      return { field, dir: "asc" };
    });
  };

  const SortIcon = ({ field }: { field: string }) => {
    if (colSort.field !== field || !colSort.dir) return <ChevronsUpDown className="h-3 w-3 ml-1 text-slate-600" />;
    if (colSort.dir === "asc") return <ChevronUp className="h-3 w-3 ml-1 text-cyan-400" />;
    return <ChevronDown className="h-3 w-3 ml-1 text-cyan-400" />;
  };

  /* ---- date nav ---- */
  const goDatePrev = () => {
    if (!selectedDate) {
      setSelectedDate(addDays(new Date(), -1));
    } else {
      setSelectedDate(addDays(selectedDate, -1));
    }
  };
  const goDateNext = () => {
    if (!selectedDate) return;
    const next = addDays(selectedDate, 1);
    if (next <= new Date()) setSelectedDate(next);
  };
  const goToday = () => setSelectedDate(new Date());
  const showAll = () => setSelectedDate(null);

  /* ---- inline status change ---- */
  const changeStatus = async (app: Application, newStatus: string) => {
    const res = await fetch(`/api/jobs/${app.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    if (res.ok) {
      setApps((prev) => prev.map((a) => (a.id === app.id ? { ...a, status: newStatus } : a)));
    }
  };

  /* ---- handlers ---- */
  const openAddForm = () => {
    setEditingApp(null);
    setForm({ title: "", company: "", location: "", description: "", url: "", status: "saved", applied_date: "", notes: "", profile_id: "" });
    setShowForm(true);
  };

  const openEditForm = (app: Application) => {
    setEditingApp(app);
    setForm({
      title: app.title,
      company: app.company || "",
      location: app.location || "",
      description: app.description || "",
      url: app.url || "",
      status: app.status,
      applied_date: app.applied_date ? app.applied_date.split("T")[0] : "",
      notes: app.notes || "",
      profile_id: app.profile_id || "",
    });
    setShowForm(true);
  };

  const saveForm = async () => {
    if (editingApp) {
      // Only send editable fields
      const editPayload = {
        title: form.title,
        company: form.company,
        description: form.description,
        location: form.location,
        url: form.url,
        profile_id: form.profile_id || null,
      };
      await fetch(`/api/jobs/${editingApp.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editPayload),
      });
    } else {
      await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title,
          company: form.company,
          location: form.location,
          description: form.description,
          url: form.url,
          profile_id: form.profile_id || null,
          status: "saved",
        }),
      });
    }
    setShowForm(false);
    fetchApps();
  };

  const deleteApp = async (id: string) => {
    if (!confirm("Delete this application?")) return;
    await fetch(`/api/jobs/${id}`, { method: "DELETE" });
    fetchApps();
  };

  /* ---- resume generation ---- */
  const openResumeDialog = (app: Application) => {
    setResumeApp(app);
    setResumeMethod(null);
    setResumeLoading(false);
    setGeneratedPrompt("");
    setChatgptResponse("");
    setResumeResult(null);
    setPromptCopied(false);
  };

  const generateWithOpenAI = async () => {
    if (!resumeApp) return;
    setResumeLoading(true);
    try {
      const res = await fetch("/api/resume/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId: resumeApp.profile_id, jobDescription: resumeApp.description || "" }),
      });
      const json = await res.json();
      if (json.resumeJson) {
        setResumeResult(json.resumeJson);
        await saveResumeToApp(resumeApp.id, json.resumeJson);
      } else {
        alert(json.error || "Failed to generate resume");
      }
    } catch {
      alert("Error generating resume");
    } finally {
      setResumeLoading(false);
    }
  };

  const generatePromptForChatGPT = async () => {
    if (!resumeApp) return;
    setResumeLoading(true);
    try {
      const res = await fetch("/api/resume/prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId: resumeApp.profile_id, jobDescription: resumeApp.description || "" }),
      });
      const json = await res.json();
      if (json.prompt) {
        setGeneratedPrompt(json.prompt);
        setResumeMethod("chatgpt");
      } else {
        alert(json.error || "Failed to generate prompt");
      }
    } catch {
      alert("Error generating prompt");
    } finally {
      setResumeLoading(false);
    }
  };

  const parseChatGPTResponse = async () => {
    try {
      const cleaned = chatgptResponse.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      const parsed = JSON.parse(cleaned);
      setResumeResult(parsed);
      if (resumeApp) await saveResumeToApp(resumeApp.id, parsed);
    } catch {
      alert("Invalid JSON. Please paste the exact JSON output from ChatGPT.");
    }
  };

  const saveResumeToApp = async (appId: string, json: Record<string, unknown>) => {
    await fetch(`/api/jobs/${appId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resume_json: json }),
    });
    setApps((prev) => prev.map((a) => (a.id === appId ? { ...a, resume_json: json } : a)));
  };

  const downloadDocx = async (json: Record<string, unknown>) => {
    const res = await fetch("/api/resume/download", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resumeJson: json }),
    });
    if (!res.ok) { alert("Download failed"); return; }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "resume.docx";
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadJson = (json: Record<string, unknown>) => {
    const blob = new Blob([JSON.stringify(json, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "resume.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  /* ---- mini calendar (rendered as fixed portal so z-index works) ---- */
  const [calAnchor, setCalAnchor] = useState<{ top: number; left: number } | null>(null);

  const openCalendar = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setCalAnchor({ top: rect.bottom + 4, left: rect.left });
    setShowCalendar(true);
  };

  const renderCalendar = () => {
    if (!calAnchor) return null;
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();
    const days: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);

    return (
      <>
        {/* Backdrop */}
        <div className="fixed inset-0 z-[9998]" onClick={() => setShowCalendar(false)} />
        {/* Calendar popup */}
        <div
          className="fixed z-[9999] rounded-lg border border-slate-700/50 bg-slate-900 p-3 shadow-xl shadow-black/40 min-w-[280px]"
          style={{ top: calAnchor.top, left: calAnchor.left }}
        >
          <div className="flex items-center justify-between mb-2">
            <button type="button" className="text-slate-400 hover:text-slate-100 h-7 w-7 flex items-center justify-center rounded hover:bg-slate-800" onClick={() => setCalMonth(new Date(year, month - 1, 1))}>
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-medium text-slate-200">
              {calMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
            </span>
            <button type="button" className="text-slate-400 hover:text-slate-100 h-7 w-7 flex items-center justify-center rounded hover:bg-slate-800" onClick={() => setCalMonth(new Date(year, month + 1, 1))}>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-0.5 text-center text-xs mb-1">
            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
              <div key={d} className="text-slate-500 font-medium py-1">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-0.5 text-center">
            {days.map((day, i) => {
              if (day === null) return <div key={`e-${i}`} />;
              const date = new Date(year, month, day);
              const isToday = isSameDay(date, today);
              const isSelected = selectedDate && isSameDay(date, selectedDate);
              const isFuture = date > today;
              return (
                <button
                  key={day}
                  type="button"
                  disabled={isFuture}
                  onClick={() => { setSelectedDate(date); setShowCalendar(false); }}
                  className={`text-xs rounded py-1.5 transition-all duration-150 ${isSelected
                      ? "bg-cyan-600 text-white font-bold"
                      : isToday
                        ? "bg-slate-700 text-cyan-400 font-semibold ring-1 ring-cyan-500/50"
                        : isFuture
                          ? "text-slate-700 cursor-not-allowed"
                          : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                    }`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      </>
    );
  };

  /* ---- client-side sort for profile (joined field) ---- */
  const sortedApps = useMemo(() => {
    if (colSort.field !== "profile" || !colSort.dir) return apps;
    const sorted = [...apps].sort((a, b) => {
      const nameA = a.profiles ? `${a.profiles.first_name} ${a.profiles.last_name}`.trim().toLowerCase() : "";
      const nameB = b.profiles ? `${b.profiles.first_name} ${b.profiles.last_name}`.trim().toLowerCase() : "";
      return nameA.localeCompare(nameB);
    });
    return colSort.dir === "desc" ? sorted.reverse() : sorted;
  }, [apps, colSort]);

  /* ---- render ---- */
  if (loading) return <SystemInitializingOverlay />;

  const SortableHead = ({ field, children, className = "" }: { field: string; children: React.ReactNode; className?: string }) => (
    <TableHead
      className={`text-slate-400 font-medium cursor-pointer select-none hover:text-slate-200 transition-colors ${className}`}
      onClick={() => toggleSort(field)}
    >
      <div className="flex items-center">
        {children}
        <SortIcon field={field} />
      </div>
    </TableHead>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      <div className="container mx-auto p-4 relative z-10">
        <Navbar />
        <div className="grid grid-cols-12 gap-6">
          <Sidebar />
          <div className="col-span-12 md:col-span-9 lg:col-span-10 min-h-[80vh]">
            <div className="grid gap-6">
              <Card className="bg-slate-900/50 border-slate-700/50 backdrop-blur-sm">
                <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-700/50 pb-4">
                  <CardTitle className="text-xl font-bold text-slate-100 tracking-tight">
                    Applications
                  </CardTitle>
                  <Button onClick={openAddForm} className="bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg shadow-cyan-500/20">
                    <Plus className="mr-2 h-4 w-4" />
                    New Application
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4 pt-4">
                  {/* Date navigation bar */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex items-center gap-1 rounded-lg border border-slate-700/50 bg-slate-800/30 p-1">
                      <Button variant="ghost" size="sm" onClick={goDatePrev} className="h-8 w-8 p-0 text-slate-400 hover:text-slate-100 hover:bg-slate-700/50">
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={openCalendar}
                        className="h-8 px-3 text-sm text-slate-200 hover:text-cyan-400 hover:bg-slate-700/50 gap-2"
                      >
                        <CalendarIcon className="h-3.5 w-3.5" />
                        {selectedDate ? prettyDate(selectedDate) : "All Dates"}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={goDateNext} disabled={!selectedDate || isSameDay(selectedDate, new Date())} className="h-8 w-8 p-0 text-slate-400 hover:text-slate-100 hover:bg-slate-700/50 disabled:opacity-30">
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                    <Button variant="ghost" size="sm" onClick={goToday} className={`text-xs h-8 ${selectedDate && isSameDay(selectedDate, new Date()) ? "bg-cyan-600/20 text-cyan-400" : "text-slate-400 hover:text-slate-100 hover:bg-slate-700/50"}`}>
                      Today
                    </Button>
                    <Button variant="ghost" size="sm" onClick={showAll} className={`text-xs h-8 ${!selectedDate ? "bg-cyan-600/20 text-cyan-400" : "text-slate-400 hover:text-slate-100 hover:bg-slate-700/50"}`}>
                      All
                    </Button>
                    {selectedDate && (
                      <Button variant="ghost" size="sm" onClick={showAll} className="h-8 w-8 p-0 text-slate-500 hover:text-slate-300 hover:bg-slate-700/50">
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>

                  {/* Search bar */}
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="relative flex-1 sm:max-w-sm">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                      <Input
                        placeholder="Search title, company, location..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-9 bg-slate-800/50 border-slate-700/50 text-slate-200 placeholder:text-slate-500"
                      />
                    </div>
                  </div>

                  {/* Status filter tabs */}
                  <Tabs value={statusFilter} onValueChange={setStatusFilter}>
                    <TabsList className="bg-slate-800/50 border border-slate-700/50">
                      {STATUS_FILTERS.map((s) => (
                        <TabsTrigger key={s} value={s} className="capitalize text-xs data-[state=active]:bg-cyan-600 data-[state=active]:text-white text-slate-400">
                          {s}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                  </Tabs>

                  {/* Table */}
                  <div className="overflow-x-auto rounded-lg border border-slate-700/50">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-slate-700/50 bg-slate-800/30 hover:bg-slate-800/30">
                          <TableHead className="w-12 text-slate-400 font-medium text-center">No</TableHead>
                          <SortableHead field="title">Title</SortableHead>
                          <SortableHead field="company">Company</SortableHead>
                          <SortableHead field="location">Location</SortableHead>
                          <SortableHead field="profile">Profile</SortableHead>
                          <SortableHead field="status">Status</SortableHead>
                          <SortableHead field="created_at">Date</SortableHead>
                          <TableHead className="text-center text-slate-400 font-medium">JD</TableHead>
                          <TableHead className="text-center text-slate-400 font-medium">Resume</TableHead>
                          <TableHead className="text-right text-slate-400 font-medium">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {sortedApps.length === 0 ? (
                          <TableRow className="hover:bg-transparent">
                            <TableCell colSpan={10} className="text-center py-16 text-slate-500">
                              <div className="flex flex-col items-center gap-2">
                                <FileText className="h-8 w-8 text-slate-600" />
                                <p>No applications found{selectedDate ? ` for ${prettyDate(selectedDate)}` : ""}.</p>
                                <p className="text-xs">{"Click \"New Application\" to add one."}</p>
                              </div>
                            </TableCell>
                          </TableRow>
                        ) : (
                          sortedApps.map((app, idx) => (
                            <TableRow
                              key={app.id}
                              className="border-slate-700/50 transition-all duration-200 hover:bg-slate-800/30"
                            >
                              <TableCell className="text-center text-slate-500 text-xs font-mono">
                                {idx + 1}
                              </TableCell>
                              <TableCell className="font-medium max-w-[180px] truncate">
                                {app.url ? (
                                  <a href={app.url} target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:text-cyan-300 hover:underline transition-colors">
                                    {app.title}
                                  </a>
                                ) : (
                                  <span className="text-slate-200">{app.title}</span>
                                )}
                              </TableCell>
                              <TableCell className="text-slate-400">{app.company || "-"}</TableCell>
                              <TableCell className="text-slate-400">{app.location || "-"}</TableCell>
                              <TableCell className="text-slate-400 text-sm">
                                {app.profiles
                                  ? `${app.profiles.first_name || ""} ${app.profiles.last_name || ""}`.trim()
                                  : <span className="text-slate-600">-</span>}
                              </TableCell>
                              <TableCell>
                                <Select value={app.status} onValueChange={(v) => changeStatus(app, v)}>
                                  <SelectTrigger className="h-7 w-28 text-xs bg-transparent border-none p-0 focus:ring-0 focus:ring-offset-0 [&>svg]:h-3 [&>svg]:w-3">
                                    <Badge className={`${statusColor[app.status] || statusColor.saved} capitalize text-xs cursor-pointer`}>
                                      {app.status}
                                    </Badge>
                                  </SelectTrigger>
                                  <SelectContent className="bg-slate-900 border-slate-700 min-w-[120px]">
                                    {STATUS_EDIT_OPTIONS.map((s) => (
                                      <SelectItem key={s} value={s} className="text-slate-300 focus:bg-slate-800 focus:text-slate-100 capitalize text-xs">
                                        {s}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </TableCell>
                              <TableCell className="text-slate-400 text-sm whitespace-nowrap">
                                {app.created_at ? new Date(app.created_at).toLocaleDateString() : "-"}
                              </TableCell>
                              <TableCell className="text-center">
                                {app.description ? (
                                  <Button variant="ghost" size="sm" className="text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 text-xs" onClick={() => setJdApp(app)}>
                                    <Eye className="h-3 w-3 mr-1" />
                                    View
                                  </Button>
                                ) : (
                                  <span className="text-slate-600 text-xs">-</span>
                                )}
                              </TableCell>
                              <TableCell className="text-center">
                                {app.resume_json ? (
                                  <div className="flex items-center justify-center gap-1">
                                    <Button variant="ghost" size="sm" className="text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 text-xs" onClick={() => downloadDocx(app.resume_json as Record<string, unknown>)}>
                                      <Download className="h-3 w-3 mr-1" />.docx
                                    </Button>
                                    <Button variant="ghost" size="sm" className="text-xs text-slate-500 hover:text-slate-300 hover:bg-slate-700/50" onClick={() => openResumeDialog(app)}>
                                      <RefreshCw className="h-3 w-3" />
                                    </Button>
                                  </div>
                                ) : (
                                  <Button variant="ghost" size="sm" className="text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 text-xs" onClick={() => openResumeDialog(app)}>
                                    <FileText className="h-3 w-3 mr-1" />Generate
                                  </Button>
                                )}
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex items-center justify-end gap-1">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 text-slate-400 hover:text-cyan-300 hover:bg-slate-700/50"
                                    onClick={(e) => { e.stopPropagation(); openEditForm(app); }}
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 text-slate-400 hover:text-red-300 hover:bg-red-500/10"
                                    onClick={(e) => { e.stopPropagation(); deleteApp(app.id); }}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>

      {/* ===== Add/Edit Application Dialog ===== */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto bg-slate-900 border-slate-700/50">
          <DialogHeader>
            <DialogTitle className="text-slate-100">
              {editingApp ? "Edit Application" : "New Application"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-slate-300 text-sm">Job Title *</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="bg-slate-800/50 border-slate-700/50 text-slate-200" />
            </div>
            <div>
              <Label className="text-slate-300 text-sm">Company</Label>
              <Input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="bg-slate-800/50 border-slate-700/50 text-slate-200" />
            </div>
            <div>
              <Label className="text-slate-300 text-sm">Location</Label>
              <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="bg-slate-800/50 border-slate-700/50 text-slate-200" />
            </div>
            <div>
              <Label className="text-slate-300 text-sm">Job URL</Label>
              <Input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} className="bg-slate-800/50 border-slate-700/50 text-slate-200" />
            </div>
            <div>
              <Label className="text-slate-300 text-sm">Job Description</Label>
              <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="h-48 resize-none overflow-y-auto bg-slate-800/50 border-slate-700/50 text-slate-200" />
            </div>
            <div>
              <Label className="text-slate-300 text-sm">Profile</Label>
              <Select value={form.profile_id || "none"} onValueChange={(v) => setForm({ ...form, profile_id: v === "none" ? "" : v })}>
                <SelectTrigger className="bg-slate-800/50 border-slate-700/50 text-slate-300">
                  <SelectValue placeholder="Select a profile" />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700 w-full">
                  <SelectItem value="none" className="text-slate-400 focus:bg-slate-800 focus:text-slate-100">No Profile</SelectItem>
                  {profiles.map((p) => (
                    <SelectItem key={p.id} value={p.id} className="text-slate-300 focus:bg-slate-800 focus:text-slate-100">
                      {p.first_name} {p.last_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)} className="border-slate-700/50 text-slate-300 hover:bg-slate-800/50">Cancel</Button>
            <Button onClick={saveForm} disabled={!form.title} className="bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg shadow-cyan-500/20">
              {editingApp ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== View Job Description Dialog ===== */}
      <Dialog open={!!jdApp} onOpenChange={() => setJdApp(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto bg-slate-900 border-slate-700/50">
          <DialogHeader>
            <DialogTitle className="text-slate-100">{jdApp?.title} - Job Description</DialogTitle>
          </DialogHeader>
          <div className="whitespace-pre-wrap text-sm text-slate-300 leading-relaxed bg-slate-800/30 rounded-lg p-4 border border-slate-700/50">
            {jdApp?.description || "No description available."}
          </div>
        </DialogContent>
      </Dialog>

      {/* ===== Resume Generation Dialog ===== */}
      <Dialog open={!!resumeApp} onOpenChange={() => setResumeApp(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-slate-900 border-slate-700/50">
          <DialogHeader>
            <DialogTitle className="text-slate-100">
              Generate Resume {resumeApp ? `- ${resumeApp.title}` : ""}
            </DialogTitle>
          </DialogHeader>

          {!resumeApp?.profile_id && (
            <div className="rounded-lg bg-yellow-950/40 border border-yellow-800/50 p-3 text-yellow-300 text-sm">
              No profile linked. Edit this application and select a profile first.
            </div>
          )}

          {resumeResult ? (
            <div className="space-y-4">
              <div className="rounded-lg bg-emerald-950/40 border border-emerald-800/50 p-3 text-emerald-300 text-sm flex items-center gap-2">
                <Check className="h-4 w-4" />
                Resume generated and saved to this application.
              </div>
              <div className="flex gap-2">
                <Button onClick={() => downloadDocx(resumeResult)} className="bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg shadow-cyan-500/20">
                  <Download className="mr-2 h-4 w-4" />Download .docx
                </Button>
                <Button variant="outline" onClick={() => downloadJson(resumeResult)} className="border-slate-700/50 text-slate-300 hover:bg-slate-800/50">
                  Download .json
                </Button>
              </div>
              <details className="cursor-pointer">
                <summary className="text-sm text-slate-500 hover:text-slate-300 transition-colors">View JSON</summary>
                <pre className="mt-2 max-h-60 overflow-auto rounded-lg bg-slate-800/50 p-3 text-xs text-slate-300 border border-slate-700/50">
                  {JSON.stringify(resumeResult, null, 2)}
                </pre>
              </details>
            </div>
          ) : resumeMethod === "chatgpt" && generatedPrompt ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium text-slate-300">Step 1: Copy this prompt and paste it into ChatGPT</Label>
                <div className="relative">
                  <pre className="max-h-40 overflow-auto rounded-lg bg-slate-800/50 p-3 text-xs text-slate-300 whitespace-pre-wrap border border-slate-700/50">
                    {generatedPrompt}
                  </pre>
                  <Button
                    size="sm"
                    className={`absolute top-2 right-2 text-xs ${promptCopied ? "bg-emerald-600 hover:bg-emerald-500" : "bg-slate-700 hover:bg-slate-600"} text-white`}
                    onClick={() => { navigator.clipboard.writeText(generatedPrompt); setPromptCopied(true); setTimeout(() => setPromptCopied(false), 2000); }}
                  >
                    {promptCopied ? (<><Check className="h-3 w-3 mr-1" /> Copied</>) : (<><Copy className="h-3 w-3 mr-1" /> Copy</>)}
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium text-slate-300">Step 2: Paste the JSON response from ChatGPT here</Label>
                <Textarea rows={8} placeholder="Paste the JSON output here..." value={chatgptResponse} onChange={(e) => setChatgptResponse(e.target.value)} className="bg-slate-800/50 border-slate-700/50 text-slate-200 font-mono text-xs placeholder:text-slate-600" />
              </div>
              <Button onClick={parseChatGPTResponse} disabled={!chatgptResponse.trim()} className="bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg shadow-cyan-500/20">
                Process Response
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-slate-400">Choose a method to generate a tailored resume for this application.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={() => { setResumeMethod("openai"); generateWithOpenAI(); }}
                  disabled={resumeLoading || !resumeApp?.profile_id}
                  className="rounded-lg border border-slate-700/50 bg-slate-800/30 p-4 text-left hover:border-cyan-500/50 hover:bg-cyan-950/20 transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed group"
                >
                  <div className="font-medium text-sm mb-1 text-slate-200 group-hover:text-cyan-400 transition-colors">OpenAI Generate</div>
                  <div className="text-xs text-slate-500">Automatic generation via OpenAI API. Requires OPENAI_API_KEY.</div>
                </button>
                <button
                  onClick={generatePromptForChatGPT}
                  disabled={resumeLoading || !resumeApp?.profile_id}
                  className="rounded-lg border border-slate-700/50 bg-slate-800/30 p-4 text-left hover:border-cyan-500/50 hover:bg-cyan-950/20 transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed group"
                >
                  <div className="font-medium text-sm mb-1 text-slate-200 group-hover:text-cyan-400 transition-colors">ChatGPT Interface</div>
                  <div className="text-xs text-slate-500">Generates a prompt for you to paste into ChatGPT manually.</div>
                </button>
              </div>
              {resumeLoading && (
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-cyan-500 border-t-transparent" />
                  {resumeMethod === "openai" ? "Generating with OpenAI..." : "Building prompt..."}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Calendar portal (fixed position) */}
      {showCalendar && renderCalendar()}
    </div>
  );
}
