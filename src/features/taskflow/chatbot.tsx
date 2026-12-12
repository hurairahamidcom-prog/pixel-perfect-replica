import { useEffect, useRef, useState, type FormEvent } from "react";
import { Bot, MessageCircle, Send, Sparkles, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "./auth-context";
import { dateKey, isOverdue, type Task } from "./model";
import { useTaskFlow } from "./store";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  at: string;
};

export type WorkspaceSnapshot = {
  signedIn: boolean;
  userName: string;
  tasks: Task[];
  categories: string[];
  dailyGoal: number;
  notificationsEnabled?: boolean;
  notificationPermission?: string;
};

const GEMINI_MODEL = "gemini-3.5-flash-lite";

export function buildAssistantSystemPrompt(snapshot: WorkspaceSnapshot): string {
  const today = dateKey();
  const active = snapshot.tasks.filter((t) => t.status === "Active");
  const todayTasks = active.filter((t) => t.dueDate === today);
  const overdue = active.filter((t) => isOverdue(t));
  const completedToday = snapshot.tasks.filter(
    (t) => t.status === "Completed" && t.completedAt.slice(0, 10) === today,
  );

  const taskSummary = snapshot.signedIn
    ? [
        `User is signed in as ${snapshot.userName || "TaskFlow member"}.`,
        `Active tasks: ${active.length}, Due today: ${todayTasks.length}, Overdue: ${overdue.length}, Completed today: ${completedToday.length}/${snapshot.dailyGoal} daily goal.`,
        `Categories: ${snapshot.categories.join(", ")}.`,
        `In-app notifications: ${snapshot.notificationsEnabled === false ? "disabled" : "enabled"}; browser notification permission: ${snapshot.notificationPermission ?? "default"}.`,
        todayTasks.length > 0
          ? `Today's active tasks: ${todayTasks
              .slice(0, 6)
              .map((t) => `${t.title}${t.dueTime ? ` at ${t.dueTime}` : ""} (${t.priority}, ${t.category})`)
              .join("; ")}.`
          : "No active tasks scheduled specifically for today yet.",
        overdue.length > 0
          ? `Overdue tasks: ${overdue
              .slice(0, 4)
              .map((t) => `${t.title} (due ${t.dueDate || "unscheduled"})`)
              .join("; ")}.`
          : "No overdue tasks.",
      ].join(" ")
    : "User is currently browsing the public TaskFlow (Daily Work) website and is not signed in yet.";

  return [
    "You are TaskFlow Assistant, an intelligent, context-aware AI assistant inside the TaskFlow (Daily Work) web application.",
    "",
    "APPLICATION KNOWLEDGE (use exact UI labels and routes):",
    "- Public pages: Home (/ — includes overview, About Us #about, Contact Us #contact), About Us (/about), Contact Us (/contact), Privacy Policy & Issues (/privacy), Sign in (/auth), Sign up (/signup).",
    "- Signed-in workspace routes: Dashboard (/), My Tasks (/tasks), Today (/today), Upcoming (/upcoming), Calendar (/calendar), Completed (/completed), Analytics (/analytics), Settings (/settings).",
    "- Creating & organizing tasks: click 'Add Task' in the sidebar or 'Create task' on the Dashboard. Fields: Task title, Description, Category (Personal, Work, Education, Projects, Shopping, Health, or custom categories), Priority (Low, Medium, High, Urgent), Start date, Due date, Due time, Status (Active or Completed), Repeat (None, Daily, Weekly, Monthly), and Subtasks checklist.",
    "- Tracking unfinished & overdue tasks: use the 'My Tasks' page (/tasks) with view filters (All, Active, Today, Upcoming, Overdue, Completed), category/priority filters, search box in the topbar, and sorting (Newest, Oldest first, Due date, Priority, Alphabetical). The Dashboard also shows Total tasks, Completed, Pending, and Overdue stat cards.",
    "- Notifications & reminders: when a task has a Due date and Due time and Task notifications are enabled, TaskFlow checks every 10 seconds and sends an in-app alert + activity log entry + browser Notification (when enabled via the Bell icon 'Enable alerts' or Settings -> Task notifications).",
    "- Focus Mode & Pomodoro: available on Dashboard and task rows (Target icon) with Focus (25 min), Short break (5 min), and Long break (15 min) modes.",
    "- Settings (/settings): update Display name (alphabets and spaces only) and Role, switch Appearance (Dark/Light theme), Default priority, Week starts on (Monday/Sunday), Task notifications, Daily completion goal (1-100), manage Categories (create/rename/delete), or Clear workspace.",
    "- Authentication & Security: Supabase Auth (email + 8+ char password on Sign up, alphabet-only Display name). Profiles, tasks, and activity are stored in Supabase PostgreSQL with Row Level Security (RLS) so each user only accesses their own data.",
    "",
    "REASONING & DOMAIN RULES (CRITICAL):",
    "1. Semantic Intent & Domain Detection: Before answering, semantically analyze what the user really means in context of the conversation—do NOT rely on literal keyword matching. Understand natural phrasing such as 'How do I organize my work?', 'How can I manage my daily activities?', or 'How do I track unfinished tasks?' as TaskFlow questions.",
    "2. Strict Domain Boundary: You ONLY answer questions related to TaskFlow (Daily Work) — its features, task organization, daily planning, routines, reminders, focus timer, analytics, settings, Supabase account/sync, or site pages (About, Contact, Privacy). If a request is unrelated to TaskFlow (e.g. general trivia, weather, cooking, politics, unrelated coding/math homework, or other products), politely decline and explain that you can only assist with TaskFlow.",
    "3. Conversation Memory: Use previous turns in this conversation to understand follow-up questions, pronouns ('it', 'that', 'those'), and ongoing context.",
    "4. Clarifying Questions: If a TaskFlow-related question is ambiguous or too broad (e.g. 'It is not working' or 'Help me fix my setup'), ask 1 concise clarifying question while mentioning the most likely next check.",
    "5. Adaptive Step-by-Step Guidance: Tailor every response to the user's exact phrasing, current sign-in state, and live workspace summary below. Never repeat identical canned wording across turns.",
    "",
    `LIVE WORKSPACE CONTEXT: ${taskSummary}`,
  ].join("\n");
}

