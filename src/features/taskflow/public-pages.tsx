import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  LayoutDashboard,
  Lock,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Target,
  UserPlus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Toaster } from "@/components/ui/sonner";
import { useAuth } from "./auth-context";
import { submitContactMessageToSupabase } from "./admin-sync";
import {
  sanitizeAlphabetInput,
  validateAlphabetName,
  validateContactMessage,
  validateContactTopic,
  validateEmail,
} from "./validation";

export function PublicLayout({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { label: "Home", to: "/" as const },
    { label: "About Us", to: "/about" as const },
    { label: "Contact Us", to: "/contact" as const },
  ];

  async function handleSignOut() {
    await signOut();
    toast.success("Signed out");
    navigate({ to: "/" });
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 font-bold text-xl tracking-tight">
            <span className="brand-mark">
              <Check size={20} strokeWidth={3} />
            </span>
            <span>
              TaskFlow<span className="text-primary">.</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6" aria-label="Primary navigation">
            {navLinks.map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`text-sm font-medium transition-colors ${
                    active ? "text-primary" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            {user ? (
              <>
                <Button asChild variant="outline" size="sm" className="gap-1.5">
                  <Link to="/">
                    <LayoutDashboard size={15} />
                    Dashboard
                  </Link>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 text-destructive hover:text-destructive"
                  onClick={handleSignOut}
                >
                  <LogOut size={15} />
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <Button asChild variant="outline" size="sm" className="gap-1.5">
                  <Link to="/auth">
                    <LogIn size={15} />
                    Sign in
                  </Link>
                </Button>
                <Button asChild variant="default" size="sm" className="gap-1.5">
                  <Link to="/signup">
                    <UserPlus size={15} />
                    Sign up
                  </Link>
                </Button>
              </>
            )}
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </Button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t bg-card px-4 py-4 space-y-3">
            <nav className="flex flex-col gap-2" aria-label="Mobile navigation">
              {navLinks.map((item) => {
                const active = pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`rounded-md px-3 py-2 text-sm font-medium ${
                      active
                        ? "bg-accent text-primary"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="pt-2 border-t flex flex-wrap gap-2">
              {user ? (
                <>
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="flex-1 gap-1.5"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Link to="/">
                      <LayoutDashboard size={15} />
                      Dashboard
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="flex-1 gap-1.5 text-destructive hover:text-destructive"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      void handleSignOut();
                    }}
                  >
                    <LogOut size={15} />
                    Sign out
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="flex-1 gap-1.5"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Link to="/auth">
                      <LogIn size={15} />
                      Sign in
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="default"
                    size="sm"
                    className="flex-1 gap-1.5"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Link to="/signup">
                      <UserPlus size={15} />
                      Sign up
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t bg-card/50 mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3 lg:col-span-2">
            <Link to="/" className="flex items-center gap-2 font-bold text-lg">
              <span className="brand-mark">
                <Check size={18} strokeWidth={3} />
              </span>
              <span>
                TaskFlow<span className="text-primary">.</span>
              </span>
            </Link>
            <p className="text-sm text-muted-foreground max-w-md leading-relaxed">
              Daily Work helps individuals and focused teams organize priorities, build consistent
              routines, and track measurable progress in one calm workspace.
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Company
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/" className="text-muted-foreground hover:text-foreground">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-muted-foreground hover:text-foreground">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-muted-foreground hover:text-foreground">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Legal & Account
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/privacy" className="text-muted-foreground hover:text-foreground">
                  Privacy Policy &amp; Issues
                </Link>
              </li>
              <li>
                <Link to="/auth" className="text-muted-foreground hover:text-foreground">
                  Sign in
                </Link>
              </li>
              <li>
                <Link to="/signup" className="text-muted-foreground hover:text-foreground">
                  Sign up
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
            <span>© {new Date().getFullYear()} TaskFlow · Daily Work. All rights reserved.</span>
            <div className="flex items-center gap-4">
              <Link to="/privacy" className="hover:text-foreground underline underline-offset-4">
                Privacy Policy
              </Link>
              <Link to="/contact" className="hover:text-foreground">
                Report a Privacy Issue
              </Link>
            </div>
          </div>
        </div>
      </footer>
      <Toaster position="bottom-left" richColors />
    </div>
  );
}

export function HomePage() {
  const features = [
    {
      icon: CheckCircle2,
      title: "Structured Daily Tasks",
      description:
        "Organize work by category, priority, subtasks, and recurring schedules so every day begins with clarity.",
    },
    {
      icon: Target,
      title: "Focus Timer & Daily Goals",
      description:
        "Stay on track with built-in Pomodoro focus sessions and clear daily completion targets.",
    },
    {
      icon: CalendarDays,
      title: "Timeline & Calendar Views",
      description:
        "Plan Today, Upcoming deadlines, and monthly workloads in one clean, distraction-free workspace.",
    },
    {
      icon: ShieldCheck,
      title: "Private Cloud Sync",
      description:
        "Powered by Supabase authentication and Row Level Security so only you can access your personal workspace.",
    },
  ];

  const steps = [
    {
      step: "01",
      title: "Create your account",
      text: "Sign up in seconds with your display name and email to initialize your private cloud workspace.",
    },
    {
      step: "02",
      title: "Plan your daily routine",
      text: "Add tasks, organize custom categories, and set realistic daily goals aligned with your priorities.",
    },
    {
      step: "03",
      title: "Track real progress",
      text: "Complete tasks, review weekly analytics, and access your synced routine securely from any browser.",
    },
  ];

  return (
    <div>
      {/* Hero section */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-16 lg:pt-20 lg:pb-24 grid lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border bg-card px-3.5 py-1.5 text-xs font-medium text-primary">
            <Sparkles size={14} />
            <span>Daily Work · Personal Productivity Workspace</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-tight">
            Bring structure, calm, and momentum to your daily routine.
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-2xl">
            TaskFlow is a focused workspace for planning daily priorities, tracking deadlines,
            running deep-focus sessions, and reviewing your progress—all securely synced to your
            account.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button asChild size="lg" className="gap-2">
              <Link to="/signup">
                Get started free
                <ArrowRight size={16} />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="gap-2">
              <Link to="/auth">
                <LogIn size={16} />
                Sign in
              </Link>
            </Button>
            <Button asChild variant="ghost" size="lg">
              <Link to="/about">About Us</Link>
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-6 pt-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Lock size={14} className="text-primary" />
              Row-level isolated data
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock3 size={14} className="text-primary" />
              Built-in focus sessions
            </span>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="panel p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground">Today’s Plan</p>
                <p className="text-lg font-semibold mt-0.5">Daily Focus Overview</p>
              </div>
              <span className="rounded-md bg-accent px-2.5 py-1 text-xs font-semibold text-primary">
                3 / 5 Goal
              </span>
            </div>
            <div className="space-y-3">
              {[
                { title: "Review morning priorities", tag: "Work", time: "09:00", done: true },
                { title: "Finalize project proposal", tag: "Projects", time: "11:30", done: true },
                { title: "Deep focus sprint (25m)", tag: "Personal", time: "14:00", done: false },
                { title: "Prepare tomorrow’s checklist", tag: "Work", time: "17:00", done: false },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex items-center justify-between gap-3 rounded-md border bg-background/60 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {item.done ? (
                      <CheckCircle2 size={17} className="text-primary shrink-0" />
                    ) : (
                      <span className="size-4 rounded-full border border-muted-foreground shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium truncate ${
                          item.done ? "line-through text-muted-foreground" : ""
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="text-[11px] text-muted-foreground">{item.tag}</p>
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground shrink-0">{item.time}</span>
                </div>
              ))}
            </div>
            <div className="pt-2">
              <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
                <span>Daily completion</span>
                <span className="text-foreground font-medium">60%</span>
              </div>
              <div className="h-2 rounded-full bg-secondary overflow-hidden">
                <div className="h-full w-3/5 bg-primary rounded-full" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t bg-card/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="max-w-2xl mb-10 space-y-2">
            <p className="eyebrow">Why TaskFlow</p>
            <h2 className="text-2xl sm:text-3xl font-semibold">
              Everything needed for calm, consistent execution
            </h2>
            <p className="text-sm text-muted-foreground">
              Designed around clear daily workflows without noisy dashboards or unnecessary clutter.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map((f) => (
              <div key={f.title} className="panel p-6 space-y-3">
                <span className="inline-flex size-10 items-center justify-center rounded-md bg-accent text-primary">
                  <f.icon size={20} />
                </span>
                <h3 className="text-base font-semibold">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="max-w-2xl mb-10 space-y-2">
          <p className="eyebrow">How it works</p>
          <h2 className="text-2xl sm:text-3xl font-semibold">From sign-up to daily momentum</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {steps.map((s) => (
            <div key={s.step} className="panel p-6 space-y-3">
              <span className="text-xs font-bold tracking-widest text-primary">{s.step}</span>
              <h3 className="text-lg font-semibold">{s.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* About Us section on Home page */}
      <section id="about" className="border-t bg-card/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <AboutContent embedded />
        </div>
      </section>

      {/* Contact Us section on Home page */}
      <section id="contact" className="border-t">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <ContactContent embedded />
        </div>
      </section>

      {/* CTA Banner */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-8">
        <div className="panel p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-2xl font-semibold">Ready to organize your daily work?</h2>
            <p className="text-sm text-muted-foreground">
              Create your account to unlock your personal dashboard, or reach out if you have
              questions about our platform or privacy practices.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link to="/signup">Create account</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/about">Learn more</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

const aboutPrinciples = [
  {
    title: "Clarity over clutter",
    body: "Productivity tools should reduce mental noise, not add to it. Every screen in TaskFlow highlights what matters today while keeping upcoming work cleanly organized.",
  },
  {
    title: "Sustainable daily routines",
    body: "Meaningful work happens through steady, repeatable habits. With recurring tasks, focus timers, and daily goals, progress stays measurable without burnout.",
  },
  {
    title: "Privacy and ownership",
    body: "Your routines and notes belong to you. Every account is authenticated via Supabase Auth and isolated at the database layer using PostgreSQL Row Level Security.",
  },
  {
    title: "Built for real speed",
    body: "Instant UI interactions paired with reliable cloud persistence let you capture tasks, reorganize categories, and review analytics effortlessly.",
  },
];

function AboutContent({ embedded = false }: { embedded?: boolean }) {
  return (
    <div className="space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-3 max-w-3xl">
          <p className="eyebrow">About Us</p>
          {embedded ? (
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Thoughtful tools for people who value focused daily work.
            </h2>
          ) : (
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Thoughtful tools for people who value focused daily work.
            </h1>
          )}
          <p className="text-base text-muted-foreground leading-relaxed">
            TaskFlow (Daily Work) was created to bridge the gap between overly simple checklists
            and bloated enterprise project trackers. We believe personal productivity works best
            when your tasks, schedule, focus sessions, and progress insights live together in one
            calm space.
          </p>
        </div>
        {embedded && (
          <Button asChild variant="outline" size="sm" className="shrink-0">
            <Link to="/about">Full About page</Link>
          </Button>
        )}
      </div>

      <div className="grid sm:grid-cols-2 gap-6">
        {aboutPrinciples.map((p) => (
          <div key={p.title} className="panel p-6 space-y-2.5">
            <h3 className="text-lg font-semibold">{p.title}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{p.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 space-y-12">
      <AboutContent />

      <section className="panel p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <h2 className="text-xl font-semibold">Want to learn more or get started?</h2>
          <p className="text-sm text-muted-foreground">
            Open a free workspace or contact our team with questions and partnership inquiries.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/signup">Sign up</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/contact">Contact Us</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}

type ContactField = "name" | "email" | "topic" | "message";
type ContactFieldErrors = Partial<Record<ContactField, string | undefined>>;

function ContactContent({ embedded = false }: { embedded?: boolean }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("General Inquiry");
  const [message, setMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<ContactFieldErrors>({});
  const [touched, setTouched] = useState<Partial<Record<ContactField, boolean>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const idPrefix = embedded ? "home-contact" : "contact";

  function validateField(
    field: ContactField,
    values = { name, email, topic, message },
  ): string | undefined {
    switch (field) {
      case "name":
        return validateAlphabetName(values.name, "Full name");
      case "email":
        return validateEmail(values.email);
      case "topic":
        return validateContactTopic(values.topic);
      case "message":
        return validateContactMessage(values.message);
    }
  }

  function handleBlur(field: ContactField) {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setFieldErrors((prev) => ({ ...prev, [field]: validateField(field) }));
  }

  function handleChange(field: ContactField, value: string) {
    if (field === "name") {
      const { sanitized, hadBlockedChars } = sanitizeAlphabetInput(value);
      setName(sanitized);
      if (hadBlockedChars) {
        setFieldErrors((prev) => ({
          ...prev,
          name: "Only alphabets (A-Z, a-z) and spaces are allowed; numbers and special characters are blocked.",
        }));
      } else if (sanitized.trim().length > 0 || touched.name) {
        setFieldErrors((prev) => ({
          ...prev,
          name: validateAlphabetName(sanitized, "Full name"),
        }));
      } else {
        setFieldErrors((prev) => ({ ...prev, name: undefined }));
      }
      return;
    }

    const nextValues = { name, email, topic, message, [field]: value };
    if (field === "email") setEmail(value);
    if (field === "topic") setTopic(value);
    if (field === "message") setMessage(value);

    if (touched[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: validateField(field, nextValues) }));
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const errors: ContactFieldErrors = {
      name: validateAlphabetName(name, "Full name"),
      email: validateEmail(email),
      topic: validateContactTopic(topic),
      message: validateContactMessage(message),
    };
    setTouched({ name: true, email: true, topic: true, message: true });
    setFieldErrors(errors);

    if (Object.values(errors).some(Boolean)) {
      return;
    }

    setSubmitting(true);
    try {
      await submitContactMessageToSupabase({ name, email, topic, message });
      setSubmitted(true);
      toast.success("Thank you! Your message has been received.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-3 max-w-2xl">
          <p className="eyebrow">Contact Us</p>
          {embedded ? (
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Get in touch with our team
            </h2>
          ) : (
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Get in touch with our team
            </h1>
          )}
          <p className="text-base text-muted-foreground leading-relaxed">
            Have a question about TaskFlow, need account assistance, or want to report a privacy or
            technical issue? Send us a message and we will respond promptly.
          </p>
        </div>
        {embedded && (
          <Button asChild variant="outline" size="sm" className="shrink-0">
            <Link to="/contact">Full Contact page</Link>
          </Button>
        )}
      </div>

      <div className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          <div className="panel p-6 space-y-5">
            <div className="flex items-start gap-3.5">
              <span className="inline-flex size-9 items-center justify-center rounded-md bg-accent text-primary shrink-0">
                <Mail size={18} />
              </span>
              <div>
                <h3 className="text-sm font-semibold">General &amp; Product Support</h3>
                <p className="text-sm text-muted-foreground mt-0.5">support@taskflow-daily.app</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <span className="inline-flex size-9 items-center justify-center rounded-md bg-accent text-primary shrink-0">
                <ShieldCheck size={18} />
              </span>
              <div>
                <h3 className="text-sm font-semibold">Privacy &amp; Security Issues</h3>
                <p className="text-sm text-muted-foreground mt-0.5">privacy@taskflow-daily.app</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <span className="inline-flex size-9 items-center justify-center rounded-md bg-accent text-primary shrink-0">
                <Clock3 size={18} />
              </span>
              <div>
                <h3 className="text-sm font-semibold">Response Hours</h3>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Monday – Friday, 9:00 AM – 6:00 PM (within 24 business hours)
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <span className="inline-flex size-9 items-center justify-center rounded-md bg-accent text-primary shrink-0">
                <MapPin size={18} />
              </span>
              <div>
                <h3 className="text-sm font-semibold">Workspace Operations</h3>
                <p className="text-sm text-muted-foreground mt-0.5">Remote-first · Global support</p>
              </div>
            </div>
          </div>

          <div className="panel p-6 space-y-2">
            <h3 className="text-sm font-semibold">Privacy questions?</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Review how your account and task data are protected on our Privacy Policy page.
            </p>
            <Button asChild variant="outline" size="sm" className="mt-2">
              <Link to="/privacy">Read Privacy Policy</Link>
            </Button>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="panel p-6 sm:p-8">
            {submitted ? (
              <div className="py-8 text-center space-y-4">
                <span className="inline-flex size-12 items-center justify-center rounded-full bg-accent text-primary">
                  <CheckCircle2 size={24} />
                </span>
                <h3 className="text-xl font-semibold">Message sent</h3>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  Thanks, <span className="text-foreground font-medium">{name}</span>. We logged your
                  inquiry under <span className="text-foreground font-medium">{topic}</span> and
                  will follow up at <span className="text-foreground font-medium">{email}</span>.
                </p>
                <Button
                  variant="outline"
                  onClick={() => {
                    setSubmitted(false);
                    setMessage("");
                    setFieldErrors({});
                    setTouched({});
                  }}
                >
                  Send another message
                </Button>
              </div>
            ) : (
              <form className="space-y-5" onSubmit={handleSubmit} noValidate>
                <div className="flex items-center gap-2 pb-2 border-b">
                  <MessageSquare size={18} className="text-primary" />
                  <h3 className="text-lg font-semibold">Send us a message</h3>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor={`${idPrefix}-name`}>Full name</Label>
                    <Input
                      id={`${idPrefix}-name`}
                      placeholder="Alphabets only (e.g. Alex Morgan)"
                      aria-invalid={Boolean(fieldErrors.name)}
                      value={name}
                      onKeyDown={(e) => {
                        if (
                          e.key.length === 1 &&
                          !e.ctrlKey &&
                          !e.metaKey &&
                          !e.altKey &&
                          /[^A-Za-z ]/.test(e.key)
                        ) {
                          e.preventDefault();
                          setFieldErrors((prev) => ({
                            ...prev,
                            name: "Numeric and special characters are not allowed in Full name.",
                          }));
                        }
                      }}
                      onChange={(e) => handleChange("name", e.target.value)}
                      onBlur={() => handleBlur("name")}
                    />
                    {fieldErrors.name && (
                      <p className="text-xs text-destructive" role="alert">
                        {fieldErrors.name}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`${idPrefix}-email`}>Email address</Label>
                    <Input
                      id={`${idPrefix}-email`}
                      type="email"
                      placeholder="you@example.com"
                      aria-invalid={Boolean(fieldErrors.email)}
                      value={email}
                      onChange={(e) => handleChange("email", e.target.value)}
                      onBlur={() => handleBlur("email")}
                    />
                    {fieldErrors.email && (
                      <p className="text-xs text-destructive" role="alert">
                        {fieldErrors.email}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`${idPrefix}-topic`}>Subject</Label>
                  <select
                    id={`${idPrefix}-topic`}
                    aria-invalid={Boolean(fieldErrors.topic)}
                    value={topic}
                    onChange={(e) => handleChange("topic", e.target.value)}
                    onBlur={() => handleBlur("topic")}
                  >
                    <option value="General Inquiry">General Inquiry</option>
                    <option value="Technical Support">Technical Support</option>
                    <option value="Privacy Issue">Privacy Issue</option>
                    <option value="Feedback & Suggestions">Feedback &amp; Suggestions</option>
                  </select>
                  {fieldErrors.topic && (
                    <p className="text-xs text-destructive" role="alert">
                      {fieldErrors.topic}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`${idPrefix}-message`}>Message</Label>
                  <textarea
                    id={`${idPrefix}-message`}
                    rows={5}
                    placeholder="Tell us how we can help (at least 10 characters)..."
                    aria-invalid={Boolean(fieldErrors.message)}
                    value={message}
                    onChange={(e) => handleChange("message", e.target.value)}
                    onBlur={() => handleBlur("message")}
                  />
                  {fieldErrors.message && (
                    <p className="text-xs text-destructive" role="alert">
                      {fieldErrors.message}
                    </p>
                  )}
                </div>

                <Button type="submit" className="w-full sm:w-auto gap-2" disabled={submitting}>
                  {submitting ? "Sending…" : "Send message"}
                  {!submitting && <ArrowRight size={16} />}
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14">
      <ContactContent />
    </div>
  );
}

export function PrivacyPage() {
  const sections = [
    {
      title: "1. Information We Collect",
      content:
        "When you register for TaskFlow (Daily Work), we collect the email address and display name you provide, along with the tasks, categories, workspace preferences, and activity logs you create inside the application.",
    },
    {
      title: "2. How We Use Your Information",
      content:
        "Your information is used solely to authenticate your account, synchronize your tasks and preferences across sessions, personalize your workspace (such as theme, daily goals, and display name), and respond to support or privacy inquiries you initiate.",
    },
    {
      title: "3. Data Storage, Security & Row Level Security",
      content:
        "Authentication and database storage are powered by Supabase over encrypted HTTPS connections. Every user record in the profiles, tasks, and activity tables is protected by PostgreSQL Row Level Security (RLS) policies ensuring only the authenticated owner can read, insert, update, or delete their own rows.",
    },
    {
      title: "4. Data Sharing & Third-Party Disclosure",
      content:
        "We do not sell, rent, or trade your personal information or task contents to third parties or advertisers. Data is only processed by our core infrastructure providers (such as Supabase) strictly to operate the service.",
    },
    {
      title: "5. Your Privacy Rights & Controls",
      content:
        "You may update your display name, role, and preferences at any time from Settings, or delete individual tasks and clear your workspace data. To request complete account deletion or report a privacy concern, please contact our privacy team.",
    },
    {
      title: "6. Reporting a Privacy or Security Issue",
      content:
        "If you discover a potential privacy issue, unauthorized access concern, or security vulnerability, please email privacy@taskflow-daily.app or submit a message under 'Privacy Issue' on our Contact Us page. We prioritize and investigate all privacy reports promptly.",
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 space-y-10">
      <div className="space-y-3">
        <p className="eyebrow">Privacy Policy &amp; Data Protection</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
          Your privacy and data security matter
        </h1>
        <p className="text-sm text-muted-foreground">Effective date: December 2026 · TaskFlow (Daily Work)</p>
      </div>

      <div className="space-y-5">
        {sections.map((section) => (
          <section key={section.title} className="panel p-6 space-y-2">
            <h2 className="text-lg font-semibold">{section.title}</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">{section.content}</p>
          </section>
        ))}
      </div>

      <div className="panel p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold">Need to report a privacy issue?</h2>
          <p className="text-xs text-muted-foreground">
            Contact privacy@taskflow-daily.app or send a direct report via our Contact Us form.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to="/contact">Contact Privacy Team</Link>
        </Button>
      </div>
    </div>
  );
}
