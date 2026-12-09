import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "@/api/client";
import PostDetail from "./PostDetail";

vi.mock("@/api/client", () => ({
  api: { PATCH: vi.fn() },
}));

function renderScreen() {
  render(
    <MemoryRouter>
      <PostDetail />
    </MemoryRouter>,
  );
}

function openAsAuthor() {
  fireEvent.click(screen.getByRole("button", { name: "Author" }));
}

describe("PostDetail edit controls", () => {
  beforeEach(() => {
    vi.mocked(api.PATCH).mockReset();
  });

  it("[AC-020] saves the edited text and shows the updated text and edited indicator", async () => {
    vi.mocked(api.PATCH).mockImplementation((async () => ({
      data: {
        id: "p_4821",
        content: "Updated thought.",
        createdAt: "2026-12-06T09:14:00Z",
        edited: true,
      },
      error: undefined,
      response: new Response(),
    })) as never);

    renderScreen();
    openAsAuthor();

    fireEvent.click(screen.getByRole("button", { name: "Post actions" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit this post" }));

    fireEvent.change(screen.getByLabelText("Edit your post"), {
      target: { value: "Updated thought." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(await screen.findByText("Updated thought.")).toBeInTheDocument();
    expect(api.PATCH).toHaveBeenCalledWith("/posts/{post_id}", {
      params: { path: { post_id: "p_4821" } },
      body: { text: "Updated thought." },
    });
    expect(screen.getByText("Edited")).toBeInTheDocument();
  });

  it("[AC-020] shows the server's error message when saving fails", async () => {
    vi.mocked(api.PATCH).mockImplementation((async () => ({
      data: undefined,
      error: { detail: "Post text exceeds the 500 character limit." },
      response: new Response(null, { status: 400 }),
    })) as never);

    renderScreen();
    openAsAuthor();

    fireEvent.click(screen.getByRole("button", { name: "Post actions" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit this post" }));

    fireEvent.change(screen.getByLabelText("Edit your post"), {
      target: { value: "Still too long but passes the client check." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(
      await screen.findByText("Post text exceeds the 500 character limit."),
    ).toBeInTheDocument();
  });

  it("[AC-021] does not show edit controls to a member who is not the post's owner", () => {
    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: "Post actions" }));

    expect(screen.queryByRole("button", { name: "Edit this post" })).not.toBeInTheDocument();
    expect(api.PATCH).not.toHaveBeenCalled();
  });
});
