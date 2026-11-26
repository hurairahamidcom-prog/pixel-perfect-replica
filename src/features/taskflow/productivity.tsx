import { useState } from "react";
import { Play, Pause, RotateCcw, Expand, X, Target, Check, Coffee, Headphones } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useTaskFlow, type TimerMode } from "./store";
import { dateKey } from "./model";
export function PomodoroTimer({ expanded = false }: { expanded?: boolean }) {
  const app = useTaskFlow();
  return (
    <>
      <div className="timer-mode">
        {(["Focus", "Short break", "Long break"] as TimerMode[]).map((mode) => (
          <Button
            key={mode}
            variant="ghost"
            size="sm"
            data-active={app.timerMode === mode}
            onClick={() => app.setMode(mode)}
          >
            {mode}
          </Button>
        ))}
      </div>
      <div className="timer-digits">
        {String(Math.floor(app.seconds / 60)).padStart(2, "0")}
        <span className="text-muted-foreground">:</span>
        {String(app.seconds % 60).padStart(2, "0")}
      </div>
      <div className="flex items-center justify-center gap-2">
        <Button
          onClick={() => {
            if (app.seconds === 0) app.resetTimer();
            app.setRunning(!app.running);
          }}
          className={expanded ? "min-w-40" : "min-w-32"}
        >
          {app.running ? <Pause /> : <Play />}
          {app.running ? "Pause" : "Start focus"}
        </Button>
        <Button
          variant="outline"
          size="icon"
          title="Reset timer"
          aria-label="Reset timer"
          onClick={app.resetTimer}
        >
          <RotateCcw />
        </Button>
        {!expanded && (
          <Button
            variant="outline"
            size="icon"
            title="Enter focus mode"
            aria-label="Enter focus mode"
            onClick={() =>
              app.setFocusTask(app.tasks.find((t) => t.status === "Active")?.id || "none")
            }
          >
            <Expand />
          </Button>
        )}
      </div>
      <p className="text-center text-muted-foreground text-[10px] mt-5 flex justify-center gap-2 items-center">
        <Coffee size={12} />
        {app.preferences.sessions} focus sessions completed
      </p>
    </>
  );
}
export function DailyGoal() {
  const app = useTaskFlow();
  const [editing, setEditing] = useState(false);
  const [goal, setGoal] = useState(String(app.preferences.dailyGoal));
  const done = app.tasks.filter(
    (t) => t.status === "Completed" && t.completedAt.slice(0, 10) === dateKey(),
  ).length;
  const percent = Math.min(100, Math.round((done / app.preferences.dailyGoal) * 100));
  return (
    <>
      <div className="panel-header">
        <h2>Daily goal</h2>
        <Target size={17} className="text-muted-foreground" />
      </div>
      <div className="goal-ring">
        <svg viewBox="0 0 160 160" aria-label={`${percent}% of daily goal complete`}>
          <circle className="track" cx="80" cy="80" r="67" />
          <circle
            className="progress"
            cx="80"
            cy="80"
            r="67"
            strokeDasharray="421"
            strokeDashoffset={421 * (1 - percent / 100)}
          />
        </svg>
        <div className="goal-ring-center">
          <strong>
            {done}
            <span className="text-xl"> / {app.preferences.dailyGoal}</span>
          </strong>
          <span>tasks completed</span>
        </div>
      </div>
      <div className="text-center px-5 pb-5">
        <p className="text-xs font-medium">
          {percent >= 100
            ? "You did it. Great work today! 🎉"
            : "You’re making great progress!"}{" "}
        </p>
        <p className="text-[11px] text-muted-foreground mt-2 mb-4">
          {percent >= 100
            ? "Every small win adds up."
            : `${Math.max(0, app.preferences.dailyGoal - done)} more tasks to reach your daily goal.`}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setGoal(String(app.preferences.dailyGoal));
            setEditing(true);
          }}
        >
          <Target size={12} />
          Edit daily goal
        </Button>
      </div>
      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="modal-content">
          <DialogTitle>Set your daily goal</DialogTitle>
          <DialogDescription>A realistic target keeps your momentum going.</DialogDescription>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              app.updatePreferences({ dailyGoal: Number(goal) });
              setEditing(false);
            }}
            className="field"
          >
            <label htmlFor="daily-goal">Tasks per day</label>
            <input
              id="daily-goal"
              type="number"
              min="1"
              max="100"
              required
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
            />
            <Button type="submit" className="mt-3">
              Save goal
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
export function FocusMode() {
  const app = useTaskFlow();
  if (!app.focusTask) return null;
  const task = app.tasks.find((t) => t.id === app.focusTask);
  return (
    <div className="focus-screen">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-primary font-semibold">
          <Headphones size={20} />
          Focus mode
        </div>
        <Button variant="outline" onClick={() => app.setFocusTask(null)}>
          <X />
          Exit focus
        </Button>
      </div>
      <div className="focus-inner">
        <div className="eyebrow">One thing at a time</div>
        <h1>{task?.title || "A little time for deep work"}</h1>
        <p className="text-muted-foreground text-sm leading-relaxed">
          {task?.description || "Clear your mind. Find your flow."}
        </p>
        <div className="mt-10">
          <PomodoroTimer expanded />
        </div>
        {task && (
          <div className="mt-10">
            <Button
              variant="outline"
              onClick={() => {
                app.toggleTask(task);
                app.setFocusTask(null);
              }}
            >
              <Check />
              {task.status === "Completed" ? "Reopen task" : "Complete task"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
