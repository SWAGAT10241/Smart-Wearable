import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Register from "../src/pages/Register";
import { ThemeProvider } from "../src/context/ThemeContext";

const mockRegister = vi.fn();

vi.mock("../src/context/AuthContext", () => ({
  useAuth: () => ({
    register: (...args) => mockRegister(...args),
  }),
}));

vi.mock("../src/components/auth/GoogleOneTap", () => ({
  default: () => null,
}));

describe("Register 2-Step Wizard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRegister.mockResolvedValue({ token: "jwt", user: { id: "u1" } });
  });

  it("validates Step 1 before advancing to Step 2 and submits complete payload", async () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <Register />
        </MemoryRouter>
      </ThemeProvider>,
    );

    expect(screen.getByText("STEP 1 OF 2")).toBeInTheDocument();
    expect(screen.queryByLabelText(/Emergency contact name/i)).toBeNull();

    // Missing credentials triggers inline per-field validation errors
    fireEvent.click(screen.getByRole("button", { name: /Continue to Emergency Profile/i }));
    expect(screen.getByLabelText(/Username/i)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText(/Username is required/i)).toBeInTheDocument();
    expect(screen.getByText(/Enter a valid email address/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Username/i), {
      target: { name: "username", value: "swagat_hike" },
    });
    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { name: "email", value: "swagat@swaas.test" },
    });
    fireEvent.change(screen.getByPlaceholderText("••••••••"), {
      target: { name: "password", value: "Secret123!" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Continue to Emergency Profile/i }));
    expect(screen.getByText("STEP 2 OF 2")).toBeInTheDocument();
    expect(screen.getByLabelText(/Emergency contact name/i)).toBeInTheDocument();

    // Back returns cleanly to Step 1 preserving inputs
    fireEvent.click(screen.getByRole("button", { name: /Back/i }));
    expect(screen.getByText("STEP 1 OF 2")).toBeInTheDocument();
    expect(screen.getByDisplayValue("swagat_hike")).toBeInTheDocument();

    // Advance and submit Step 2
    fireEvent.click(screen.getByRole("button", { name: /Continue to Emergency Profile/i }));
    fireEvent.change(screen.getByPlaceholderText("Enter phone number"), {
      target: { name: "phoneNumber", value: "+919876543210" },
    });
    fireEvent.change(screen.getByLabelText(/Height \(cm\)/i), {
      target: { name: "height", value: "176" },
    });
    fireEvent.change(screen.getByLabelText(/Emergency contact name/i), {
      target: { name: "emergencyContactName", value: "Riya" },
    });
    fireEvent.change(screen.getByLabelText(/Weight \(kg\)/i), {
      target: { name: "weight", value: "72" },
    });
    fireEvent.change(screen.getByPlaceholderText("Emergency contact number"), {
      target: { name: "emergencyContactPhone", value: "+919811112222" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Create Safety Profile/i }));
    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith(
        expect.objectContaining({
          username: "swagat_hike",
          email: "swagat@swaas.test",
          emergencyContactName: "Riya",
        }),
      );
    });
  });
});
