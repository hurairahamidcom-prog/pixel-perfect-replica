import { useState } from "react";
import { Check, Clock3, Pencil, Trash2, Plus, Target, Repeat2, ListChecks } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  dateKey,
  isOverdue,
  priorities,
  safeDate,
  type Priority,
  type Recurrence,
  type Task,
} from "./model";
import { useTaskFlow } from "./store";
import { validateTaskFields, type TaskFieldErrors } from "./validation";
export function PriorityBadge({ priority }: { priority: Priority }) {
  return <span className={`priority priority-${priority.toLowerCase()}`}>{priority}</span>;
}
export function EmptyState({
  title = "All clear!",
  text = "There are no tasks here yet.",
}: {
  title?: string;
  text?: string;
}) {
  return (
    <div className="empty-state">
      <ListChecks size={32} strokeWidth={1.4} />
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent className="modal-content">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-3 mt-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            Confirm deletion
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
export function TaskRow({ task, compact = false }: { task: Task; compact?: boolean }) {
  const app = useTaskFlow();
  const [deleting, setDeleting] = useState(false);
  const due = safeDate(task.dueDate);
  const completed = task.status === "Completed";
  return (
    <>
      <div className="task-row">
        <Button
          variant="ghost"
          className={`task-check ${completed ? "is-completed" : ""}`}
          aria-label={`${completed ? "Reopen" : "Complete"} ${task.title}`}
          onClick={() => app.toggleTask(task)}
        >
          {completed && <Check size={13} />}
        </Button>
        <div className="task-text">
          <Button
            variant="ghost"
            className={`task-title ${completed ? "line-through text-muted-foreground" : ""}`}
            onClick={() => app.openTask(task)}
          >
            {task.title}
          </Button>
          {!compact && (
            <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{task.description}</p>
          )}
          <div className="task-meta">
            <span className={`category-tag ${task.category.toLowerCase()}`}>{task.category}</span>
            <span className="opacity-50">·</span>
            <span
              className={`inline-flex items-center gap-1 ${isOverdue(task) ? "text-destructive" : ""}`}
            >
              <Clock3 size={10} />
              {completed && task.completedAt
                ? `Completed ${format(safeDate(task.completedAt) || new Date(), "MMM d")}`
                : due
                  ? `${task.dueDate === dateKey() ? "Today" : format(due, "MMM d")}${task.dueTime ? `, ${format(safeDate(`${task.dueDate}T${task.dueTime}`) || due, "h:mm a")}` : ""}`
                  : "No due date"}
            </span>
            {task.recurrence !== "None" && <Repeat2 size={11} />}
            {task.subtasks.length > 0 && (
              <span>
                {task.subtasks.filter((s) => s.done).length}/{task.subtasks.length} subtasks
              </span>
            )}
          </div>
        </div>
        <PriorityBadge priority={task.priority} />
        {!compact && (
          <div className="task-actions flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              title="Focus on task"
              aria-label={`Focus on ${task.title}`}
              onClick={() => app.setFocusTask(task.id)}
            >
              <Target />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title="Edit task"
              aria-label={`Edit ${task.title}`}
              onClick={() => app.openTask(task)}
            >
              <Pencil />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title="Delete task"
              aria-label={`Delete ${task.title}`}
              onClick={() => setDeleting(true)}
            >
              <Trash2 size={15} />
            </Button>
          </div>
        )}
      </div>
      <ConfirmDialog
        open={deleting}
        onClose={() => setDeleting(false)}
        onConfirm={() => app.deleteTask(task)}
        title="Delete this task?"
        description={`“${task.title}” will be permanently deleted. This cannot be undone.`}
      />
    </>
  );
}
export function TaskDialog() {
  const app = useTaskFlow();
  return (
    <Dialog open={app.formOpen} onOpenChange={app.setFormOpen}>
      <DialogContent className="modal-content max-w-xl">
        <DialogHeader>
          <DialogTitle>{app.editing ? "Task details" : "Create a task"}</DialogTitle>
          <DialogDescription>
            {app.editing
              ? "A clear plan is a step closer to done."
              : "Make room for your next great idea."}
          </DialogDescription>
        </DialogHeader>
        {app.formOpen && <TaskForm key={`${app.editing?.id || "new"}-${app.initialDate}`} />}
      </DialogContent>
    </Dialog>
  );
}
function TaskForm() {
  const app = useTaskFlow();
  const [task, setTask] = useState<Task>(() =>
    app.editing
      ? { ...app.editing, subtasks: app.editing.subtasks.map((s) => ({ ...s })) }
      : {
          id: crypto.randomUUID(),
          title: "",
          description: "",
          category: "Work",
          priority: app.preferences.defaultPriority,
          dueDate: app.initialDate || dateKey(),
          dueTime: "",
          startDate: "",
          status: "Active",
          recurrence: "None",
          subtasks: [],
          createdAt: new Date().toISOString(),
          completedAt: "",
        },
  );
  const [subtask, setSubtask] = useState("");
  const [subtaskError, setSubtaskError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<TaskFieldErrors>({});
  const [submitted, setSubmitted] = useState(false);

  function update<K extends keyof Task>(key: K, value: Task[K]) {
    setTask((prev) => {
      const next = { ...prev, [key]: value };
      if (submitted) {
        setFieldErrors(validateTaskFields(next));
      }
      return next;
    });
  }
  function addSubtask() {
    const clean = subtask.trim();
    if (!clean) {
      setSubtaskError("Enter a subtask title before adding.");
      return;
    }
    if (clean.length > 120) {
      setSubtaskError("Subtask title must be 120 characters or fewer.");
      return;
    }
    setSubtaskError("");
    update("subtasks", [
      ...task.subtasks,
      { id: crypto.randomUUID(), title: clean, done: false },
    ]);
    setSubtask("");
  }
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(true);
        const errors = validateTaskFields(task);
        setFieldErrors(errors);
        if (Object.keys(errors).length > 0) {
          return;
        }
        app.saveTask({
          ...task,
          title: task.title.trim(),
          completedAt:
            task.status === "Completed" ? task.completedAt || new Date().toISOString() : "",
        });
      }}
      className="form-grid mt-3"
    >
      <div className="field form-span">
        <label htmlFor="task-title">
          Task title <span className="text-primary">*</span>
        </label>
        <input
          id="task-title"
          placeholder="What needs to get done?"
          aria-invalid={Boolean(fieldErrors.title)}
          value={task.title}
          onChange={(e) => update("title", e.target.value)}
          autoFocus
          maxLength={200}
        />
        {fieldErrors.title && (
          <p className="text-xs text-destructive mt-1" role="alert">
            {fieldErrors.title}
          </p>
        )}
      </div>
      <div className="field form-span">
        <label htmlFor="task-description">Description</label>
        <textarea
          id="task-description"
          rows={3}
          placeholder="Add a little more detail…"
          aria-invalid={Boolean(fieldErrors.description)}
          value={task.description}
          onChange={(e) => update("description", e.target.value)}
        />
        {fieldErrors.description && (
          <p className="text-xs text-destructive mt-1" role="alert">
            {fieldErrors.description}
          </p>
        )}
      </div>
      <div className="field">
        <label htmlFor="task-category">Category</label>
        <select
          id="task-category"
          value={task.category}
          onChange={(e) => update("category", e.target.value)}
        >
          {app.categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="task-priority">Priority</label>
        <select
          id="task-priority"
          value={task.priority}
          onChange={(e) => update("priority", e.target.value as Priority)}
        >
          {priorities.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="task-start">Start date</label>
        <input
          id="task-start"
          type="date"
          value={task.startDate}
          onChange={(e) => update("startDate", e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="task-due">Due date</label>
        <input
          id="task-due"
          type="date"
          aria-invalid={Boolean(fieldErrors.dueDate)}
          value={task.dueDate}
          onChange={(e) => update("dueDate", e.target.value)}
        />
        {fieldErrors.dueDate && (
          <p className="text-xs text-destructive mt-1" role="alert">
            {fieldErrors.dueDate}
          </p>
        )}
      </div>
      <div className="field">
        <label htmlFor="task-time">Due time</label>
        <input
          id="task-time"
          type="time"
          aria-invalid={Boolean(fieldErrors.dueTime)}
          value={task.dueTime}
          onChange={(e) => update("dueTime", e.target.value)}
        />
        {fieldErrors.dueTime && (
          <p className="text-xs text-destructive mt-1" role="alert">
            {fieldErrors.dueTime}
          </p>
        )}
      </div>
      <div className="field">
        <label htmlFor="task-status">Status</label>
        <select
          id="task-status"
          value={task.status}
          onChange={(e) => update("status", e.target.value as Task["status"])}
        >
          <option>Active</option>
          <option>Completed</option>
        </select>
      </div>
      <div className="field form-span">
        <label htmlFor="task-repeat">Repeat</label>
        <select
          id="task-repeat"
          value={task.recurrence}
          onChange={(e) => update("recurrence", e.target.value as Recurrence)}
        >
          {["None", "Daily", "Weekly", "Monthly"].map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </div>
      <div className="field form-span">
        <label htmlFor="subtask">Subtasks</label>
        {task.subtasks.map((s) => (
          <div key={s.id} className="flex items-center gap-2">
            <input
              aria-label={`Complete subtask ${s.title}`}
              type="checkbox"
              checked={s.done}
              onChange={() =>
                update(
                  "subtasks",
                  task.subtasks.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)),
                )
              }
            />
            <span className={`flex-1 ${s.done ? "line-through text-muted-foreground" : ""}`}>
              {s.title}
            </span>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={`Remove subtask ${s.title}`}
              onClick={() =>
                update(
                  "subtasks",
                  task.subtasks.filter((x) => x.id !== s.id),
                )
              }
            >
              <Trash2 />
            </Button>
          </div>
        ))}
        <div className="flex gap-2">
          <input
            id="subtask"
            placeholder="Add a subtask"
            aria-invalid={Boolean(subtaskError)}
            value={subtask}
            onChange={(e) => {
              setSubtask(e.target.value);
              if (subtaskError) setSubtaskError("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addSubtask();
              }
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Add subtask"
            onClick={addSubtask}
          >
            <Plus />
          </Button>
        </div>
        {subtaskError && (
          <p className="text-xs text-destructive mt-1" role="alert">
            {subtaskError}
          </p>
        )}
      </div>
      <div className="form-span flex justify-end gap-2 border-t pt-4 mt-2">
        <Button type="button" variant="outline" onClick={() => app.setFormOpen(false)}>
          Cancel
        </Button>
        <Button type="submit">
          <Check />
          {app.editing ? "Save changes" : "Create task"}
        </Button>
      </div>
    </form>
  );
}
