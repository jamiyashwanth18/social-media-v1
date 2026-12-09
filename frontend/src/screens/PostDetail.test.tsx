import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "@/api/client";
import PostDetail from "./PostDetail";

vi.mock("@/api/client", () => ({
  api: { PATCH: vi.fn(), DELETE: vi.fn(), POST: vi.fn() },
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
    vi.mocked(api.DELETE).mockReset();
    vi.mocked(api.POST).mockReset();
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

  it("[AC-022] deletes the post on confirmation and removes it from the UI", async () => {
    vi.mocked(api.DELETE).mockImplementation((async () => ({
      data: { deleted: true },
      error: undefined,
      response: new Response(),
    })) as never);

    renderScreen();
    openAsAuthor();

    fireEvent.click(screen.getByRole("button", { name: "Post actions" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete this post" }));

    expect(
      screen.getByRole("alertdialog", { name: "Confirm deleting this post" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete post" }));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(api.DELETE).toHaveBeenCalledWith("/posts/{post_id}", {
      params: { path: { post_id: "p_4821" } },
    });
    expect(await screen.findByText("You deleted this post")).toBeInTheDocument();
  });

  it("[AC-022] shows the server's error message when deletion fails", async () => {
    vi.mocked(api.DELETE).mockImplementation((async () => ({
      data: undefined,
      error: { detail: "Something went wrong. Try again." },
      response: new Response(null, { status: 500 }),
    })) as never);

    renderScreen();
    openAsAuthor();

    fireEvent.click(screen.getByRole("button", { name: "Post actions" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete this post" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete post" }));

    expect(await screen.findByText("Something went wrong. Try again.")).toBeInTheDocument();
  });

  it("[AC-023] does not show the delete control to a member who is not the post's owner", () => {
    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: "Post actions" }));

    expect(screen.queryByRole("button", { name: "Delete this post" })).not.toBeInTheDocument();
    expect(api.DELETE).not.toHaveBeenCalled();
  });
});

describe("PostDetail reply composer", () => {
  beforeEach(() => {
    vi.mocked(api.POST).mockReset();
  });

  it("[AC-038] submits a plain-text reply and shows it under the post with username and created time", async () => {
    vi.mocked(api.POST).mockImplementation((async () => ({
      data: {
        id: "r_new",
        postId: "p_4821",
        username: "maren",
        content: "Great point about editing.",
        createdAt: "2026-12-08T12:00:00Z",
      },
      error: undefined,
      response: new Response(),
    })) as never);

    renderScreen();

    fireEvent.change(screen.getByLabelText("Reply as @maren"), {
      target: { value: "Great point about editing." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Post reply" }));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(api.POST).toHaveBeenCalledWith("/posts/{post_id}/replies", {
      params: { path: { post_id: "p_4821" } },
      body: { text: "Great point about editing." },
    });
    const replyText = await screen.findByText("Great point about editing.");
    expect(replyText).toBeInTheDocument();
    const replyItem = replyText.closest("li");
    expect(replyItem).not.toBeNull();
    expect(replyItem && replyItem.textContent).toContain("@maren,");
  });

  it("[AC-039] rejects an empty reply and tells the member what to correct", async () => {
    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: "Post reply" }));

    expect(
      await screen.findByText("Write something before you post the reply."),
    ).toBeInTheDocument();
    expect(api.POST).not.toHaveBeenCalled();
  });

  it("[AC-039] rejects a reply over the character limit and tells the member what to correct", async () => {
    renderScreen();

    fireEvent.change(screen.getByLabelText("Reply as @maren"), {
      target: { value: "a".repeat(301) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Post reply" }));

    expect(
      await screen.findByText("Your reply is 1 characters over the 300 limit."),
    ).toBeInTheDocument();
    expect(api.POST).not.toHaveBeenCalled();
  });

  it("[AC-039] shows the server's error message when the reply submission is rejected", async () => {
    vi.mocked(api.POST).mockImplementation((async () => ({
      data: undefined,
      error: { detail: "Reply text exceeds the 300 character limit." },
      response: new Response(null, { status: 400 }),
    })) as never);

    renderScreen();

    fireEvent.change(screen.getByLabelText("Reply as @maren"), {
      target: { value: "A short, valid reply." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Post reply" }));

    expect(
      await screen.findByText("Reply text exceeds the 300 character limit."),
    ).toBeInTheDocument();
  });
});

describe("PostDetail like controls", () => {
  beforeEach(() => {
    vi.mocked(api.PATCH).mockReset();
    vi.mocked(api.DELETE).mockReset();
    vi.mocked(api.POST).mockReset();
  });

  it("[AC-035] liking the post raises the like count and shows it as liked", async () => {
    vi.mocked(api.POST).mockImplementation((async () => ({
      data: {
        id: "p_4821",
        content: "irrelevant",
        createdAt: "2026-12-06T09:14:00Z",
        likeCount: 35,
        likedByMe: true,
      },
      error: undefined,
      response: new Response(),
    })) as never);

    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: "Like" }));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(api.POST).toHaveBeenCalledWith("/posts/{post_id}/like", {
      params: { path: { post_id: "p_4821" } },
    });
    expect(await screen.findByRole("button", { name: "Liked" })).toBeInTheDocument();
    expect(screen.getByText("35")).toBeInTheDocument();
  });

  it("[AC-036] removing a like lowers the count and no longer shows it as liked", async () => {
    vi.mocked(api.POST).mockImplementation((async () => ({
      data: {
        id: "p_4821",
        content: "irrelevant",
        createdAt: "2026-12-06T09:14:00Z",
        likeCount: 35,
        likedByMe: true,
      },
      error: undefined,
      response: new Response(),
    })) as never);

    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: "Like" }));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(await screen.findByRole("button", { name: "Liked" })).toBeInTheDocument();

    vi.mocked(api.DELETE).mockImplementation((async () => ({
      data: {
        id: "p_4821",
        content: "irrelevant",
        createdAt: "2026-12-06T09:14:00Z",
        likeCount: 34,
        likedByMe: false,
      },
      error: undefined,
      response: new Response(),
    })) as never);

    fireEvent.click(screen.getByRole("button", { name: "Liked" }));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(api.DELETE).toHaveBeenCalledWith("/posts/{post_id}/like", {
      params: { path: { post_id: "p_4821" } },
    });
    expect(await screen.findByRole("button", { name: "Like" })).toBeInTheDocument();
    expect(screen.getByText("34")).toBeInTheDocument();
  });

  it("[AC-037] liking the same post twice only calls the API once while the first call is in flight", async () => {
    let resolveCall: (value: unknown) => void = () => {};
    vi.mocked(api.POST).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveCall = resolve;
        }) as never,
    );

    renderScreen();

    const likeButton = screen.getByRole("button", { name: "Like" });
    fireEvent.click(likeButton);
    fireEvent.click(likeButton);

    expect(api.POST).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveCall({
        data: {
          id: "p_4821",
          content: "irrelevant",
          createdAt: "2026-12-06T09:14:00Z",
          likeCount: 35,
          likedByMe: true,
        },
        error: undefined,
        response: new Response(),
      });
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(await screen.findByRole("button", { name: "Liked" })).toBeInTheDocument();
  });
});

