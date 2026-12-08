import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "@/api/client";
import Profile from "./Profile";

vi.mock("@/api/client", () => ({
  api: { POST: vi.fn() },
}));

function renderScreen() {
  render(
    <MemoryRouter>
      <Profile />
    </MemoryRouter>,
  );
}

describe("Profile sign out", () => {
  beforeEach(() => {
    vi.mocked(api.POST).mockReset();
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
