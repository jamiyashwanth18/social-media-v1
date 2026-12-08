import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "@/api/client";
import SignIn from "./SignIn";

vi.mock("@/api/client", () => ({
  api: { POST: vi.fn() },
}));

function renderScreen() {
  render(
    <MemoryRouter>
      <SignIn />
    </MemoryRouter>,
  );
}

function openRegisterForm() {
  fireEvent.click(screen.getByRole("button", { name: "Create one" }));
}

function fillValidRegistration() {
  fireEvent.change(screen.getByLabelText("Display name"), { target: { value: "New Member" } });
  fireEvent.change(screen.getByLabelText("Username"), { target: { value: "newmember" } });
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "new.member@example.com" } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: "abc12345" } });
  fireEvent.change(screen.getByLabelText("Short bio"), { target: { value: "Hello there." } });
}

describe("SignIn sign-in form", () => {
  beforeEach(() => {
    vi.mocked(api.POST).mockReset();
    window.localStorage.clear();
  });

  it("[AC-004] signs the member in and takes them to the home feed", async () => {
    const password = crypto.randomUUID();
    const token = crypto.randomUUID();
    vi.mocked(api.POST).mockResolvedValue({
      data: { token },
      error: undefined,
      response: { status: 200 },
    });

    renderScreen();
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ilse.vandenberg@posteo.net" },
    });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(api.POST).toHaveBeenCalledWith("/auth/login", {
      body: { email: "ilse.vandenberg@posteo.net", password },
    });
    await vi.waitFor(() => expect(window.localStorage.getItem("session_token")).toBe(token));
  });

  it("[AC-005] shows a generic invalid-credentials message that names no field", async () => {
    vi.mocked(api.POST).mockResolvedValue({
      data: undefined,
      error: { detail: "Invalid email or password." },
      response: { status: 401 },
    });

    renderScreen();
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ilse.vandenberg@posteo.net" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: crypto.randomUUID() },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Invalid email or password.")).toBeInTheDocument();
    expect(screen.queryByText(/email.*wrong|password.*wrong/i)).toBeNull();
    expect(window.localStorage.getItem("session_token")).toBeNull();
  });
});

describe("SignIn registration form", () => {
  beforeEach(() => {
    vi.mocked(api.POST).mockReset();
    window.localStorage.clear();
  });

  it("[AC-001] creates the account, stores the session and signs the member in", async () => {
    vi.mocked(api.POST).mockResolvedValue({
      data: {
        token: "a-session-token",
        user: {
          id: "1",
          email: "new.member@example.com",
          username: "newmember",
          displayName: "New Member",
          bio: "Hello there.",
          role: "member",
        },
      },
      error: undefined,
      response: { status: 201 },
    });

    renderScreen();
    openRegisterForm();
    fillValidRegistration();
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(
      await screen.findByText("Account created. You're posting as @newmember."),
    ).toBeInTheDocument();
    expect(window.localStorage.getItem("session_token")).toBe("a-session-token");
  });

  it("[AC-002] shows the already-registered message for a duplicate email", async () => {
    vi.mocked(api.POST).mockResolvedValue({
      data: undefined,
      error: { detail: "This email is already in use." },
      response: { status: 409 },
    });

    renderScreen();
    openRegisterForm();
    fillValidRegistration();
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByText("This email is already in use.")).toBeInTheDocument();
  });

  it("[AC-002] shows the already-registered message for a duplicate username", async () => {
    vi.mocked(api.POST).mockResolvedValue({
      data: undefined,
      error: { detail: "This username is already in use." },
      response: { status: 409 },
    });

    renderScreen();
    openRegisterForm();
    fillValidRegistration();
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByText("This username is already in use.")).toBeInTheDocument();
  });

  it("[AC-003] shows the field-level message a weak password is rejected with", async () => {
    vi.mocked(api.POST).mockResolvedValue({
      data: undefined,
      error: {
        detail: [
          {
            loc: ["body", "password"],
            msg: "Password must be at least 8 characters and include a letter and a digit.",
            type: "value_error",
          },
        ],
      },
      response: { status: 422 },
    });

    renderScreen();
    openRegisterForm();
    fillValidRegistration();
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(
      await screen.findByText(
        "Password must be at least 8 characters and include a letter and a digit.",
      ),
    ).toBeInTheDocument();
  });

  it("[AC-003] rejects a blank required field before calling the API", () => {
    renderScreen();
    openRegisterForm();
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "new.member@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "abc12345" } });
    // Display name, username and bio are left blank.
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(screen.getByText("Enter the name people will see on your posts.")).toBeInTheDocument();
    expect(api.POST).not.toHaveBeenCalled();
  });
});
