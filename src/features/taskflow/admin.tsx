import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  Activity as ActivityIcon,
  AlertTriangle,
  Check,
  CheckCheck,
  ListTodo,
  Lock,
  Mail,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "./auth-context";
import { dateKey, isOverdue, priorities, type Priority, type Task } from "./model";
import { useTaskFlow } from "./store";
import { ConfirmDialog, EmptyState, PriorityBadge } from "./task-ui";
import {
  adminClearAllActivities,
  adminDeleteActivity,
  adminDeleteContactMessage,
  adminDeleteTask,
  adminUpdateContactStatus,
  adminUpdateProfile,
  adminUpsertTask,
  fetchAdminDashboardData,
  type AdminActivity,
  type AdminProfile,
  type AdminTask,
  type ContactMessage,
} from "./admin-sync";

type AdminTab = "activities" | "tasks" | "users" | "messages";

export function AdminDashboard() {
  const { user } = useAuth();
  const app = useTaskFlow();
  const [tab, setTab] = useState<AdminTab>("activities");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<AdminProfile[]>([]);
  const [tasks, setTasks] = useState<AdminTask[]>([]);
  const [activities, setActivities] = useState<AdminActivity[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [contactTableAvailable, setContactTableAvailable] = useState(false);

  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("All");
  const [taskStatusFilter, setTaskStatusFilter] = useState("All");
  const [confirmClearActivities, setConfirmClearActivities] = useState(false);

  // Quick admin task creator
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskUserId, setNewTaskUserId] = useState("");
  const [newTaskCategory, setNewTaskCategory] = useState("Work");
  const [newTaskPriority, setNewTaskPriority] = useState<Priority>("Medium");
  const [newTaskDueDate, setNewTaskDueDate] = useState(dateKey());
  const [creatingTask, setCreatingTask] = useState(false);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setLoadError(null);

    const res = await fetchAdminDashboardData();
    setProfiles(res.profiles);
    setTasks(res.tasks);
    setActivities(res.activities);
    setMessages(res.contactMessages);
    setContactTableAvailable(res.contactTableAvailable);
    if (res.error) setLoadError(res.error);

    setNewTaskUserId((prev) => prev || res.profiles[0]?.id || user?.id || "");
    setLoading(false);
    setRefreshing(false);
  }, [user?.id]);

  useEffect(() => {
    if (!app.isAdmin) return;
    void loadData(false);
  }, [app.isAdmin, loadData]);

  const profileById = useMemo(() => {
    const map = new Map<string, AdminProfile>();
    for (const p of profiles) map.set(p.id, p);
    return map;
  }, [profiles]);

  const filteredActivities = useMemo(() => {
    const q = search.toLowerCase().trim();
    return activities.filter((a) => {
      const owner = profileById.get(a.userId)?.displayName ?? a.userId;
      const matchesAction = actionFilter === "All" || a.action === actionFilter;
      const matchesQuery =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.action.toLowerCase().includes(q) ||
        owner.toLowerCase().includes(q);
      return matchesAction && matchesQuery;
    });
  }, [activities, actionFilter, profileById, search]);

  const filteredTasks = useMemo(() => {
    const q = search.toLowerCase().trim();
    return tasks.filter((t) => {
      const owner = profileById.get(t.userId)?.displayName ?? t.userId;
      const matchesStatus =
        taskStatusFilter === "All" ||
        (taskStatusFilter === "Overdue" ? isOverdue(t) : t.status === taskStatusFilter);
      const matchesQuery =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        owner.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [tasks, taskStatusFilter, profileById, search]);

  const filteredProfiles = useMemo(() => {
    const q = search.toLowerCase().trim();
    return profiles.filter(
      (p) =>
        !q ||
        p.displayName.toLowerCase().includes(q) ||
        p.role.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q),
    );
  }, [profiles, search]);

  const filteredMessages = useMemo(() => {
    const q = search.toLowerCase().trim();
    return messages.filter(
      (m) =>
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.topic.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q),
    );
  }, [messages, search]);

  if (!app.isAdmin) {
    return (
      <section className="panel p-8 max-w-xl mx-auto my-12 text-center space-y-4">
        <span className="inline-flex size-12 items-center justify-center rounded-full bg-destructive/15 text-destructive mx-auto">
          <Lock size={22} />
        </span>
        <h1 className="text-2xl font-semibold">403 — Admin Access Restricted</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          This admin dashboard is restricted exclusively to the workspace administrator. Regular
          users cannot view or manage project-wide activities here.
        </p>
        <Button asChild>
          <Link to="/">Return to Dashboard</Link>
        </Button>
      </section>
    );
  }

  async function handleCreateAdminTask(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const title = newTaskTitle.trim();
    const targetUser = newTaskUserId || user?.id || "";
    if (title.length < 2) {
      toast.error("Task title must be at least 2 characters.");
      return;
    }
    if (!targetUser) {
      toast.error("Select a user profile first.");
      return;
    }

    setCreatingTask(true);
    const task: Task = {
      id: crypto.randomUUID(),
      title,
      description: "Created from Admin Dashboard",
      category: newTaskCategory,
      priority: newTaskPriority,
      startDate: "",
      dueDate: newTaskDueDate,
      dueTime: "",
      status: "Active",
      subtasks: [],
      recurrence: "None",
      createdAt: new Date().toISOString(),
      completedAt: "",
    };

    const { error } = await adminUpsertTask(targetUser, task, "created");
    setCreatingTask(false);
    if (error) {
      toast.error(`Failed to create task: ${error}`);
      return;
    }

    toast.success("Task created in Supabase");
    setNewTaskTitle("");
    await loadData(true);
  }

  async function handleToggleAdminTask(task: AdminTask) {
    const nextDone = task.status !== "Completed";
    const now = new Date().toISOString();
    const updated: Task = {
      ...task,
      status: nextDone ? "Completed" : "Active",
      completedAt: nextDone ? now : "",
    };
    const { error } = await adminUpsertTask(
      task.userId,
      updated,
      nextDone ? "completed" : "reopened",
    );
    if (error) {
      toast.error(`Failed to update task: ${error}`);
      return;
    }
    toast.success(nextDone ? "Task marked completed" : "Task reopened");
    await loadData(true);
  }

  async function handleDeleteAdminTask(task: AdminTask) {
    const { error } = await adminDeleteTask(task.userId, task.id);
    if (error) {
      toast.error(`Failed to delete task: ${error}`);
      return;
    }
    setTasks((prev) => prev.filter((t) => !(t.id === task.id && t.userId === task.userId)));
    toast.success("Task deleted from Supabase");
  }

  async function handleDeleteActivity(item: AdminActivity) {
    const { error } = await adminDeleteActivity(item.userId, item.id);
    if (error) {
      toast.error(`Failed to delete activity: ${error}`);
      return;
    }
    setActivities((prev) => prev.filter((a) => !(a.id === item.id && a.userId === item.userId)));
    toast.success("Activity removed");
  }

  async function handleClearAllActivities() {
    const { error } = await adminClearAllActivities();
    if (error) {
      toast.error(`Failed to clear activities: ${error}`);
      return;
    }
    setActivities([]);
    toast.success("All activity logs cleared");
  }

  async function handleToggleUserAdmin(profile: AdminProfile) {
    if (profile.id === user?.id && profile.isAdmin) {
      toast.error("You cannot remove your own admin access while signed in.");
      return;
    }
    const nextAdmin = !profile.isAdmin;
    const { error } = await adminUpdateProfile(profile.id, { isAdmin: nextAdmin });
    if (error) {
      toast.error(`Failed to update profile: ${error}`);
      return;
    }
    setProfiles((prev) =>
      prev.map((p) => (p.id === profile.id ? { ...p, isAdmin: nextAdmin } : p)),
    );
    toast.success(nextAdmin ? "Admin access granted" : "Admin access removed");
  }

  async function handleUpdateUserGoal(profile: AdminProfile, delta: number) {
    const nextGoal = Math.max(1, Math.min(100, profile.dailyGoal + delta));
    if (nextGoal === profile.dailyGoal) return;
    const { error } = await adminUpdateProfile(profile.id, { dailyGoal: nextGoal });
    if (error) {
      toast.error(`Failed to update goal: ${error}`);
      return;
    }
    setProfiles((prev) =>
      prev.map((p) => (p.id === profile.id ? { ...p, dailyGoal: nextGoal } : p)),
    );
  }

  async function handleToggleContactStatus(msg: ContactMessage) {
    const nextStatus = msg.status === "Resolved" ? "New" : "Resolved";
    const { error } = await adminUpdateContactStatus(msg.id, nextStatus);
    if (error) {
      toast.error(`Failed to update message: ${error}`);
      return;
    }
    setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, status: nextStatus } : m)));
  }

  async function handleDeleteContactMessage(msg: ContactMessage) {
    const { error } = await adminDeleteContactMessage(msg.id);
    if (error) {
      toast.error(`Failed to delete message: ${error}`);
      return;
    }
    setMessages((prev) => prev.filter((m) => m.id !== msg.id));
    toast.success("Inquiry deleted");
  }

  const activeTasksCount = tasks.filter((t) => t.status === "Active").length;
  const completedTasksCount = tasks.filter((t) => t.status === "Completed").length;
  const newContactsCount = messages.filter((m) => m.status === "New").length;

  return (
    <div className="space-y-6">
      <div className="page-heading">
        <div>
          <div className="eyebrow mb-2 flex items-center gap-2 text-primary">
            <ShieldCheck size={14} />
            <span>Owner-only · Persistent Supabase Admin</span>
          </div>
          <h1>Admin Dashboard</h1>
          <p>
            Manage all project activities, tasks, user profiles, and inquiries in one centralized
            console.
          </p>
        </div>
        <Button
          variant="outline"
          className="mt-4 gap-2"
          onClick={() => void loadData(true)}
          disabled={refreshing}
        >
          <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
          {refreshing ? "Syncing…" : "Refresh Supabase"}
        </Button>
      </div>

      {loadError && (
        <div className="panel border-destructive/40 bg-destructive/10 p-4 flex items-start gap-3 text-xs">
          <AlertTriangle size={18} className="text-destructive shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-destructive">Supabase Admin Query Error</p>
            <p className="text-muted-foreground">
              {loadError} — Ensure you ran the one-time Admin RLS SQL script in Supabase SQL Editor
              so your account has <code>is_admin = true</code>.
            </p>
          </div>
        </div>
      )}

      <div className="stats-grid">
        <div className="panel p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Project Activities</span>
            <ActivityIcon size={16} className="text-primary" />
          </div>
          <div className="text-3xl font-bold">{activities.length}</div>
          <p className="text-xs text-muted-foreground">Logged events across workspace</p>
        </div>

        <div className="panel p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>All Tasks</span>
            <ListTodo size={16} className="text-info" />
          </div>
          <div className="text-3xl font-bold">{tasks.length}</div>
          <p className="text-xs text-muted-foreground">
            {activeTasksCount} active · {completedTasksCount} completed
          </p>
        </div>

        <div className="panel p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Registered Users</span>
            <Users size={16} className="text-warning" />
          </div>
          <div className="text-3xl font-bold">{profiles.length}</div>
          <p className="text-xs text-muted-foreground">
            {profiles.filter((p) => p.isAdmin).length} admin account(s)
          </p>
        </div>

        <div className="panel p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Contact Inquiries</span>
            <Mail size={16} className="text-primary" />
          </div>
          <div className="text-3xl font-bold">{messages.length}</div>
          <p className="text-xs text-muted-foreground">
            {contactTableAvailable ? `${newContactsCount} unread / new` : "Optional table not created"}
          </p>
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="panel p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "activities", label: `Activities (${activities.length})` },
              { id: "tasks", label: `All Tasks (${tasks.length})` },
              { id: "users", label: `Users (${profiles.length})` },
              { id: "messages", label: `Contact (${messages.length})` },
            ] as const
          ).map((item) => (
            <Button
              key={item.id}
              variant={tab === item.id ? "default" : "outline"}
              size="sm"
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </Button>
          ))}
        </div>
        <div className="w-full md:w-72">
          <input
            aria-label="Filter admin records"
            placeholder="Search by title, user, or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 text-xs"
          />
        </div>
      </div>

      {loading ? (
        <div className="panel p-12 text-center text-muted-foreground" role="status">
          Loading project data from Supabase…
        </div>
      ) : (
        <>
          {tab === "activities" && (
            <section className="panel p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold mr-2">Activity Feed</h2>
                  {["All", "created", "updated", "completed", "reopened", "deleted", "reminder due"].map(
                    (act) => (
                      <Button
                        key={act}
                        size="sm"
                        variant={actionFilter === act ? "default" : "ghost"}
                        onClick={() => setActionFilter(act)}
                      >
                        {act}
                      </Button>
                    ),
                  )}
                </div>
                {activities.length > 0 && (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setConfirmClearActivities(true)}
                  >
                    <Trash2 size={14} />
                    Clear all activities
                  </Button>
                )}
              </div>

              {filteredActivities.length === 0 ? (
                <EmptyState
                  title="No matching activities"
                  text="Activity events from tasks and reminders will appear here."
                />
              ) : (
                <div className="divide-y">
                  {filteredActivities.map((item) => {
                    const owner = profileById.get(item.userId);
                    return (
                      <div
                        key={`${item.userId}-${item.id}`}
                        className="py-3 flex items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">
                            <span className="text-primary uppercase text-[11px] font-semibold mr-2">
                              {item.action}
                            </span>
                            {item.title}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            By <span className="text-foreground">{owner?.displayName ?? item.userId}</span> ·{" "}
                            {new Date(item.at).toLocaleString()}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete activity ${item.title}`}
                          onClick={() => void handleDeleteActivity(item)}
                        >
                          <Trash2 size={15} />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {tab === "tasks" && (
            <section className="space-y-4">
              <form
                onSubmit={handleCreateAdminTask}
                className="panel p-5 grid sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
              >
                <div className="lg:col-span-2 space-y-1">
                  <label htmlFor="admin-task-title" className="text-xs text-muted-foreground">
                    New Task Title
                  </label>
                  <input
                    id="admin-task-title"
                    placeholder="Assign or add a task…"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="admin-task-user" className="text-xs text-muted-foreground">
                    User Profile
                  </label>
                  <select
                    id="admin-task-user"
                    value={newTaskUserId}
                    onChange={(e) => setNewTaskUserId(e.target.value)}
                    className="h-9 text-xs"
                  >
                    {profiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.displayName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="admin-task-priority" className="text-xs text-muted-foreground">
                    Priority
                  </label>
                  <select
                    id="admin-task-priority"
                    value={newTaskPriority}
                    onChange={(e) => setNewTaskPriority(e.target.value as Priority)}
                    className="h-9 text-xs"
                  >
                    {priorities.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="admin-task-due" className="text-xs text-muted-foreground">
                    Due Date
                  </label>
                  <input
                    id="admin-task-due"
                    type="date"
                    value={newTaskDueDate}
                    onChange={(e) => setNewTaskDueDate(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
                <Button type="submit" disabled={creatingTask} className="h-9 gap-1.5">
                  <Plus size={15} />
                  {creatingTask ? "Adding…" : "Add Task"}
                </Button>
              </form>

              <div className="panel p-6 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold mr-2">All Project Tasks</h2>
                  {["All", "Active", "Completed", "Overdue"].map((status) => (
                    <Button
                      key={status}
                      size="sm"
                      variant={taskStatusFilter === status ? "default" : "ghost"}
                      onClick={() => setTaskStatusFilter(status)}
                    >
                      {status}
                    </Button>
                  ))}
                </div>

                {filteredTasks.length === 0 ? (
                  <EmptyState
                    title="No tasks found"
                    text="Create a task above or adjust your status filter."
                  />
                ) : (
                  <div className="divide-y">
                    {filteredTasks.map((task) => {
                      const owner = profileById.get(task.userId);
                      const done = task.status === "Completed";
                      return (
                        <div
                          key={`${task.userId}-${task.id}`}
                          className="py-3 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className={`h-7 w-7 rounded-full border ${
                                done ? "bg-primary text-primary-foreground border-primary" : ""
                              }`}
                              aria-label={`${done ? "Reopen" : "Complete"} ${task.title}`}
                              onClick={() => void handleToggleAdminTask(task)}
                            >
                              {done && <Check size={13} />}
                            </Button>
                            <div className="min-w-0">
                              <p
                                className={`text-sm font-medium truncate ${
                                  done ? "line-through text-muted-foreground" : ""
                                }`}
                              >
                                {task.title}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {owner?.displayName ?? task.userId} · {task.category} ·{" "}
                                {task.dueDate || "No due date"}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <PriorityBadge priority={task.priority} />
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Delete task ${task.title}`}
                              onClick={() => void handleDeleteAdminTask(task)}
                            >
                              <Trash2 size={15} />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          )}

          {tab === "users" && (
            <section className="panel p-6 space-y-4">
              <h2 className="text-base font-semibold">Registered User Profiles</h2>
              {filteredProfiles.length === 0 ? (
                <EmptyState title="No user profiles found" text="Signed-up users appear here." />
              ) : (
                <div className="divide-y">
                  {filteredProfiles.map((profile) => {
                    const userTasks = tasks.filter((t) => t.userId === profile.id).length;
                    return (
                      <div
                        key={profile.id}
                        className="py-4 flex flex-wrap items-center justify-between gap-4"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold">{profile.displayName}</p>
                            {profile.isAdmin && (
                              <span className="rounded bg-accent px-2 py-0.5 text-[10px] font-semibold text-primary">
                                Admin
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {profile.role} · {userTasks} task(s) · {profile.sessions} focus session(s) ·
                            Goal: {profile.dailyGoal}/day
                          </p>
                          <p className="text-[11px] text-muted-foreground font-mono truncate">
                            {profile.id}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void handleUpdateUserGoal(profile, -1)}
                          >
                            Goal -1
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void handleUpdateUserGoal(profile, 1)}
                          >
                            Goal +1
                          </Button>
                          <Button
                            size="sm"
                            variant={profile.isAdmin ? "secondary" : "outline"}
                            onClick={() => void handleToggleUserAdmin(profile)}
                          >
                            {profile.isAdmin ? "Revoke Admin" : "Make Admin"}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {tab === "messages" && (
            <section className="panel p-6 space-y-4">
              <h2 className="text-base font-semibold">Contact Us Inquiries</h2>
              {!contactTableAvailable ? (
                <EmptyState
                  title="Contact table not set up yet"
                  text="Run the optional contact_messages SQL snippet in Supabase SQL Editor to store and manage Contact Us form submissions here."
                />
              ) : filteredMessages.length === 0 ? (
                <EmptyState
                  title="No contact inquiries yet"
                  text="Messages submitted via the Contact Us page or Home page section will appear here."
                />
              ) : (
                <div className="divide-y">
                  {filteredMessages.map((msg) => (
                    <div key={msg.id} className="py-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold">
                            {msg.name}{" "}
                            <span className="text-xs font-normal text-muted-foreground">
                              ({msg.email})
                            </span>
                          </p>
                          <p className="text-xs text-primary">{msg.topic}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant={msg.status === "Resolved" ? "secondary" : "default"}
                            onClick={() => void handleToggleContactStatus(msg)}
                          >
                            <CheckCheck size={14} />
                            {msg.status}
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Delete message from ${msg.name}`}
                            onClick={() => void handleDeleteContactMessage(msg)}
                          >
                            <Trash2 size={15} />
                          </Button>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground whitespace-pre-line">
                        {msg.message}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {new Date(msg.createdAt).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}

      <ConfirmDialog
        open={confirmClearActivities}
        onClose={() => setConfirmClearActivities(false)}
        onConfirm={() => void handleClearAllActivities()}
        title="Clear all project activities?"
        description="This permanently removes all rows from the Supabase activity table. Tasks and user profiles will remain."
      />
    </div>
  );
}
