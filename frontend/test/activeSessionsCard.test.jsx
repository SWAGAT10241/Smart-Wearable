import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import ActiveSessionsCard from "../src/components/settings/ActiveSessionsCard";

const mockListSessions = vi.fn();
const mockRevokeSession = vi.fn();

vi.mock("../src/lib/apiClient", () => ({
  authApi: {
    listSessions: (...args) => mockListSessions(...args),
    revokeSession: (...args) => mockRevokeSession(...args),
  },
}));

describe("ActiveSessionsCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists active sessions and revokes one after inline confirmation", async () => {
    mockListSessions.mockResolvedValue({
      sessions: [
        {
          familyId: "11112222-3333-4444-5555-666677778888",
          createdAt: "2026-12-20T08:00:00.000Z",
          lastActiveAt: "2026-12-27T08:00:00.000Z",
          expiresAt: "2027-01-19T08:00:00.000Z",
        },
        {
          familyId: "aaaabbbb-cccc-dddd-eeee-ffff00001111",
          createdAt: "2026-12-25T08:00:00.000Z",
          lastActiveAt: "2026-12-26T08:00:00.000Z",
          expiresAt: "2027-01-24T08:00:00.000Z",
        },
      ],
    });
    mockRevokeSession.mockResolvedValue({ revoked: true });

    render(<ActiveSessionsCard />);

    await waitFor(() => {
      expect(screen.getByText(/11112222\.\.\.8888/)).toBeInTheDocument();
      expect(screen.getByText(/aaaabbbb\.\.\.1111/)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /revoke session 11112222/i }));
    expect(screen.getByRole("button", { name: /confirm revoke/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /confirm revoke/i }));

    await waitFor(() => {
      expect(mockRevokeSession).toHaveBeenCalledWith("11112222-3333-4444-5555-666677778888");
      expect(screen.queryByText(/11112222\.\.\.8888/)).not.toBeInTheDocument();
      expect(screen.getByRole("status")).toHaveTextContent("Session revoked.");
    });
  });

  it("shows empty state and handles load errors", async () => {
    mockListSessions.mockResolvedValueOnce({ sessions: [] });
    const { unmount } = render(<ActiveSessionsCard />);

    await waitFor(() => {
      expect(screen.getByText(/no active refresh-token sessions/i)).toBeInTheDocument();
    });
    unmount();

    mockListSessions.mockRejectedValueOnce(new Error("Network offline"));
    render(<ActiveSessionsCard />);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Network offline");
    });
  });
});