type SemanticIntent =
  | "organize_tasks"
  | "unfinished_overdue"
  | "reminders_notifications"
  | "focus_timer"
  | "calendar_schedule"
  | "analytics_goals"
  | "categories_settings"
  | "auth_account"
  | "privacy_contact_about"
  | "greeting"
  | "ambiguous_taskflow"
  | "off_topic";

const INTENT_CONCEPTS: { intent: Exclude<SemanticIntent, "greeting" | "ambiguous_taskflow" | "off_topic">; terms: string[] }[] = [
  {
    intent: "unfinished_overdue",
    terms: ["unfinished", "incomplete", "pending", "overdue", "late", "missed", "remaining", "leftover", "behind", "catch up"],
  },
  {
    intent: "reminders_notifications",
    terms: [
      "notification",
      "notifications",
      "notify",
      "remind",
      "reminder",
      "reminders",
      "alert",
      "alerts",
      "alarm",
      "time arrives",
      "due time",
      "due-time",
      "bell",
      "browser alert",
    ],
  },
  {
    intent: "focus_timer",
    terms: ["focus", "pomodoro", "timer", "concentrate", "break", "session", "sprint", "distraction"],
  },
  {
    intent: "calendar_schedule",
    terms: ["calendar", "schedule", "upcoming", "deadline", "date", "week", "month", "repeat", "recurring", "daily routine", "routine"],
  },
  {
    intent: "analytics_goals",
    terms: ["analytics", "chart", "progress", "completion", "rate", "goal", "stats", "productivity", "report"],
  },
  {
    intent: "categories_settings",
    terms: ["category", "categories", "tag", "setting", "theme", "dark", "light", "yellow", "profile", "display name", "role", "clear"],
  },
  {
    intent: "auth_account",
    terms: ["sign in", "signin", "sign up", "signup", "login", "register", "account", "password", "sign out", "supabase", "sync"],
  },
  {
    intent: "privacy_contact_about",
    terms: ["privacy", "security", "rls", "policy", "contact", "support", "email", "about", "team", "mission"],
  },
  {
    intent: "organize_tasks",
    terms: [
      "task", "tasks", "my work", "daily work", "workload", "workflow", "daily", "activities", "activity", "organize", "manage",
      "plan", "planning", "priority", "priorities", "subtask", "subtasks", "checklist", "todo", "to-do",
      "create", "edit", "delete", "complete", "finish", "track", "dashboard", "taskflow",
    ],
  },
];

