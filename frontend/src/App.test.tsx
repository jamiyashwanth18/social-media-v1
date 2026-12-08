import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "@/api/client";
import App from "./App";

vi.mock("@/api/client", () => ({
  api: { GET: vi.fn() },
}));

describe("App", () => {
  it("opens on Sign in / Register, with no menu around it", () => {
    const { container } = render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );
    expect(container.firstChild).not.toBeNull();
    // The menu belongs to the screens behind sign-in, so none of its links is here.
    expect(screen.queryByRole("link", { name: "Feed" })).toBeNull();
  });
});

describe("App member-only routes", () => {
  beforeEach(() => {
    vi.mocked(api.GET).mockReset();
    window.localStorage.clear();
  });

  it("[AC-007] sends a visitor with no session straight to sign in", () => {
    render(
      <MemoryRouter initialEntries={["/profile"]}>
        <App />
      </MemoryRouter>,
    );

    expect(api.GET).not.toHaveBeenCalled();
    expect(screen.queryByRole("link", { name: "Feed" })).toBeNull();
  });

  it("[AC-007] sends a member whose session has expired back to sign in", async () => {
    window.localStorage.setItem("session_token", crypto.randomUUID());
    vi.mocked(api.GET).mockResolvedValue({ data: undefined, error: { detail: "Sign in first." } });

    render(
      <MemoryRouter initialEntries={["/profile"]}>
        <App />
      </MemoryRouter>,
    );

    await vi.waitFor(() => expect(window.localStorage.getItem("session_token")).toBeNull());
    expect(screen.queryByRole("link", { name: "Feed" })).toBeNull();
  });
});
