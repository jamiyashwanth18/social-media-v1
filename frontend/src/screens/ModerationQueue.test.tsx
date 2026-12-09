import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "@/api/client";
import ModerationQueue from "./ModerationQueue";

vi.mock("@/api/client", () => ({
  api: { GET: vi.fn() },
}));

function apiOk(data: unknown) {
  return { data, error: undefined, response: new Response() };
}

function apiError(error: unknown, status = 403) {
  return { data: undefined, error, response: new Response(null, { status }) };
}

function report(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: crypto.randomUUID(),
    postId: crypto.randomUUID(),
    postContent: "Reported post content",
    reporterUsername: "a.reporter",
    reason: "Spam",
    createdAt: "2026-12-09T10:00:00Z",
    ...overrides,
  };
}

describe("ModerationQueue (US-020)", () => {
  beforeEach(() => {
    vi.mocked(api.GET).mockReset();
  });

  it("[AC-047] shows the reported content, reporter and reason", async () => {
    vi.mocked(api.GET).mockResolvedValue(
      apiOk({ reports: [report({ postContent: "Take this down", reporterUsername: "mara" })] }),
    );

    render(<ModerationQueue />);

    expect(await screen.findByText("Take this down")).toBeInTheDocument();
    expect(screen.getByText("Reported by mara")).toBeInTheDocument();
    expect(screen.getByText("Spam")).toBeInTheDocument();
    expect(api.GET).toHaveBeenCalledWith("/moderation/reports");
  });

  it("[AC-047] shows 'No reason given' when the report has no reason", async () => {
    vi.mocked(api.GET).mockResolvedValue(apiOk({ reports: [report({ reason: null })] }));

    render(<ModerationQueue />);

    expect(await screen.findByText("No reason given")).toBeInTheDocument();
  });

  it("[AC-047] shows the empty state when the queue has no reports", async () => {
    vi.mocked(api.GET).mockResolvedValue(apiOk({ reports: [] }));

    render(<ModerationQueue />);

    expect(await screen.findByText("The queue is clear")).toBeInTheDocument();
  });

  it("[AC-048] a regular member is refused access to the moderation queue", async () => {
    vi.mocked(api.GET).mockResolvedValue(
      apiError({ detail: "Only admins and moderators may access the moderation queue." }),
    );

    render(<ModerationQueue />);

    expect(await screen.findByText("Moderators only")).toBeInTheDocument();
    expect(
      screen.getByText("Only admins and moderators may access the moderation queue."),
    ).toBeInTheDocument();
  });

  it("shows an error state with a retry when the queue fails to load for another reason", async () => {
    vi.mocked(api.GET).mockResolvedValue(apiError({ detail: "Sign in first." }, 401));

    render(<ModerationQueue />);

    expect(await screen.findByText("The moderation queue did not load")).toBeInTheDocument();
    expect(screen.getByText("Sign in first.")).toBeInTheDocument();
  });
});