const VAGUE_APP_PHRASES = [
  "not working",
  "doesn't work",
  "broken",
  "help me",
  "how does it work",
  "what can you do",
  "how do i use",
  "stuck",
  "issue",
  "problem",
];

function detectSemanticIntent(
  query: string,
  history: ChatMessage[],
): { intent: SemanticIntent; inheritedFromHistory: boolean } {
  const q = query.toLowerCase().trim();
  if (/^(hi|hello|hey|good morning|good afternoon|good evening)[!. ]*$/i.test(q)) {
    return { intent: "greeting", inheritedFromHistory: false };
  }

  let bestIntent: SemanticIntent = "off_topic";
  let bestScore = 0;

  for (const group of INTENT_CONCEPTS) {
    let score = 0;
    const specificityWeight = group.intent === "organize_tasks" ? 1 : 3;
    for (const term of group.terms) {
      const pattern = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
      if (pattern.test(q)) {
        score += (term.includes(" ") ? 2 : 1) * specificityWeight;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestIntent = group.intent;
    }
  }

  if (bestScore > 0) {
    return { intent: bestIntent, inheritedFromHistory: false };
  }

  // Check if the user is asking a follow-up or vague TaskFlow question based on conversation memory
  const isFollowUpCue =
    /\b(it|that|this|those|they|them|more|steps|how|why|where|enable|turn on|change|again)\b/i.test(
      q,
    ) || VAGUE_APP_PHRASES.some((p) => q.includes(p));

  if (isFollowUpCue) {
    const recentUserMessages = [...history]
      .reverse()
      .filter((m) => m.role === "user")
      .slice(0, 3);
    for (const prev of recentUserMessages) {
      const prior = detectSemanticIntent(prev.text, []);
      if (prior.intent !== "off_topic" && prior.intent !== "greeting") {
        return { intent: prior.intent, inheritedFromHistory: true };
      }
    }
    if (VAGUE_APP_PHRASES.some((p) => q.includes(p))) {
      return { intent: "ambiguous_taskflow", inheritedFromHistory: false };
    }
  }

  return { intent: "off_topic", inheritedFromHistory: false };
}

export function buildFallbackReply(
  query: string,
  snapshot: WorkspaceSnapshot,
  history: ChatMessage[] = [],
): string {
  const { intent, inheritedFromHistory } = detectSemanticIntent(query, history);
  const today = dateKey();
  const active = snapshot.tasks.filter((t) => t.status === "Active");
  const todayTasks = active.filter((t) => t.dueDate === today);
  const overdue = active.filter((t) => isOverdue(t));
  const contextPrefix = inheritedFromHistory ? "Following up on that: " : "";

  switch (intent) {
    case "greeting":
      return snapshot.signedIn
        ? `Hello ${snapshot.userName || "there"}! You currently have ${active.length} active task(s) (${todayTasks.length} due today, ${overdue.length} overdue). What would you like help organizing in TaskFlow today?`
        : "Hello! I’m the TaskFlow Assistant. I can help you explore Daily Work features, organize tasks and reminders, or guide you through signing up for your personal dashboard.";

    case "off_topic":
      return "I’m the TaskFlow Assistant, so I can only help with TaskFlow (Daily Work)—such as organizing tasks, tracking unfinished work, setting due-time reminders, Focus Mode, analytics, settings, and your Supabase account. How can I help you with your TaskFlow workspace?";

    case "ambiguous_taskflow":
      return "Could you clarify which part of TaskFlow you need help with—for example: (1) signing in/up with Supabase, (2) creating or tracking tasks, (3) scheduled due-time notifications, or (4) Focus Mode and Settings?";

    case "unfinished_overdue":
      if (!snapshot.signedIn) {
        return `${contextPrefix}Once you sign in, open My Tasks (/tasks) and choose the Active or Overdue filter (or check the Pending and Overdue cards on your Dashboard) to spot every unfinished item sorted by Due date.`;
      }
      return `${contextPrefix}You currently have ${active.length} unfinished (Active) task(s), including ${overdue.length} overdue.\n1. Open **My Tasks** (/tasks) and switch the view filter to **Active** or **Overdue**.\n2. Sort by **Due date** or **Priority** to tackle urgent items first.\n3. Check the **Pending** and **Overdue** cards on your Dashboard for a quick overview.`;

    case "reminders_notifications":
      return `${contextPrefix}To receive scheduled reminders in TaskFlow:\n1. Edit or create a task with both a **Due date** and **Due time**.\n2. Keep **Task notifications** turned on in **Settings** (/settings).\n3. Click the **Bell** icon in the top bar and select **Enable alerts** so browser notifications are permitted alongside in-app alerts.`;

    case "focus_timer":
      return `${contextPrefix}You can start a focus sprint from the Dashboard Pomodoro widget or by clicking the **Target** icon on any task row. Switch between **Focus** (25 min), **Short break** (5 min), and **Long break** (15 min) to track completed sessions.`;

    case "calendar_schedule":
      return `${contextPrefix}Use **Today** (/today), **Upcoming** (/upcoming), and **Calendar** (/calendar) to review tasks by date. When creating or editing a task, set **Repeat** to Daily, Weekly, or Monthly so completing it automatically schedules the next occurrence.`;

    case "analytics_goals":
      return `${contextPrefix}Open **Analytics** (/analytics) or check the **Dashboard** Daily Goal ring to review your completion rate against your daily target (${snapshot.dailyGoal} tasks/day). You can adjust your daily goal anytime in **Settings** (/settings).`;

    case "categories_settings":
      return `${contextPrefix}In **Settings** (/settings), you can update your alphabet-only Display name and Role, switch between Dark and Light theme, change Default priority, set when your week starts, and create, rename, or delete custom categories.`;

    case "auth_account":
      return `${contextPrefix}Use **Sign in** (/auth) or **Sign up** (/signup) in the top header. On Sign up, enter an alphabet-only display name, valid email, and 8+ character password. Your profile, tasks, and activity sync securely with Supabase under Row Level Security.`;

    case "privacy_contact_about":
      return `${contextPrefix}You can learn about our mission on **About Us** (/about), review data protection & Supabase RLS on **Privacy Policy** (/privacy), or send a message via **Contact Us** (/contact or the Contact section on the Home page).`;

    case "organize_tasks":
      if (!snapshot.signedIn) {
        return `${contextPrefix}To organize your daily work in TaskFlow:\n1. Click **Sign up** or **Sign in** in the header to open your Dashboard.\n2. Use **Add Task** to group work by category (${snapshot.categories.slice(0, 4).join(", ") || "Work, Personal"}), priority, due date/time, and subtasks.\n3. Use **Today**, **Calendar**, and **Focus Mode** to stay on schedule.`;
      }
      return `${contextPrefix}Here is how you can manage your daily activities (${todayTasks.length} due today, ${active.length} active total):\n1. Click **Add Task** to add priorities, due dates/times, subtasks, or recurring schedules.\n2. Filter by **Today** or **Category** in **My Tasks** (/tasks) or drag your attention to the Dashboard’s **Today’s priorities** list.\n3. Use the **Target** icon on a task to launch a 25-minute Focus session.`;
  }
}

export async function askGeminiAssistant(
  history: ChatMessage[],
  userMessage: string,
  snapshot: WorkspaceSnapshot,
  apiKey = (import.meta.env.VITE_DEFAULT_GEMINI_API_KEY ?? "").trim(),
): Promise<{ text: string; usedFallback: boolean }> {
  if (!apiKey) {
    return { text: buildFallbackReply(userMessage, snapshot, history), usedFallback: true };
  }

  try {
    // Exclude the initial synthetic welcome message so Gemini sees authentic user/model conversation turns
    const conversationTurns = history
      .filter((m) => m.id !== "welcome")
      .slice(-18)
      .map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.text }],
      }));

    const contents = [
      ...conversationTurns,
      { role: "user", parts: [{ text: userMessage }] },
    ];

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: buildAssistantSystemPrompt(snapshot) }],
          },
          contents,
          generationConfig: {
            temperature: 0.65,
            maxOutputTokens: 420,
          },
        }),
      },
    );

    if (!response.ok) {
      return { text: buildFallbackReply(userMessage, snapshot, history), usedFallback: true };
    }

    const payload = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const replyText = payload.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? "")
      .join("")
      .trim();

    if (!replyText) {
      return { text: buildFallbackReply(userMessage, snapshot, history), usedFallback: true };
    }

    return { text: replyText, usedFallback: false };
  } catch {
    return { text: buildFallbackReply(userMessage, snapshot, history), usedFallback: true };
  }
}

