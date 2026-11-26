import { useState } from "react";
import { Sun, Moon, Pencil, Trash2, Plus, Save, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useTaskFlow } from "./store";
import { priorities, defaultCategories, type Priority } from "./model";
import { ConfirmDialog } from "./task-ui";
function CategoryRow({ name }: { name: string }) {
  const app = useTaskFlow();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(name);
  const [deleting, setDeleting] = useState(false);
  const custom = !defaultCategories.includes(name);
  return (
    <div className="flex items-center gap-2 py-3 border-b last:border-0">
      {editing ? (
        <input
          aria-label={`Rename ${name}`}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="py-2"
        />
      ) : (
        <span className="text-xs flex-1">
          {name}
          {!custom && <span className="text-muted-foreground text-[10px] ml-2">Default</span>}
        </span>
      )}
      {custom && (
        <>
          {editing ? (
            <>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Save category"
                onClick={() => {
                  if (app.renameCategory(name, value)) setEditing(false);
                }}
              >
                <Save />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Cancel category edit"
                onClick={() => setEditing(false)}
              >
                <X />
              </Button>
            </>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Rename ${name}`}
              onClick={() => {
                setValue(name);
                setEditing(true);
              }}
            >
              <Pencil size={13} />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Delete category ${name}`}
            onClick={() => setDeleting(true)}
          >
            <Trash2 size={13} />
          </Button>
        </>
      )}
      <ConfirmDialog
        open={deleting}
        onClose={() => setDeleting(false)}
        onConfirm={() => app.deleteCategory(name)}
        title={`Delete ${name}?`}
        description="Tasks in this category will be moved to Personal. This cannot be undone."
      />
    </div>
  );
}
export function SettingsPage() {
  const app = useTaskFlow();
  const [name, setName] = useState(app.preferences.name);
  const [role, setRole] = useState(app.preferences.role);
  const [category, setCategory] = useState("");
  const [clear, setClear] = useState(false);
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow mb-3">Make yourself at home</div>
          <h1>Settings</h1>
          <p>A workspace that works the way you do.</p>
        </div>
      </div>
      <div className="settings-grid">
        <div className="space-y-6">
          <section className="panel">
            <div className="panel-header">
              <h2>Your profile</h2>
            </div>
            <form
              className="p-[22px] space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!name.trim()) {
                  toast.error("Display name is required");
                  return;
                }
                app.updatePreferences({ name: name.trim(), role: role.trim() });
                toast.success("Profile saved");
              }}
            >
              <div className="field">
                <label htmlFor="display-name">Display name</label>
                <input
                  id="display-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  maxLength={60}
                />
              </div>
              <div className="field">
                <label htmlFor="profile-role">Role</label>
                <input
                  id="profile-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  maxLength={100}
                />
              </div>
              <Button type="submit">
                <Save />
                Save profile
              </Button>
            </form>
          </section>
          <section className="panel">
            <div className="panel-header">
              <h2>Preferences</h2>
            </div>
            <div className="px-[22px] pb-2">
              <div className="setting-row">
                <div>
                  <h3>Appearance</h3>
                  <p>Your workspace, in the right light.</p>
                </div>
                <div className="timer-mode">
                  <Button
                    variant="ghost"
                    size="sm"
                    data-active={app.preferences.theme === "dark"}
                    onClick={() => app.updatePreferences({ theme: "dark" })}
                  >
                    <Moon />
                    Dark
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    data-active={app.preferences.theme === "light"}
                    onClick={() => app.updatePreferences({ theme: "light" })}
                  >
                    <Sun />
                    Light
                  </Button>
                </div>
              </div>
              <div className="setting-row">
                <div>
                  <h3>Default priority</h3>
                  <p>A starting point for new tasks.</p>
                </div>
                <select
                  aria-label="Default priority"
                  value={app.preferences.defaultPriority}
                  onChange={(e) =>
                    app.updatePreferences({ defaultPriority: e.target.value as Priority })
                  }
                >
                  {priorities.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="setting-row">
                <div>
                  <h3>Week starts on</h3>
                  <p>For your calendar and weekly charts.</p>
                </div>
                <select
                  aria-label="Week starts on"
                  value={app.preferences.weekStart}
                  onChange={(e) =>
                    app.updatePreferences({ weekStart: Number(e.target.value) as 0 | 1 })
                  }
                >
                  <option value={1}>Monday</option>
                  <option value={0}>Sunday</option>
                </select>
              </div>
              <div className="setting-row">
                <div>
                  <h3>Task notifications</h3>
                  <p>Celebrate updates with a notification.</p>
                </div>
                <input
                  type="checkbox"
                  aria-label="Task notifications"
                  checked={app.preferences.notifications}
                  onChange={(e) => app.updatePreferences({ notifications: e.target.checked })}
                />
              </div>
              <div className="setting-row">
                <div>
                  <h3>Daily completion goal</h3>
                  <p>Your target number of daily wins.</p>
                </div>
                <input
                  type="number"
                  aria-label="Daily completion goal"
                  min={1}
                  max={100}
                  value={app.preferences.dailyGoal}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    if (n > 0 && n <= 100) app.updatePreferences({ dailyGoal: n });
                  }}
                />
              </div>
            </div>
          </section>
          <section className="panel border-destructive/30">
            <div className="panel-header">
              <h2 className="text-destructive">Clear workspace</h2>
            </div>
            <div className="p-[22px]">
              <p className="text-xs text-muted-foreground mb-5 leading-relaxed">
                Permanently delete all tasks, activity, custom categories and preferences from this
                browser.
              </p>
              <Button variant="destructive" onClick={() => setClear(true)}>
                <Trash2 />
                Clear all application data
              </Button>
            </div>
          </section>
        </div>
        <div className="space-y-6">
          <section className="panel">
            <div className="panel-header">
              <h2>Categories</h2>
              <span className="text-xs text-muted-foreground">{app.categories.length}</span>
            </div>
            <div className="p-[22px] pt-3">
              {app.categories.map((c) => (
                <CategoryRow key={c} name={c} />
              ))}
              <form
                className="flex gap-2 mt-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (app.addCategory(category)) setCategory("");
                }}
              >
                <input
                  aria-label="New category name"
                  placeholder="New category…"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  maxLength={40}
                />
                <Button type="submit" size="icon" aria-label="Create category">
                  <Plus />
                </Button>
              </form>
            </div>
          </section>
          <section className="panel">
            <div className="panel-header">
              <h2>Focus sessions</h2>
            </div>
            <div className="p-[22px]">
              <div className="setting-row pt-0">
                <h3>Focus</h3>
                <span className="text-muted-foreground text-xs">25 minutes</span>
              </div>
              <div className="setting-row">
                <h3>Short break</h3>
                <span className="text-muted-foreground text-xs">5 minutes</span>
              </div>
              <div className="setting-row">
                <h3>Long break</h3>
                <span className="text-muted-foreground text-xs">15 minutes</span>
              </div>
              <div className="setting-row pb-0">
                <h3>Sessions completed</h3>
                <span className="text-primary">{app.preferences.sessions}</span>
              </div>
            </div>
          </section>
        </div>
      </div>
      <ConfirmDialog
        open={clear}
        onClose={() => setClear(false)}
        onConfirm={app.clearData}
        title="Clear your entire workspace?"
        description="All tasks, activity, categories and preferences will be removed permanently. This action cannot be undone."
      />
    </>
  );
}
