import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "@/api/client";
import Profile from "./Profile";

vi.mock("@/api/client", () => ({
  api: { GET: vi.fn(), POST: vi.fn(), PATCH: vi.fn(), DELETE: vi.fn() },
}));

function openDeleteConfirmation() {
  fireEvent.click(screen.getByRole("button", { name: "Your profile" }));
  fireEvent.click(screen.getByRole("button", { name: "Delete account" }));
  fireEvent.click(
    screen.getByLabelText("I understand my posts and data will be removed permanently."),
  );
}

function renderScreen() {
  render(
    <MemoryRouter>
      <Profile />
    </MemoryRouter>,
  );
}

const PROFILE = {
  username: "noorhaddad",
  displayName: "Noor Haddad",
  bio: "Night-shift radiographer in Leeds. I keep notes on the quiet hours.",
  followersCount: 1284,
  followingCount: 312,
};

const POSTS = {
  posts: [
    { id: "p-2210", content: "Third night in a row.", createdAt: "2026-12-08T04:12:00Z" },
    {
      id: "p-2204",
      content: "A patient told me he had been frightened.",
      createdAt: "2026-12-06T23:40:00Z",
    },
  ],
  page: 1,
  pageSize: 20,
  total: 2,
};

function mockPublicProfile() {
  vi.mocked(api.GET).mockImplementation(async (path: string) => {
    if (path === "/users/{username}") return { data: PROFILE, error: undefined };
    if (path === "/users/{username}/posts") return { data: POSTS, error: undefined };
    return { data: undefined, error: undefined };
  });
}

describe("Profile public profile", () => {
  beforeEach(() => {
    vi.mocked(api.GET).mockReset();
    vi.mocked(api.POST).mockReset();
    window.localStorage.setItem("session_token", crypto.randomUUID());
  });

  it("[AC-011] shows the member's username, display name, bio and list of posts", async () => {
    mockPublicProfile();

    renderScreen();

    expect(await screen.findByText("Noor Haddad")).toBeInTheDocument();
    expect(screen.getByText("@noorhaddad")).toBeInTheDocument();
    expect(
      screen.getByText("Night-shift radiographer in Leeds. I keep notes on the quiet hours."),
    ).toBeInTheDocument();
    expect(screen.getByText("Third night in a row.")).toBeInTheDocument();
    expect(screen.getByText("A patient told me he had been frightened.")).toBeInTheDocument();
    expect(api.GET).toHaveBeenCalledWith("/users/{username}", {
      params: { path: { username: "noorhaddad" } },
    });
    expect(api.GET).toHaveBeenCalledWith("/users/{username}/posts", {
      params: { path: { username: "noorhaddad" } },
    });
  });

  it("[AC-011] shows an error message when the profile fails to load", async () => {
    vi.mocked(api.GET).mockResolvedValue({
      data: undefined,
      error: { detail: "No profile exists for this username." },
    });

    renderScreen();

    expect(
      await screen.findByText("This profile could not be loaded. Try again shortly."),
    ).toBeInTheDocument();
  });

  it("[AC-012] shows the same public profile information to a logged-out visitor, without signing in", async () => {
    mockPublicProfile();
    window.localStorage.removeItem("session_token");

    renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Signed out" }));

    expect(await screen.findByText("Noor Haddad")).toBeInTheDocument();
    expect(screen.getByText("@noorhaddad")).toBeInTheDocument();
    expect(
      screen.getByText("Night-shift radiographer in Leeds. I keep notes on the quiet hours."),
    ).toBeInTheDocument();
    expect(await screen.findByText("Third night in a row.")).toBeInTheDocument();
  });
});

describe("Profile guest browsing (US-010)", () => {
  beforeEach(() => {
    vi.mocked(api.GET).mockReset();
    vi.mocked(api.POST).mockReset();
    vi.mocked(api.DELETE).mockReset();
  });

  it("[AC-024] shows the public profile and posts to a logged-out visitor without asking them to sign in", async () => {
    mockPublicProfile();

    renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Signed out" }));

    expect(await screen.findByText("Noor Haddad")).toBeInTheDocument();
    expect(screen.getByText("Third night in a row.")).toBeInTheDocument();
    expect(screen.queryByText(/you need an account/)).not.toBeInTheDocument();
  });

  it("[AC-025] prompts a visitor to sign in before following, without leaving the profile", async () => {
    mockPublicProfile();

    renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Signed out" }));
    await screen.findByText("Noor Haddad");

    fireEvent.click(screen.getByRole("button", { name: "Follow" }));

    expect(
      await screen.findByText(
        "Reading is open to everyone. To follow Noor Haddad, you need an account.",
      ),
    ).toBeInTheDocument();
    expect(api.POST).not.toHaveBeenCalledWith("/users/{user_id}/follow", expect.anything());

    fireEvent.click(screen.getByRole("button", { name: "Keep reading" }));

    expect(screen.getByText("Noor Haddad")).toBeInTheDocument();
  });
});