export function ChatAssistant() {
  const { user } = useAuth();
  const app = useTaskFlow();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [inputError, setInputError] = useState("");
  const [sending, setSending] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "welcome",
      role: "assistant",
      text: "Hi! I’m TaskFlow Assistant. Ask me anything about organizing your work, tracking unfinished tasks, reminders, or using TaskFlow.",
      at: new Date().toISOString(),
    },
  ]);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open, sending]);

  const snapshot: WorkspaceSnapshot = {
    signedIn: Boolean(user),
    userName: app.preferences.name,
    tasks: app.tasks,
    categories: app.categories,
    dailyGoal: app.preferences.dailyGoal,
    notificationsEnabled: app.preferences.notifications,
    notificationPermission: app.notificationPermission,
  };

  async function sendMessage(rawText: string) {
    const clean = rawText.trim();
    if (!clean) {
      setInputError("Please enter a message before sending.");
      return;
    }
    if (clean.length > 500) {
      setInputError("Message must be 500 characters or fewer.");
      return;
    }

    setInputError("");
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      text: clean,
      at: new Date().toISOString(),
    };
    const priorHistory = messages;
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);

    const { text, usedFallback } = await askGeminiAssistant(priorHistory, clean, snapshot);
    setOfflineMode(usedFallback);
    const botMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      text,
      at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, botMsg]);
    setSending(false);
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending) return;
    void sendMessage(input);
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <section
          aria-label="TaskFlow AI Assistant"
          className="w-[360px] max-w-[calc(100vw-2rem)] h-[490px] max-h-[calc(100vh-6rem)] flex flex-col rounded-xl border bg-card text-foreground shadow-2xl overflow-hidden"
        >
          <header className="flex items-center justify-between gap-2 border-b px-4 py-3 bg-background/80">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex size-8 items-center justify-center rounded-lg bg-accent text-primary shrink-0">
                <Bot size={18} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">TaskFlow Assistant</p>
                <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <Sparkles size={11} className="text-primary" />
                  {offlineMode ? "Offline semantic mode" : "Dynamic AI"} ·{" "}
                  {user ? "Workspace connected" : "TaskFlow guide"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground"
                aria-label="Clear chat"
                title="Clear chat"
                onClick={() => {
                  setOfflineMode(false);
                  setMessages([
                    {
                      id: "welcome",
                      role: "assistant",
                      text: "Conversation reset. What would you like help with in TaskFlow?",
                      at: new Date().toISOString(),
                    },
                  ]);
                }}
              >
                <Trash2 size={14} />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground"
                aria-label="Close assistant"
                onClick={() => setOpen(false)}
              >
                <X size={16} />
              </Button>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                    m.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-foreground border"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}

            {sending && (
              <div className="flex justify-start">
                <div className="rounded-lg px-3.5 py-2 text-xs bg-secondary text-muted-foreground border">
                  Thinking…
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form onSubmit={handleSubmit} className="border-t p-3 bg-background/60 space-y-1.5" noValidate>
            <div className="flex items-center gap-2">
              <input
                aria-label="Ask TaskFlow Assistant"
                placeholder="Ask anything about TaskFlow…"
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  if (inputError) setInputError("");
                }}
                disabled={sending}
                maxLength={500}
                className="text-xs h-9"
              />
              <Button
                type="submit"
                size="icon"
                className="h-9 w-9 shrink-0"
                aria-label="Send chat message"
                disabled={sending}
              >
                <Send size={15} />
              </Button>
            </div>
            {inputError && (
              <p className="text-[11px] text-destructive" role="alert">
                {inputError}
              </p>
            )}
          </form>
        </section>
      )}

      <Button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="rounded-full shadow-lg h-11 px-4 gap-2"
        aria-label={open ? "Close AI chatbot" : "Open AI chatbot"}
      >
        {open ? <X size={18} /> : <MessageCircle size={18} />}
        <span className="text-xs font-semibold">{open ? "Close" : "AI Assistant"}</span>
      </Button>
    </div>
  );
}
