import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import NotFound from "../src/pages/NotFound";

vi.mock("../src/context/AuthContext", () => ({
  useAuth: () => ({
    user: { email: "tester@example.com" },
  }),
}));

describe("NotFound (Ghost 404) Page", () => {
  it("renders ghost illustration, 404 digits, headline, and Find shelter CTA", () => {
    render(
      <MemoryRouter initialEntries={["/missing-trail"]}>
        <NotFound />
      </MemoryRouter>,
    );

    expect(screen.getAllByText("4")).toHaveLength(2);
    expect(screen.getByRole("img", { name: /Floating ghost illustration/i })).toBeInTheDocument();
    expect(screen.getByText(/Boo! Page missing!/i)).toBeInTheDocument();
    expect(screen.getByText(/Whoops! This page must be a ghost/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Find shelter/i }).getAttribute("href")).toBe(
      "/dashboard",
    );
  });

  it("toggles the 404 explanation, missing route, and recovery waypoints when clicked", () => {
    render(
      <MemoryRouter initialEntries={["/missing-trail"]}>
        <NotFound />
      </MemoryRouter>,
    );

    const toggle = screen.getByRole("button", { name: /What means 404\?/i });
    expect(screen.queryByText(/HTTP 404 means/i)).toBeNull();
    fireEvent.click(toggle);
    expect(screen.getByText(/HTTP 404 means/i)).toBeInTheDocument();
    expect(screen.getByText("/missing-trail")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Go Back/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Dashboard/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /History/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /About SWAAS/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Settings/i })).toBeInTheDocument();
  });
});
