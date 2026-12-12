import type { Task } from "./model";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALPHABET_NAME_REGEX = /^[A-Za-z]+(?: [A-Za-z]+)*$/;
const ALPHABET_CHARS_ONLY_REGEX = /^[A-Za-z\s]+$/;

export function sanitizeAlphabetInput(value: string): {
  sanitized: string;
  hadBlockedChars: boolean;
} {
  const withoutBlocked = value.replace(/[^A-Za-z ]/g, "");
  const normalizedSpaces = withoutBlocked.replace(/\s{2,}/g, " ").replace(/^\s+/, "");
  return {
    sanitized: normalizedSpaces,
    hadBlockedChars: /[^A-Za-z ]/.test(value),
  };
}

export function validateAlphabetName(value: string, label = "Name"): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return `Enter your ${label.toLowerCase()}.`;
  if (!ALPHABET_CHARS_ONLY_REGEX.test(trimmed) || !ALPHABET_NAME_REGEX.test(trimmed)) {
    return `${label} can only contain alphabets (A-Z, a-z).`;
  }
  if (trimmed.replace(/\s+/g, "").length < 2) {
    return `${label} must be at least 2 characters.`;
  }
  if (trimmed.length > 60) {
    return `${label} must be 60 characters or fewer.`;
  }
  return undefined;
}

export function validateEmail(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Enter your email address.";
  if (!EMAIL_REGEX.test(trimmed)) return "Enter a valid email address (e.g. you@example.com).";
  return undefined;
}

export function validatePassword(value: string, minLength = 8): string | undefined {
  if (!value) return "Enter your password.";
  if (value.length < minLength) {
    return `Your password must contain at least ${minLength} characters.`;
  }
  return undefined;
}

export function validateConfirmPassword(password: string, confirmation: string): string | undefined {
  if (!confirmation) return "Please confirm your password.";
  if (password !== confirmation) return "The passwords do not match.";
  return undefined;
}

export function validateContactTopic(value: string): string | undefined {
  if (!value.trim()) return "Please choose a subject.";
  return undefined;
}

export function validateContactMessage(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Please enter your message.";
  if (trimmed.length < 10) return "Message must contain at least 10 characters.";
  if (trimmed.length > 2000) return "Message must be 2000 characters or fewer.";
  return undefined;
}

export function validateRole(value: string): string | undefined {
  const trimmed = value.trim();
  if (trimmed.length > 100) return "Role must be 100 characters or fewer.";
  return undefined;
}

export function validateDailyGoal(value: number): string | undefined {
  if (!Number.isInteger(value) || value < 1 || value > 100) {
    return "Daily goal must be a whole number between 1 and 100.";
  }
  return undefined;
}

export function validateCategoryName(
  value: string,
  existing: string[],
  ignoreName?: string,
): string | undefined {
  const clean = value.trim();
  if (!clean) return "Enter a category name.";
  if (clean.length > 40) return "Category name must be 40 characters or fewer.";
  if (existing.some((c) => c !== ignoreName && c.toLowerCase() === clean.toLowerCase())) {
    return "Choose a unique category name.";
  }
  return undefined;
}

export type TaskFieldErrors = {
  title?: string;
  description?: string;
  dueDate?: string;
  dueTime?: string;
};

export function validateTaskFields(task: Task): TaskFieldErrors {
  const errors: TaskFieldErrors = {};
  const title = task.title.trim();
  if (!title) {
    errors.title = "A task title is required.";
  } else if (title.length < 2) {
    errors.title = "Task title must be at least 2 characters.";
  } else if (title.length > 200) {
    errors.title = "Task title must be 200 characters or fewer.";
  }

  if (task.description.trim().length > 1000) {
    errors.description = "Description must be 1000 characters or fewer.";
  }

  if (task.startDate && task.dueDate && task.startDate > task.dueDate) {
    errors.dueDate = "Due date must be on or after the start date.";
  }

  if (task.dueTime && !task.dueDate) {
    errors.dueTime = "Select a due date for this reminder time.";
  }

  return errors;
}
