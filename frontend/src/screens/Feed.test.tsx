import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "@/api/client";
import Feed from "./Feed";

vi.mock("@/api/client", () => ({
  api: { POST: vi.fn() },
}));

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

describe("Feed post composer", () => {
  beforeEach(() => {
    vi.mocked(api.POST).mockReset();
  });

  it("[AC-017] publishes the post and shows the time it was created", async () => {
    const id = crypto.randomUUID();
    vi.mocked(api.POST).mockResolvedValue({
      data: { id, content: "Hello there", createdAt: "2026-12-09T14:32:00Z" },
      error: undefined,
      response: { status: 201 },
    });

    renderScreen();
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