describe("Profile follower and following counts", () => {
  beforeEach(() => {
    vi.mocked(api.GET).mockReset();
    vi.mocked(api.POST).mockReset();
    window.localStorage.setItem("session_token", crypto.randomUUID());
  });

  function countFor(label: string) {
    return screen.getByText(label).previousElementSibling?.textContent;
  }

  it("[AC-013] shows the follower count and following count from the profile endpoint", async () => {
    vi.mocked(api.GET).mockImplementation(async (path: string) => {
      if (path === "/users/{username}")
        return {
          data: { ...PROFILE, followersCount: 3, followingCount: 2 },
          error: undefined,
        };
      if (path === "/users/{username}/posts") return { data: POSTS, error: undefined };
      return { data: undefined, error: undefined };
    });

    renderScreen();

    await screen.findByText("Followers");
    expect(countFor("Followers")).toBe("3");
    expect(countFor("Following")).toBe("2");
  });

  it("[AC-014] reflects updated follower and following counts after the profile reloads", async () => {
    vi.mocked(api.GET)
      .mockImplementationOnce(async () => ({
        data: { ...PROFILE, followersCount: 3, followingCount: 2 },
        error: undefined,
      }))
      .mockImplementationOnce(async () => ({ data: POSTS, error: undefined }))
      .mockImplementation(async (path: string) => {
        if (path === "/users/{username}")
          return {
            data: { ...PROFILE, followersCount: 4, followingCount: 1 },
            error: undefined,
          };
        if (path === "/users/{username}/posts") return { data: POSTS, error: undefined };
        return { data: undefined, error: undefined };
      });

    const { unmount } = render(
      <MemoryRouter>
        <Profile />
      </MemoryRouter>,
    );

    await screen.findByText("Followers");
    expect(countFor("Followers")).toBe("3");
    expect(countFor("Following")).toBe("2");

    unmount();
    renderScreen();

    await screen.findByText("Followers");
    expect(countFor("Followers")).toBe("4");
    expect(countFor("Following")).toBe("1");
  });
});

describe("Profile follow control", () => {
  beforeEach(() => {
    vi.mocked(api.GET).mockReset();
    vi.mocked(api.POST).mockReset();
    vi.mocked(api.DELETE).mockReset();
    mockPublicProfile();
    window.localStorage.setItem("session_token", crypto.randomUUID());
  });

  it("[AC-026] follows the member and increases the follower count", async () => {
    vi.mocked(api.POST).mockResolvedValue({ data: { following: true }, error: undefined });

    renderScreen();

    await screen.findByText("Noor Haddad");
    expect(screen.getByText("1,284")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Follow" }));

    expect(api.POST).toHaveBeenCalledWith("/users/{user_id}/follow", {
      params: { path: { user_id: "member-noorhaddad" } },
    });
    expect(await screen.findByRole("button", { name: /following/i })).toBeInTheDocument();
    expect(await screen.findByText("1,285")).toBeInTheDocument();
  });

  it("[AC-028] unfollows the member and decreases the follower count", async () => {
    vi.mocked(api.POST).mockResolvedValue({ data: { following: true }, error: undefined });
    vi.mocked(api.DELETE).mockResolvedValue({
      data: { following: false },
      response: new Response(),
    });

    renderScreen();

    await screen.findByText("Noor Haddad");
    fireEvent.click(screen.getByRole("button", { name: "Follow" }));
    await screen.findByRole("button", { name: /following/i });
    expect(await screen.findByText("1,285")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /following/i }));

    expect(api.DELETE).toHaveBeenCalledWith("/users/{user_id}/follow", {
      params: { path: { user_id: "member-noorhaddad" } },
    });
    expect(await screen.findByRole("button", { name: "Follow" })).toBeInTheDocument();
    expect(await screen.findByText("1,284")).toBeInTheDocument();
  });

  it("[AC-027] hides the follow control on the member's own profile", async () => {
    renderScreen();

    fireEvent.click(screen.getByRole("button", { name: "Your profile" }));

    expect(screen.queryByRole("button", { name: "Follow" })).not.toBeInTheDocument();
    expect(api.POST).not.toHaveBeenCalledWith("/users/{user_id}/follow", expect.anything());
  });
});

