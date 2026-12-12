import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  ListTodo,
  Sun,
  CalendarDays,
  CalendarClock,
  CheckCheck,
  ChartNoAxesCombined,
  Settings2,
  Plus,
  Search,
  Bell,
  Moon,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  Check,
  Layers,
  ArrowUpRight,
  CircleHelp,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Toaster } from "@/components/ui/sonner";
import { useTaskFlow } from "./store";
import { useAuth } from "./auth-context";
import { getUserDisplayName } from "@/lib/supabase";
import { TaskDialog, EmptyState } from "./task-ui";
import { FocusMode } from "./productivity";
import { dateKey } from "./model";
const navItems = [
  { name: "Dashboard", to: "/" as const, icon: LayoutDashboard },
  { name: "My Tasks", to: "/tasks" as const, icon: ListTodo },
  { name: "Today", to: "/today" as const, icon: Sun },
  { name: "Upcoming", to: "/upcoming" as const, icon: CalendarClock },
  { name: "Calendar", to: "/calendar" as const, icon: CalendarDays },
  { name: "Completed", to: "/completed" as const, icon: CheckCheck },
  { name: "Analytics", to: "/analytics" as const, icon: ChartNoAxesCombined },
];
export function AppLayout({ children }: { children: ReactNode }) {
  const app = useTaskFlow();
  const { user, loading: authLoading, signOut } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [help, setHelp] = useState(false);
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (!authLoading && !user) {
      navigate({ to: "/auth", replace: true });
    }
  }, [authLoading, user, navigate]);

  const title =
    [
      ...navItems,
      { name: "Settings", to: "/settings" },
      ...(app.isAdmin ? [{ name: "Admin Dashboard", to: "/admin" }] : []),
    ].find((n) => n.to === path)?.name || "TaskFlow";
  const displayName = getUserDisplayName(user) || app.preferences.name;
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "TF";

  async function handleSignOut() {
    await signOut();
    toast.success("Signed out");
    navigate({ to: "/", replace: true });
  }

  if (authLoading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center bg-background text-muted-foreground"
        role="status"
      >
        Opening your workspace…
      </div>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center bg-background px-4 text-center gap-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold">Sign in to TaskFlow</h1>
          <p className="text-sm text-muted-foreground">
            Please sign in or create an account to open your dashboard.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button asChild variant="outline">
            <Link to="/auth">
              <LogIn size={16} />
              Sign in
            </Link>
          </Button>
          <Button asChild variant="default">
            <Link to="/signup">
              <UserPlus size={16} />
              Sign up
            </Link>
          </Button>
        </div>
      </main>
    );
  }

  return (
    <div className={`${collapsed ? "sidebar-collapsed" : ""} ${mobile ? "mobile-open" : ""}`}>
      {mobile && (
        <div className="fixed inset-0 z-30 bg-overlay md:hidden" onClick={() => setMobile(false)} />
      )}
      <aside className="app-sidebar" aria-label="Main navigation">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <Check size={23} strokeWidth={3} />
          </span>
          <span className="sidebar-label">
            TaskFlow<span className="text-primary">.</span>
          </span>
        </Link>
        <div className="px-5 mb-6">
          <Button
            className="w-full"
            onClick={() => {
              app.openTask();
              setMobile(false);
            }}
            aria-label="Add task"
          >
            <Plus />
            <span className="sidebar-label">Add Task</span>
          </Button>
        </div>
        <div className="eyebrow px-7 mb-3 sidebar-extra">Workspace</div>
        <nav>
          {navItems.map((n) => (
            <Link
              key={n.name}
              to={n.to}
              className="nav-link"
              title={n.name}
              activeOptions={{ exact: true }}
              onClick={() => {
                setMobile(false);
                app.setSearch("");
              }}
            >
              <n.icon />
              <span className="sidebar-label">{n.name}</span>
              {n.name === "My Tasks" && (
                <span className="nav-count sidebar-label">
                  {app.tasks.filter((t) => t.status === "Active").length}
                </span>
              )}
              {n.name === "Today" && (
                <span className="nav-count sidebar-label">
                  {app.tasks.filter((t) => t.status === "Active" && t.dueDate === dateKey())
                    .length || ""}
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="sidebar-extra">
          <div className="sidebar-section-label flex justify-between">
            My categories
            <Button
              variant="ghost"
              size="icon"
              className="h-4 w-4"
              title="Manage categories"
              asChild
            >
              <Link to="/settings">
                <Plus size={12} />
              </Link>
            </Button>
          </div>
          {app.categories.slice(0, 3).map((c, i) => (
            <Button
              key={c}
              variant="ghost"
              className="w-full justify-start px-7 h-9 text-muted-foreground text-xs"
              onClick={() => {
                app.setSearch(c);
                navigate({ to: "/tasks" });
                setMobile(false);
              }}
            >
              <span
                className={`size-2 rounded-full ${i === 0 ? "bg-mint" : i === 1 ? "bg-info" : "bg-warning"}`}
              />
              {c}
            </Button>
          ))}
        </div>
        <div className="mt-auto pt-8">
          {app.isAdmin && (
            <Link to="/admin" className="nav-link" onClick={() => setMobile(false)}>
              <ShieldCheck />
              <span className="sidebar-label">Admin Dashboard</span>
            </Link>
          )}
          <Link to="/settings" className="nav-link" onClick={() => setMobile(false)}>
            <Settings2 />
            <span className="sidebar-label">Settings</span>
          </Link>
          <Button
            variant="ghost"
            className="nav-link w-[calc(100%-28px)] justify-start"
            onClick={() => setHelp(true)}
            title="Workspace information"
          >
            <CircleHelp />
            <span className="sidebar-label">
              Help & resources
              <ArrowUpRight size={12} className="ml-2 inline" />
            </span>
          </Button>
        </div>
        <div className="sidebar-bottom flex items-center gap-10">
          <div className="flex gap-10 items-center w-full">
            <div className="flex items-center gap-10 w-full">
              <div className="flex items-center gap-3 w-full">
                <span className="avatar">{initials}</span>
                <div className="sidebar-label min-w-0 flex-1">
                  <p className="text-xs font-medium truncate">{displayName}</p>
                  <p className="text-[10px] text-muted-foreground mt-1 truncate">
                    {user?.email || "Personal workspace"}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="sidebar-label h-6 w-6"
                  aria-label="Open profile settings"
                  asChild
                >
                  <Link to="/settings">
                    <ChevronDown size={14} />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </aside>
      <div className="app-main">
        <header className="topbar">
          <div className="topbar-title">
            <Button
              variant="ghost"
              size="icon"
              className="desktop-menu h-7 w-7"
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={() => setCollapsed(!collapsed)}
            >
              {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="mobile-menu"
              aria-label="Open navigation"
              onClick={() => setMobile(!mobile)}
            >
              <Menu />
            </Button>
            <span className="crumb">Workspace</span>
            <ChevronRight size={12} className="crumb" />
            <strong>{title}</strong>
          </div>
          <div className="flex items-center gap-3">
            <div className="search-box">
              <Search />
              <input
                aria-label="Search all tasks"
                placeholder="Search tasks…"
                value={app.search}
                onChange={(e) => {
                  app.setSearch(e.target.value);
                  if (e.target.value && path !== "/tasks") navigate({ to: "/tasks" });
                }}
              />
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Notifications"
                title="Notifications"
                className="relative text-muted-foreground"
                onClick={() => setNotifications(true)}
              >
                <Bell size={17} />
                {app.activity.length > 0 && (
                  <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-primary" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Switch to ${app.preferences.theme === "dark" ? "light" : "dark"} theme`}
                title="Change theme"
                className="text-muted-foreground"
                onClick={() =>
                  app.updatePreferences({
                    theme: app.preferences.theme === "dark" ? "light" : "dark",
                  })
                }
              >
                {app.preferences.theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
              </Button>
            </div>
            <div className="h-6 border-l mx-1" />
            <Dropdown.Root>
              <Dropdown.Trigger asChild>
                <Button variant="ghost" className="p-0 h-9" aria-label="Profile menu">
                  <span className="avatar">{initials}</span>
                  <ChevronDown size={12} className="text-muted-foreground" />
                </Button>
              </Dropdown.Trigger>
              <Dropdown.Portal>
                <Dropdown.Content
                  className="z-50 min-w-52 bg-card border rounded-md p-2 shadow-lg"
                  align="end"
                  sideOffset={12}
                >
                  <div className="p-3">
                    <p className="text-sm font-medium">{displayName}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {user ? user.email : app.preferences.role}
                    </p>
                  </div>
                  <Dropdown.Separator className="border-t my-1" />
                  {app.isAdmin && (
                    <Dropdown.Item asChild>
                      <Button variant="ghost" asChild className="w-full justify-start text-primary">
                        <Link to="/admin">
                          <ShieldCheck />
                          Admin Dashboard
                        </Link>
                      </Button>
                    </Dropdown.Item>
                  )}
                  <Dropdown.Item asChild>
                    <Button variant="ghost" asChild className="w-full justify-start">
                      <Link to="/settings">
                        <Settings2 />
                        Profile & preferences
                      </Link>
                    </Button>
                  </Dropdown.Item>
                  {user ? (
                    <Dropdown.Item asChild>
                      <Button
                        variant="ghost"
                        className="w-full justify-start text-destructive hover:text-destructive"
                        onClick={handleSignOut}
                      >
                        <LogOut />
                        Sign out
                      </Button>
                    </Dropdown.Item>
                  ) : (
                    <>
                      <Dropdown.Item asChild>
                        <Button variant="ghost" asChild className="w-full justify-start">
                          <Link to="/auth">
                            <LogIn />
                            Sign in
                          </Link>
                        </Button>
                      </Dropdown.Item>
                      <Dropdown.Item asChild>
                        <Button variant="ghost" asChild className="w-full justify-start">
                          <Link to="/signup">
                            <UserPlus />
                            Sign up
                          </Link>
                        </Button>
                      </Dropdown.Item>
                    </>
                  )}
                  <Dropdown.Item asChild>
                    <Button
                      variant="ghost"
                      className="w-full justify-start"
                      onClick={() => setHelp(true)}
                    >
                      <Layers />
                      Workspace information
                    </Button>
                  </Dropdown.Item>
                </Dropdown.Content>
              </Dropdown.Portal>
            </Dropdown.Root>
            {/* Visible Sign In / Sign Up / Sign Out buttons on the front topbar */}
            {user ? (
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-destructive hover:text-destructive"
                onClick={handleSignOut}
              >
                <LogOut size={15} />
                <span>Sign out</span>
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <Button asChild variant="outline" size="sm" className="gap-1.5">
                  <Link to="/auth">
                    <LogIn size={15} />
                    <span>Sign in</span>
                  </Link>
                </Button>
                <Button asChild variant="default" size="sm" className="gap-1.5">
                  <Link to="/signup">
                    <UserPlus size={15} />
                    <span>Sign up</span>
                  </Link>
                </Button>
              </div>
            )}

          </div>
        </header>
        <main className="page-content">
          {app.ready ? (
            children
          ) : (
            <div
              className="min-h-96 flex items-center justify-center text-muted-foreground"
              role="status"
            >
              Opening your workspace…
            </div>
          )}
          <footer className="page-footer">
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 bg-primary rounded-full" />
              {user ? `Signed in as ${user.email}` : "All changes saved locally"}
            </span>
            <span>A little progress, every day.</span>
          </footer>
        </main>
      </div>
      <TaskDialog />
      <FocusMode />
      <Toaster theme={app.preferences.theme} position="bottom-left" richColors />
      <Dialog open={notifications} onOpenChange={setNotifications}>
        <DialogContent className="modal-content">
          <DialogTitle>Notifications</DialogTitle>
          <DialogDescription>
            Scheduled task reminders and your latest workspace activity.
          </DialogDescription>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-background/60 p-3 text-xs">
            <span className="text-muted-foreground">
              Browser alerts:{" "}
              <strong className="text-foreground">
                {app.notificationPermission === "granted"
                  ? "Enabled"
                  : app.notificationPermission === "denied"
                    ? "Blocked in browser"
                    : app.notificationPermission === "unsupported"
                      ? "Not supported"
                      : "Not enabled yet"}
              </strong>
            </span>
            <div className="flex items-center gap-2">
              {app.notificationPermission === "default" && (
                <Button size="sm" variant="outline" onClick={() => void app.requestBrowserNotifications()}>
                  Enable alerts
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={app.sendTestNotification}>
                Test alert
              </Button>
            </div>
          </div>
          {app.activity.length === 0 ? (
            <EmptyState title="You’re all caught up" text="New task activity will appear here." />
          ) : (
            <div className="max-h-96 overflow-auto">
              {app.activity.slice(0, 15).map((a) => (
                <div key={a.id} className="border-b py-3">
                  <p className="text-sm">
                    {a.action === "reminder due" ? "Reminder due" : `Task ${a.action}`}:{" "}
                    <span className="text-primary">{a.title}</span>
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(a.at).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={help} onOpenChange={setHelp}>
        <DialogContent className="modal-content">
          <DialogTitle>Your TaskFlow workspace</DialogTitle>
          <DialogDescription>Personal workspace information</DialogDescription>
          <div className="space-y-4 text-sm text-muted-foreground">
            <p>
              Your tasks and preferences are saved on this device, in this browser. They are not
              synced to other devices.
            </p>
            <p>
              Clearing your browser’s website data also removes your saved workspace. You can manage
              your profile, categories and preferences in Settings.
            </p>
            <Button asChild onClick={() => setHelp(false)}>
              <Link to="/settings">
                Open settings
                <ArrowUpRight />
              </Link>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
