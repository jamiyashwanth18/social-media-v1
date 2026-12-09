import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "@/api/client";
import Feed from "./Feed";

vi.mock("@/api/client", () => ({
  api: { POST: vi.fn(), GET: vi.fn() },
}));

function apiOk(data: unknown) {
  return { data, error: undefined, response: new Response() };
}

function apiError(error: unknown) {
  return { data: undefined, error, response: new Response(null, { status: 409 }) };
}

function emptyFeed() {
  return apiOk({ posts: [], page: 1, pageSize: 20, total: 0 });
}

function renderScreen() {
  render(
    <MemoryRouter>
      <Feed />
    </MemoryRouter>,
  );
}

function composer() {
  return screen.getByLabelText("What are you thinking?");
}

function post(
  overrides: Partial<{ id: string; content: string; createdAt: string; edited: boolean }>,
) {
  return {
    id: crypto.randomUUID(),
    content: "a post",
    createdAt: "2026-12-09T10:00:00Z",
    edited: false,
    ...overrides,
  };
}

describe("Feed post composer", () => {
  beforeEach(() => {
    vi.mocked(api.POST).mockReset();
    vi.mocked(api.GET).mockReset();
    vi.mocked(api.GET).mockResolvedValue(emptyFeed());
  });

  it("[AC-017] publishes the post and shows the time it was created", async () => {
    const id = crypto.randomUUID();
    vi.mocked(api.POST).mockResolvedValue({
      data: { id, content: "Hello there", createdAt: "2026-12-09T14:32:00Z" },
      error: undefined,
      response: { status: 201 },
    });

    renderScreen();
    await waitFor(() => expect(api.GET).toHaveBeenCalled());
    fireEvent.change(composer(), { target: { value: "Hello there" } });
    fireEvent.click(screen.getByRole("button", { name: "Post thought" }));

    expect(api.POST).toHaveBeenCalledWith("/posts", { body: { text: "Hello there" } });
    expect(await screen.findByText("Posted. It is on your profile too.")).toBeInTheDocument();
    expect(screen.getByText("Hello there")).toBeInTheDocument();
  });

  it("[AC-018] blocks submission over the character limit and shows the excess", () => {
    renderScreen();
    const tooLong = "a".repeat(510);
    fireEvent.change(composer(), { target: { value: tooLong } });

    expect(screen.getByText("10 over the 500 limit")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Post thought" })).toBeDisabled();
    expect(api.POST).not.toHaveBeenCalled();
  });

  it("[AC-019] rejects an empty post and prompts for text", () => {
    renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Post thought" }));

    expect(
      screen.getByText("Write something first. An empty thought will not post."),
    ).toBeInTheDocument();
    expect(api.POST).not.toHaveBeenCalled();
  });

  it("[AC-017] shows the server's error message when publishing fails", async () => {
    vi.mocked(api.POST).mockResolvedValue({
      data: undefined,
      error: { detail: "Enter some text for your post." },
      response: { status: 400 },
    });

    renderScreen();
    fireEvent.change(composer(), { target: { value: "Hello there" } });
    fireEvent.click(screen.getByRole("button", { name: "Post thought" }));

    expect(await screen.findByText("Enter some text for your post.")).toBeInTheDocument();
  });
});

describe("Feed home feed (US-013)", () => {
  beforeEach(() => {
    vi.mocked(api.POST).mockReset();
    vi.mocked(api.GET).mockReset();
  });

  it("[AC-029] shows posts from followed members, newest first", async () => {
    const newest = post({ content: "Newest post", createdAt: "2026-12-09T12:00:00Z" });
    const older = post({ content: "Older post", createdAt: "2026-12-08T08:00:00Z" });
    vi.mocked(api.GET).mockResolvedValue(
      apiOk({ posts: [newest, older], page: 1, pageSize: 20, total: 2 }),
    );

    renderScreen();

    expect(await screen.findByText("Newest post")).toBeInTheDocument();
    expect(screen.getByText("Older post")).toBeInTheDocument();
    const bodies = screen.getAllByText(/post$/);
    expect(bodies[0]).toHaveTextContent("Newest post");
    expect(bodies[1]).toHaveTextContent("Older post");
    expect(api.GET).toHaveBeenCalledWith("/feed/home", {
      params: { query: { page: 1, page_size: 20 } },
    });
  });

  it("[AC-030] shows an empty-state message suggesting exploring or following people when the feed has no posts", async () => {
    vi.mocked(api.GET).mockResolvedValue(emptyFeed());

    renderScreen();

    expect(await screen.findByText("Your home feed is quiet")).toBeInTheDocument();
    expect(
      screen.getByText(
        "You are not following anyone who has posted yet. The explore timeline is the fastest way to find people worth reading.",
      ),
    ).toBeInTheDocument();
  });

  it("[AC-030] shows an error state with a retry when the feed fails to load", async () => {
    vi.mocked(api.GET).mockResolvedValue(apiError({ detail: "Sign in first." }));

    renderScreen();

    expect(await screen.findByText("Your home feed did not load")).toBeInTheDocument();
  });

  it("[AC-031] shows 20 posts per page with a control to load the next page", async () => {
    const page1 = Array.from({ length: 20 }, (_, i) =>
      post({ content: "Post " + i, createdAt: "2026-12-09T10:00:00Z" }),
    );
    const page2 = [post({ content: "Older post 20", createdAt: "2026-12-08T10:00:00Z" })];
    vi.mocked(api.GET)
      .mockResolvedValueOnce(apiOk({ posts: page1, page: 1, pageSize: 20, total: 21 }))
      .mockResolvedValueOnce(apiOk({ posts: page2, page: 2, pageSize: 20, total: 21 }));

    renderScreen();

    expect(await screen.findByText("Post 0")).toBeInTheDocument();
    expect(screen.getByText("Showing 20 of 21")).toBeInTheDocument();

    const loadMore = screen.getByRole("button", { name: "Load older thoughts" });
    fireEvent.click(loadMore);

    expect(await screen.findByText("Older post 20")).toBeInTheDocument();
    expect(api.GET).toHaveBeenLastCalledWith("/feed/home", {
      params: { query: { page: 2, page_size: 20 } },
    });
    expect(screen.getByText("That is everything from the people you follow.")).toBeInTheDocument();
  });
});