describe("Profile edit form", () => {
  beforeEach(() => {
    vi.mocked(api.GET).mockReset();
    vi.mocked(api.POST).mockReset();
    vi.mocked(api.PATCH).mockReset();
    mockPublicProfile();
    window.localStorage.setItem("session_token", crypto.randomUUID());
  });

  it("[AC-015] saves the display name and bio and shows them on the public profile", async () => {
    vi.mocked(api.PATCH).mockResolvedValue({
      data: { ...PROFILE, displayName: "Noor J.", bio: "Updated bio." },
      response: new Response(),
    });

    renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Your profile" }));
    fireEvent.click(screen.getByRole("button", { name: /edit profile/i }));

    fireEvent.change(screen.getByLabelText("Display name"), {
      target: { value: "Noor J." },
    });
    fireEvent.change(screen.getByLabelText("Short bio"), {
      target: { value: "Updated bio." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(api.PATCH).toHaveBeenCalledWith("/account/profile", {
      body: { displayName: "Noor J.", bio: "Updated bio." },
    });
    expect(await screen.findByText("Noor J.")).toBeInTheDocument();
    expect(screen.getByText("Updated bio.")).toBeInTheDocument();
  });

  it("[AC-016] rejects a bio longer than the allowed length before it is sent", async () => {
    renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Your profile" }));
    fireEvent.click(screen.getByRole("button", { name: /edit profile/i }));

    fireEvent.change(screen.getByLabelText("Short bio"), {
      target: { value: "A".repeat(170) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(
      await screen.findByText("Your bio is 170 characters. Trim it to 160 or fewer."),
    ).toBeInTheDocument();
    expect(api.PATCH).not.toHaveBeenCalled();
  });

  it("[AC-016] tells the member the bio is too long when the server rejects it", async () => {
    vi.mocked(api.PATCH).mockResolvedValue({
      error: {
        detail: [
          {
            loc: ["body", "bio"],
            msg: "String should have at most 280 characters",
            type: "string_too_long",
          },
        ],
      },
      response: new Response(),
    });

    renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Your profile" }));
    fireEvent.click(screen.getByRole("button", { name: /edit profile/i }));

    fireEvent.change(screen.getByLabelText("Short bio"), {
      target: { value: "A long enough bio that still passes the client-side check." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(api.PATCH).toHaveBeenCalled();
    expect(
      await screen.findByText("Your bio is too long. Shorten it and save again."),
    ).toBeInTheDocument();
  });
});

describe("Profile sign out", () => {
  beforeEach(() => {
    vi.mocked(api.GET).mockReset();
    vi.mocked(api.POST).mockReset();
    mockPublicProfile();
    window.localStorage.setItem("session_token", crypto.randomUUID());
  });

  it("[AC-006] revokes the session and clears it locally when the member signs out", async () => {
    vi.mocked(api.POST).mockResolvedValue({ data: { revoked: true }, error: undefined });

    renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Your profile" }));
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));

    await vi.waitFor(() => expect(api.POST).toHaveBeenCalledWith("/auth/logout"));
    await vi.waitFor(() => expect(window.localStorage.getItem("session_token")).toBeNull());
  });
});

describe("Profile account deletion", () => {
  beforeEach(() => {
    vi.mocked(api.GET).mockReset();
    vi.mocked(api.POST).mockReset();
    vi.mocked(api.DELETE).mockReset();
    mockPublicProfile();
    window.localStorage.setItem("session_token", crypto.randomUUID());
  });

  it("[AC-008] confirming deletion calls the delete endpoint, ends the session and shows the deleted state", async () => {
    vi.mocked(api.DELETE).mockResolvedValue({ data: { deleted: true }, response: new Response() });

    renderScreen();
    openDeleteConfirmation();
    fireEvent.click(screen.getByRole("button", { name: "Delete account permanently" }));

    await vi.waitFor(() => expect(api.DELETE).toHaveBeenCalledWith("/account"));
    expect(await screen.findByText("Your account is deleted")).toBeInTheDocument();
    expect(window.localStorage.getItem("session_token")).toBeNull();
  });

  it("[AC-008] shows an error and does not sign out when the delete call fails", async () => {
    vi.mocked(api.DELETE).mockResolvedValue({
      error: { detail: "Could not delete." },
      response: new Response(null, { status: 500 }),
    });

    renderScreen();
    openDeleteConfirmation();
    fireEvent.click(screen.getByRole("button", { name: "Delete account permanently" }));

    expect(
      await screen.findByText("Your account could not be deleted. Try again shortly."),
    ).toBeInTheDocument();
    expect(window.localStorage.getItem("session_token")).not.toBeNull();
    expect(screen.queryByText("Your account is deleted")).not.toBeInTheDocument();
  });

  it("[AC-010] cancelling the confirmation never calls the delete endpoint and leaves the account unchanged", async () => {
    renderScreen();
    openDeleteConfirmation();
    fireEvent.click(screen.getByRole("button", { name: "Keep my account" }));

    expect(api.DELETE).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Delete account" })).toBeInTheDocument();
    expect(screen.queryByText("Your account is deleted")).not.toBeInTheDocument();
  });
});
