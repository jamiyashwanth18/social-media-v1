import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "@/api/client";
import Notifications from "./Notifications";

vi.mock("@/api/client", () => ({
  api: { GET: vi.fn(), POST: vi.fn() },
}));

function apiOk(data: unknown) {
  return { data, error: undefined, response: new Response() };
}

function apiError(error: unknown) {
  return { data: undefined, error, response: new Response(null, { status: 409 }) };
}

function notification(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: crypto.randomUUID(),
    type: "follow",
    actorUsername: "marta_okonkwo",
    postId: null,
    read: false,
    createdAt: "2026-12-09T08:00:00Z",
    ...overrides,
  };
}

function renderScreen() {
  render(
    <MemoryRouter>
      <Notifications />
    </MemoryRouter>,
  );
}

describe("Notifications screen (US-018)", () => {
  beforeEach(() => {
    vi.mocked(api.GET).mockReset();
    vi.mocked(api.POST).mockReset();
  });

  it("[AC-042] shows a notification that a member started following me", async () => {
    vi.mocked(api.GET).mockResolvedValue(
      apiOk({
        notifications: [notification({ type: "follow", actorUsername: "marta_okonkwo" })],
        unreadCount: 1,
      }),
    );
    vi.mocked(api.POST).mockResolvedValue(apiOk({ markedRead: true, unreadCount: 0 }));

    renderScreen();

    expect(await screen.findByText("@marta_okonkwo started following you")).toBeInTheDocument();
  });

  it("[AC-043] shows a notification identifying the member, the action and the relevant post for a like", async () => {
    const postId = crypto.randomUUID();
    vi.mocked(api.GET).mockResolvedValue(
      apiOk({
        notifications: [notification({ type: "like", actorUsername: "halvorsen", postId })],
        unreadCount: 1,
      }),
    );
    vi.mocked(api.POST).mockResolvedValue(apiOk({ markedRead: true, unreadCount: 0 }));

    renderScreen();

    expect(await screen.findByText("@halvorsen liked your post")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View the post" })).toBeInTheDocument();
  });

  it("[AC-043] shows a notification identifying the member, the action and the relevant post for a reply", async () => {
    const postId = crypto.randomUUID();
    vi.mocked(api.GET).mockResolvedValue(
      apiOk({
        notifications: [notification({ type: "reply", actorUsername: "juno.reyes", postId })],
        unreadCount: 1,
      }),
    );
    vi.mocked(api.POST).mockResolvedValue(apiOk({ markedRead: true, unreadCount: 0 }));

    renderScreen();

    expect(await screen.findByText("@juno.reyes replied to your post")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View the post" })).toBeInTheDocument();
  });

  it("[AC-044] marks unread notifications as read when they are viewed and updates the unread count", async () => {
    let resolveMarkRead: (value: ReturnType<typeof apiOk>) => void = () => {};
    vi.mocked(api.GET).mockResolvedValue(
      apiOk({
        notifications: [
          notification({ id: "n1", read: false }),
          notification({ id: "n2", read: false }),
        ],
        unreadCount: 2,
      }),
    );
    vi.mocked(api.POST).mockReturnValue(
      new Promise((resolve) => {
        resolveMarkRead = resolve;
      }),
    );

    renderScreen();

    expect(await screen.findByText("2 unread")).toBeInTheDocument();
    expect(screen.getAllByText("New")).toHaveLength(2);
    expect(api.POST).toHaveBeenCalledWith("/notifications/read");

    resolveMarkRead(apiOk({ markedRead: true, unreadCount: 0 }));

    expect(await screen.findByText("0 unread")).toBeInTheDocument();
    expect(screen.queryByText("New")).not.toBeInTheDocument();
  });

  it("[AC-044] does not mark as read when there is nothing unread", async () => {
    vi.mocked(api.GET).mockResolvedValue(
      apiOk({
        notifications: [notification({ read: true })],
        unreadCount: 0,
      }),
    );

    renderScreen();

    expect(await screen.findByText("0 unread")).toBeInTheDocument();
    expect(api.POST).not.toHaveBeenCalled();
  });

  it("shows an empty state when there is no activity yet", async () => {
    vi.mocked(api.GET).mockResolvedValue(apiOk({ notifications: [], unreadCount: 0 }));

    renderScreen();

    expect(await screen.findByText("No activity yet")).toBeInTheDocument();
  });

  it("shows an error state with a retry when notifications fail to load", async () => {
    vi.mocked(api.GET).mockResolvedValue(apiError({ detail: "Sign in first." }));

    renderScreen();

    expect(await screen.findByText("Your notifications did not load")).toBeInTheDocument();
    expect(api.POST).not.toHaveBeenCalled();
  });
});
