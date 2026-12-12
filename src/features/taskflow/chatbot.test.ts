import { afterEach, describe, expect, it, vi } from "vitest";
import { dateKey, type Task } from "./model";
import {
  askGeminiAssistant,
  buildAssistantSystemPrompt,
  buildFallbackReply,
  type ChatMessage,
} from "./chatbot";

const sampleTask: Task = {
  id: "task-1",
  title: "Prepare quarterly report",
  description: "Finish charts",
  category: "Work",
  priority: "High",
  startDate: "",
  dueDate: dateKey(),
  dueTime: "15:00",
  status: "Active",
  subtasks: [],
  recurrence: "None",
  createdAt: new Date().toISOString(),
  completedAt: "",
};

const signedInSnapshot = {
  signedIn: true,
  userName: "Alex Morgan",
  tasks: [sampleTask],
  categories: ["Work", "Personal"],
  dailyGoal: 5,
  notificationsEnabled: true,
  notificationPermission: "granted",
};

describe("TaskFlow AI Chatbot", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("includes exact TaskFlow domain boundaries, UI labels, and live user tasks in system prompt", () => {
    const prompt = buildAssistantSystemPrompt(signedInSnapshot);

    expect(prompt).toContain("Alex Morgan");
    expect(prompt).toContain("Prepare quarterly report");
    expect(prompt).toContain("My Tasks (/tasks)");
    expect(prompt).toContain("Strict Domain Boundary");
  });

  it("passes multi-turn conversation memory to Gemini and returns dynamic reply", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [{ text: "Open My Tasks and filter by Active or Overdue." }],
            },
          },
        ],
      }),
    } as Response);

    const history: ChatMessage[] = [
      { id: "welcome", role: "assistant", text: "Hi!", at: "2026-12-03T10:00:00Z" },
      { id: "u1", role: "user", text: "How do I organize my work?", at: "2026-12-03T10:01:00Z" },
      { id: "a1", role: "assistant", text: "Use Add Task and categories.", at: "2026-12-03T10:01:02Z" },
    ];

    const reply = await askGeminiAssistant(
      history,
      "And how do I track unfinished ones?",
      signedInSnapshot,
      "fake-test-key",
    );

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const body = JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body));
    // Initial synthetic welcome should be omitted while genuine history + new turn are preserved
    expect(body.contents).toHaveLength(3);
    expect(body.contents[0].parts[0].text).toBe("How do I organize my work?");
    expect(body.contents[2].parts[0].text).toBe("And how do I track unfinished ones?");
    expect(reply.usedFallback).toBe(false);
    expect(reply.text).toContain("My Tasks");
  });

  it("handles semantic intent, follow-up memory, and strict off-topic domain boundary in fallback", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Network error"));

    // Paraphrased TaskFlow questions
    const workReply = await askGeminiAssistant(
      [],
      "How can I manage my daily activities?",
      signedInSnapshot,
      "fake-test-key",
    );
    expect(workReply.usedFallback).toBe(true);
    expect(workReply.text).toContain("Add Task");

    const unfinishedReply = buildFallbackReply("How do I track unfinished tasks?", signedInSnapshot);
    expect(unfinishedReply).toContain("Active");
    expect(unfinishedReply).toContain("Overdue");

    // Conversation memory on follow-up
    const history: ChatMessage[] = [
      { id: "u1", role: "user", text: "How do due-time alerts work?", at: "2026-12-03T10:00:00Z" },
      { id: "a1", role: "assistant", text: "Enable them in Settings.", at: "2026-12-03T10:00:01Z" },
    ];
    const followUp = buildFallbackReply("How do I turn that on?", signedInSnapshot, history);
    expect(followUp).toContain("Following up on that");
    expect(followUp).toContain("Enable alerts");

    // Strict domain boundary blocks unrelated questions
    const offTopic = buildFallbackReply("What is the best pasta recipe?", signedInSnapshot);
    expect(offTopic).toContain("only help with TaskFlow");
  });
});