describe("PostDetail reply delete controls", () => {
  beforeEach(() => {
    vi.mocked(api.PATCH).mockReset();
    vi.mocked(api.DELETE).mockReset();
    vi.mocked(api.POST).mockReset();
  });

  it("[AC-040] deletes the member's own reply on confirmation and removes it from the list", async () => {
    vi.mocked(api.DELETE).mockImplementation((async () => ({
      data: { deleted: true },
      error: undefined,
      response: new Response(),
    })) as never);

    renderScreen();

    const ownReplyText = screen.getByText(
      "Keeping this for the next time I argue with an opening paragraph at midnight.",
    );
    const ownReplyItem = ownReplyText.closest("li");
    expect(ownReplyItem).not.toBeNull();

    const deleteReplyButton = Array.from(ownReplyItem!.querySelectorAll("button")).find((btn) =>
      btn.textContent?.includes("Delete reply"),
    );
    expect(deleteReplyButton).toBeDefined();
    fireEvent.click(deleteReplyButton!);

    expect(
      screen.getByRole("alertdialog", { name: "Confirm deleting this reply" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete reply" }));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(api.DELETE).toHaveBeenCalledWith("/replies/{reply_id}", {
      params: { path: { reply_id: "r_9021" } },
    });
    expect(
      screen.queryByText(
        "Keeping this for the next time I argue with an opening paragraph at midnight.",
      ),
    ).not.toBeInTheDocument();
  });

  it("[AC-040] shows the server's error message when deleting a reply fails", async () => {
    vi.mocked(api.DELETE).mockImplementation((async () => ({
      data: undefined,
      error: { detail: "You are not permitted to delete this reply." },
      response: new Response(null, { status: 403 }),
    })) as never);

    renderScreen();

    const ownReplyText = screen.getByText(
      "Keeping this for the next time I argue with an opening paragraph at midnight.",
    );
    const ownReplyItem = ownReplyText.closest("li");
    const deleteReplyButton = Array.from(ownReplyItem!.querySelectorAll("button")).find((btn) =>
      btn.textContent?.includes("Delete reply"),
    );
    fireEvent.click(deleteReplyButton!);
    fireEvent.click(screen.getByRole("button", { name: "Delete reply" }));

    expect(
      await screen.findByText("You are not permitted to delete this reply."),
    ).toBeInTheDocument();
  });

  it("[AC-041] does not show a delete control on another member's reply", () => {
    renderScreen();

    const otherReplyText = screen.getByText(
      "“With the mess taken out” is doing a lot of work in that sentence. My drafts are mostly mess and a deadline.",
    );
    const otherReplyItem = otherReplyText.closest("li");
    expect(otherReplyItem).not.toBeNull();

    expect(
      Array.from(otherReplyItem!.querySelectorAll("button")).some((btn) =>
        btn.textContent?.includes("Delete reply"),
      ),
    ).toBe(false);
    expect(api.DELETE).not.toHaveBeenCalled();
  });
});

describe("PostDetail report controls", () => {
  beforeEach(() => {
    vi.mocked(api.POST).mockReset();
  });

  it("[AC-045] records the report with the reason given and shows confirmation it was submitted", async () => {
    vi.mocked(api.POST).mockImplementation((async () => ({
      data: {
        id: "rep_1",
        postId: "p_4821",
        reporterUsername: "maren",
        reason: "Spam or a scam — Looks automated.",
        createdAt: "2026-12-08T12:00:00Z",
      },
      error: undefined,
      response: new Response(),
    })) as never);

    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: "Post actions" }));
    fireEvent.click(screen.getByRole("button", { name: "Report this post" }));

    fireEvent.change(screen.getByLabelText("Anything the moderator should know (optional)"), {
      target: { value: "Looks automated." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send report" }));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(api.POST).toHaveBeenCalledWith("/posts/{post_id}/report", {
      params: { path: { post_id: "p_4821" } },
      body: { reason: "Spam or a scam — Looks automated." },
    });
    expect(
      await screen.findByText(
        "Report sent. A moderator will look at it and you can keep reading in the meantime.",
      ),
    ).toBeInTheDocument();
  });

  it("[AC-046] once the post has been reported, reopening the menu offers no way to report it again", async () => {
    vi.mocked(api.POST).mockImplementation((async () => ({
      data: {
        id: "rep_1",
        postId: "p_4821",
        reporterUsername: "maren",
        reason: "Spam or a scam",
        createdAt: "2026-12-08T12:00:00Z",
      },
      error: undefined,
      response: new Response(),
    })) as never);

    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: "Post actions" }));
    fireEvent.click(screen.getByRole("button", { name: "Report this post" }));
    fireEvent.click(screen.getByRole("button", { name: "Send report" }));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(api.POST).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    fireEvent.click(screen.getByRole("button", { name: "Post actions" }));

    expect(
      screen.getByText("You reported this post on 8 December. A moderator has it in the queue."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Report this post" })).not.toBeInTheDocument();

    expect(api.POST).toHaveBeenCalledTimes(1);
  });

  it("[AC-045] shows the server's error message when the report submission fails", async () => {
    vi.mocked(api.POST).mockImplementation((async () => ({
      data: undefined,
      error: { detail: "Something went wrong. Try again." },
      response: new Response(null, { status: 500 }),
    })) as never);

    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: "Post actions" }));
    fireEvent.click(screen.getByRole("button", { name: "Report this post" }));
    fireEvent.click(screen.getByRole("button", { name: "Send report" }));

    expect(await screen.findByText("Something went wrong. Try again.")).toBeInTheDocument();
  });
});

