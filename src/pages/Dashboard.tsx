import { GraduationCap, LogOut, User, Sparkles, ChevronRight, BookOpen, Users, MessageSquare, ArrowLeftRight, KeyRound, ShieldCheck, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import GlitchText from "@/components/GlitchText";
import TiltedCard from "@/components/TiltedCard";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const TEACHER_SECRET = "REVAMINI";

interface Props {
  onSelect: (feature: "timetable" | "ai-assistant") => void;
}

const roleBadge: Record<string, { label: string; classes: string }> = {
  teacher: { label: "Teacher", classes: "bg-primary/10 text-primary border-primary/20" },
  student: { label: "Student", classes: "bg-secondary text-secondary-foreground border-border" },
};

const FloatingShape = ({ className }: { className: string }) => (
  <div className={`absolute rounded-full opacity-10 blur-3xl pointer-events-none ${className}`} />
);

const Dashboard = ({ onSelect }: Props) => {
  const { user, role, signOut, switchRole } = useAuth();
  const [isVerifiedTeacher, setIsVerifiedTeacher] = useState(
    () => localStorage.getItem("isVerifiedTeacher") === "true"
  );
  const [switching, setSwitching] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [secretInput, setSecretInput] = useState("");
  const [upgrading, setUpgrading] = useState(false);

  const handleRoleSwitch = async () => {
    if (!isVerifiedTeacher || switching) return;
    setSwitching(true);
    const newRole = role === "teacher" ? "student" : "teacher";
    await switchRole(newRole);
    setSwitching(false);
  };

  const handleTeacherUpgrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (secretInput.trim().toUpperCase() !== TEACHER_SECRET) {
      toast.error("Incorrect secret code. Access denied.");
      setSecretInput("");
      return;
    }
    if (!user) return;
    setUpgrading(true);
    try {
      // UPDATE the existing row (user already has a student role row)
      const { error } = await supabase.database
        .from("user_roles")
        .update([{ role: "teacher" }])
        .eq("user_id", user.id);
      if (error) {
        toast.error("Could not upgrade role. Please try again.");
        return;
      }
      localStorage.setItem("isVerifiedTeacher", "true");
      setIsVerifiedTeacher(true);
      // Update local React state directly (skip switchRole to avoid double toast)
      await switchRole("teacher");
      setShowUpgradeModal(false);
      setSecretInput("");
    } catch {
      toast.error("Could not upgrade role. Please try again.");
    } finally {
      setUpgrading(false);
    }
  };

  const displayName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split("@")[0] ||
    "User";
  const avatarUrl = user?.user_metadata?.avatar_url;
  const badge = role ? roleBadge[role] : null;

  return (
    <div className="min-h-screen dashboard-bg relative overflow-x-hidden">
      {/* Floating ambient blobs */}
      <FloatingShape className="w-96 h-96 bg-primary top-[-10rem] left-[-8rem] animate-float-slow" />
      <FloatingShape className="w-72 h-72 bg-primary/60 bottom-20 right-[-6rem] animate-float-medium" />
      <FloatingShape className="w-56 h-56 bg-accent top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />

      {/* Header */}
      <header className="gradient-primary py-6 px-4 relative overflow-hidden">
        {/* Mesh overlay */}
        <div className="absolute inset-0 opacity-20"
          style={{ backgroundImage: "radial-gradient(circle at 20% 50%, hsl(300 60% 80% / 0.3) 0%, transparent 50%), radial-gradient(circle at 80% 20%, hsl(220 80% 80% / 0.2) 0%, transparent 50%)" }} />
        {/* Subtle grid */}
        <div className="absolute inset-0 opacity-[0.06]"
          style={{ backgroundImage: "linear-gradient(hsl(0 0% 100%) 1px, transparent 1px), linear-gradient(90deg, hsl(0 0% 100%) 1px, transparent 1px)", backgroundSize: "40px 40px" }} />

        <div className="max-w-5xl mx-auto relative z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-primary-foreground/10 backdrop-blur-sm flex items-center justify-center border border-primary-foreground/20 shadow-lg">
                <Sparkles size={22} className="text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-primary-foreground tracking-tight" style={{ fontFamily: "'Playfair Display', serif" }}>
                  <GlitchText speed={2} enableShadows={true} enableOnHover={true} className="text-2xl font-bold tracking-tight">
                    Students Developer Pack
                  </GlitchText>
                </h1>
                <p className="text-primary-foreground/60 text-xs">Powerful tools for student developers</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-2 bg-primary-foreground/10 backdrop-blur-sm rounded-2xl px-4 py-2 border border-primary-foreground/20">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="" className="w-7 h-7 rounded-full ring-2 ring-primary-foreground/30" />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-primary-foreground/20 flex items-center justify-center">
                    <User className="w-4 h-4 text-primary-foreground" />
                  </div>
                )}
                <span className="text-primary-foreground text-sm font-medium">{displayName}</span>
                {badge && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary-foreground/20 text-primary-foreground/80 border border-primary-foreground/20">
                    {badge.label}
                  </span>
                )}
              </div>

              {/* Role Switcher — only for verified teachers */}
              {isVerifiedTeacher && (
                <button
                  onClick={handleRoleSwitch}
                  disabled={switching}
                  title={`Switch to ${role === "teacher" ? "Student" : "Teacher"} view`}
                  className="relative flex items-center gap-2 px-3 py-2 rounded-2xl border-2 border-primary-foreground/30 bg-primary-foreground/10 backdrop-blur-sm text-primary-foreground text-xs font-bold hover:bg-primary-foreground/20 hover:border-primary-foreground/50 transition-all duration-200 disabled:opacity-60 group shadow-lg"
                >
                  {/* Animated pill indicator */}
                  <div className="relative w-11 h-6 rounded-full bg-primary-foreground/20 border border-primary-foreground/30 flex items-center px-0.5 transition-all">
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center shadow-md transition-all duration-300 ease-in-out ${
                        role === "teacher"
                          ? "translate-x-5 bg-yellow-300"
                          : "translate-x-0 bg-blue-300"
                      }`}
                    >
                      {role === "teacher" ? (
                        <BookOpen className="w-2.5 h-2.5 text-yellow-900" />
                      ) : (
                        <Users className="w-2.5 h-2.5 text-blue-900" />
                      )}
                    </div>
                  </div>
                  <span className="hidden md:inline">
                    {switching ? (
                      <span className="flex items-center gap-1">
                        <div className="w-3 h-3 border border-primary-foreground/40 border-t-primary-foreground rounded-full animate-spin" />
                        Switching…
                      </span>
                    ) : (
                      <span className="flex items-center gap-1">
                        <ArrowLeftRight className="w-3 h-3" />
                        {role === "teacher" ? "Teacher" : "Student"}
                      </span>
                    )}
                  </span>
                </button>
              )}

              <button
                onClick={signOut}
                className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-primary-foreground/10 backdrop-blur-sm text-primary-foreground text-sm font-medium hover:bg-primary-foreground/20 transition-all border border-primary-foreground/20"
              >
                <LogOut size={16} />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-12 relative z-10">
        {/* Role info banner */}
        {role && (
          <div className={`flex items-center gap-3 rounded-2xl px-5 py-3 mb-8 border text-sm font-medium backdrop-blur-sm ${role === "teacher"
            ? "bg-primary/5 border-primary/20 text-primary"
            : "bg-secondary/80 border-border text-secondary-foreground"
            }`}>
            {role === "teacher" ? <BookOpen className="w-4 h-4 shrink-0" /> : <Users className="w-4 h-4 shrink-0" />}
            <span className="flex-1">
              {role === "teacher"
                ? "You're viewing as a Teacher — full access including Teacher-wise schedule view."
                : isVerifiedTeacher
                  ? "You're viewing as a Student (teacher mode). Use the toggle in the header to switch back."
                  : "You're logged in as a Student — you can view class timetables, search subjects, and build your resume."}
            </span>
            {isVerifiedTeacher && (
              <button
                onClick={handleRoleSwitch}
                disabled={switching}
                className="ml-auto shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-current/30 bg-current/5 hover:bg-current/10 transition-all text-xs font-bold disabled:opacity-50"
              >
                <ArrowLeftRight className="w-3 h-3" />
                {switching ? "Switching…" : role === "teacher" ? "View as Student" : "Switch to Teacher"}
              </button>
            )}
          </div>
        )}


        <div className="text-center mb-10">
          <h2 className="text-3xl font-black text-foreground mb-2" style={{ fontFamily: "'Playfair Display', serif" }}>
            Choose Your Tool
          </h2>
          <p className="text-muted-foreground text-sm">Powerful AI tools for students and teachers</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Timetable Card */}
          <button
            onClick={() => onSelect("timetable")}
            className="group text-left bg-card/80 backdrop-blur-sm border border-border rounded-3xl p-7 hover:border-primary/40 hover:shadow-2xl hover:shadow-primary/10 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-ring relative overflow-hidden"
          >
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
              style={{ background: "radial-gradient(ellipse at 50% 0%, hsl(268 70% 45% / 0.06) 0%, transparent 60%)" }} />
            <div className="relative flex flex-col items-center gap-5">
              {/* 3D Tilted Card visual */}
              <div className="w-full flex justify-center" style={{ height: '200px' }}>
                <TiltedCard
                  imageSrc="https://images.unsplash.com/photo-1506784983877-45594efa4cbe?w=600&q=80&auto=format&fit=crop"
                  altText="College Timetable Schedule"
                  captionText="Timetable Manager"
                  containerHeight="200px"
                  containerWidth="260px"
                  imageHeight="200px"
                  imageWidth="260px"
                  rotateAmplitude={12}
                  scaleOnHover={1.08}
                  showMobileWarning={false}
                  showTooltip={true}
                  displayOverlayContent={true}
                  overlayContent={
                    <div className="w-full h-full rounded-[15px] flex flex-col items-center justify-end pb-4 px-4"
                      style={{ background: "linear-gradient(to top, hsl(268 70% 20% / 0.85) 0%, transparent 60%)" }}>
                      <div className="flex items-center gap-2">
                        <GraduationCap className="w-5 h-5 text-white" />
                        <span className="text-white text-sm font-bold tracking-wide">Timetable Manager</span>
                      </div>
                    </div>
                  }
                />
              </div>

              <div className="w-full">
                <h2 className="text-base font-bold text-foreground mb-1.5" style={{ fontFamily: "'Playfair Display', serif" }}>
                  Timetable Manager
                </h2>
                <p className="text-muted-foreground text-xs leading-relaxed mb-4">
                  Create conflict-free college timetables. Add faculty, sections, generate schedules, and print them.
                </p>
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {["Generator", "Drag & Drop", "PDF", "Cloud"].map(tag => (
                    <span key={tag} className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-semibold">{tag}</span>
                  ))}
                  {role === "student" && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground font-semibold border border-border">Student View</span>
                  )}
                </div>
                <div className="flex items-center text-primary text-xs font-bold gap-1 group-hover:gap-2 transition-all">
                  Open <ChevronRight size={13} />
                </div>
              </div>
            </div>
          </button>

          {/* AI Study Assistant Card */}
          <button
            onClick={() => onSelect("ai-assistant")}
            className="group text-left bg-card/80 backdrop-blur-sm border border-border rounded-3xl p-7 hover:border-primary/40 hover:shadow-2xl hover:shadow-primary/10 transition-all duration-300 hover:-translate-y-2 focus:outline-none focus:ring-2 focus:ring-ring relative overflow-hidden"
          >
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
              style={{ background: "radial-gradient(ellipse at 30% 50%, hsl(268 70% 45% / 0.06) 0%, transparent 60%)" }} />
            <div className="relative flex items-center gap-6">
              <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center shrink-0 shadow-lg group-hover:scale-110 transition-transform">
                <MessageSquare size={28} className="text-primary-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h2 className="text-base font-bold text-foreground" style={{ fontFamily: "'Playfair Display', serif" }}>
                    AI Study Assistant
                  </h2>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full gradient-primary text-primary-foreground shadow">AI</span>
                </div>
                <p className="text-muted-foreground text-xs leading-relaxed mb-3">
                  Ask any academic question. Get instant explanations, step-by-step solutions, quiz generation, and study notes — powered by InsForge AI Gateway with 17 models.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {["GPT-4o", "Claude", "Grok", "Gemini", "DeepSeek", "Any Subject"].map(tag => (
                    <span key={tag} className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-semibold">{tag}</span>
                  ))}
                </div>
              </div>
              <div className="flex items-center text-primary text-xs font-bold gap-1 group-hover:gap-2 transition-all shrink-0">
                Chat Now <ChevronRight size={13} />
              </div>
            </div>
          </button>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-4 mt-10">
          {[
            { label: "Tools Available", value: "2" },
            { label: "AI-Powered", value: "100%" },
            { label: "AI Models", value: "17" },
          ].map(s => (
            <div key={s.label} className="bg-card/60 backdrop-blur-sm border border-border rounded-2xl px-4 py-4 text-center">
              <p className="text-2xl font-black gradient-text">{s.value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

      </div>

      <footer className="border-t border-border py-6 mt-8 relative z-10 bg-card/30 backdrop-blur-sm">
        <div className="flex flex-col items-center gap-2">
          <p className="text-center text-xs text-muted-foreground flex items-center justify-center gap-1">
            <Sparkles className="w-3 h-3" /> Students Developer Pack
          </p>
          {/* Teacher upgrade entry point — subtle, always visible */}
          {!isVerifiedTeacher && (
            <button
              onClick={() => setShowUpgradeModal(true)}
              className="flex items-center gap-1.5 text-[11px] text-muted-foreground/60 hover:text-primary transition-colors"
            >
              <ShieldCheck className="w-3 h-3" />
              Are you a teacher? Click here to unlock teacher access
            </button>
          )}
        </div>
      </footer>

      {/* ── Teacher Upgrade Modal ── */}
      {showUpgradeModal && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-card rounded-3xl p-8 w-full max-w-sm space-y-6 relative shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            {/* Close */}
            <button
              onClick={() => { setShowUpgradeModal(false); setSecretInput(""); }}
              className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center hover:bg-secondary transition-colors"
            >
              <X className="w-4 h-4 text-muted-foreground" />
            </button>

            <div className="flex flex-col items-center gap-3 text-center">
              <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center shadow-lg">
                <ShieldCheck className="w-7 h-7 text-primary-foreground" />
              </div>
              <h2 className="text-xl font-bold text-foreground">Teacher Access</h2>
              <p className="text-sm text-muted-foreground">
                Enter the teacher secret code to unlock full teacher access and the ability to switch between roles freely.
              </p>
            </div>

            <form onSubmit={handleTeacherUpgrade} className="space-y-4">
              <div className="relative">
                <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="password"
                  placeholder="Enter secret code"
                  value={secretInput}
                  onChange={(e) => setSecretInput(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 rounded-xl border border-input bg-background text-foreground text-sm placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-ring tracking-widest"
                  required
                  autoFocus
                />
              </div>
              <button
                type="submit"
                disabled={upgrading}
                className="w-full py-3.5 gradient-primary text-primary-foreground rounded-2xl font-bold text-sm disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg hover:opacity-90 transition-opacity"
              >
                {upgrading
                  ? <div className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                  : <><ShieldCheck className="w-4 h-4" /> Verify &amp; Unlock Teacher Mode</>}
              </button>
              <button
                type="button"
                onClick={() => { setShowUpgradeModal(false); setSecretInput(""); }}
                className="w-full py-2.5 rounded-2xl border border-border text-sm text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-all"
              >
                Cancel
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