describe("PostDetail guest browsing (US-010)", () => {
  beforeEach(() => {
    vi.mocked(api.PATCH).mockReset();
    vi.mocked(api.DELETE).mockReset();
    vi.mocked(api.POST).mockReset();
  });

  function openAsVisitor() {
    fireEvent.click(screen.getByRole("button", { name: "Visitor" }));
  }

  it("[AC-024] a logged-out visitor can read the post and its replies without being asked to sign in", () => {
    renderScreen();
    openAsVisitor();

    expect(screen.getByText(/Spent the morning rewriting a paragraph/)).toBeInTheDocument();
    expect(screen.getByText(/With the mess taken out.*is doing a lot of work/)).toBeInTheDocument();
    expect(screen.queryByText(/you need an account/)).not.toBeInTheDocument();
    expect(api.POST).not.toHaveBeenCalled();
  });

  it("[AC-025] prompts a visitor to sign in before liking or reporting the post", async () => {
    renderScreen();
    openAsVisitor();

    fireEvent.click(screen.getByRole("button", { name: "Like" }));

    expect(
      await screen.findByText(
        "Reading is open to everyone. To like this post you need an account.",
      ),
    ).toBeInTheDocument();
    expect(api.POST).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Keep reading" }));
    fireEvent.click(screen.getByRole("button", { name: "Post actions" }));
    fireEvent.click(screen.getByRole("button", { name: "Report this post" }));

    expect(
      await screen.findByText(
        "Reading is open to everyone. To report this post you need an account.",
      ),
    ).toBeInTheDocument();
    expect(api.POST).not.toHaveBeenCalled();
  });

  it("[AC-025] offers a visitor a sign-in link instead of a reply box, without hiding existing replies", () => {
    renderScreen();
    openAsVisitor();

    expect(screen.queryByLabelText(/Reply as/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign in to reply" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "Keeping this for the next time I argue with an opening paragraph at midnight.",
      ),
    ).toBeInTheDocument();
  });
});
