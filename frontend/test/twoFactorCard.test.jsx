import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import TwoFactorCard from "../src/components/settings/TwoFactorCard";

const mockSetup = vi.fn();
const mockEnable = vi.fn();
const mockDisable = vi.fn();

vi.mock("../src/lib/apiClient", () => ({
  authApi: {
    setupTwoFactor: (...args) => mockSetup(...args),
    enableTwoFactor: (...args) => mockEnable(...args),
    disableTwoFactor: (...args) => mockDisable(...args),
  },
}));

describe("TwoFactorCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("enables and disables TOTP 2FA using verified 6-digit codes", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    mockSetup.mockResolvedValue({
      secret: "JBSWY3DPEHPK3PXP",
      otpauthUri: "otpauth://totp/TrailGuard:user@test?secret=JBSWY3DPEHPK3PXP",
    });
    mockEnable.mockResolvedValue({ twoFactorEnabled: true });
    mockDisable.mockResolvedValue({ twoFactorEnabled: false });

    render(<TwoFactorCard initialEnabled={false} />);

    fireEvent.click(screen.getByRole("button", { name: /enable 2fa/i }));
    await waitFor(() => {
      expect(screen.getByText("JBSWY3DPEHPK3PXP")).toBeInTheDocument();
    });

    const appLink = screen.getByRole("link", { name: /open in authenticator app/i });
    expect(appLink).toHaveAttribute(
      "href",
      "otpauth://totp/TrailGuard:user@test?secret=JBSWY3DPEHPK3PXP"
    );

    fireEvent.click(screen.getByRole("button", { name: /copy setup key/i }));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith("JBSWY3DPEHPK3PXP");
      expect(screen.getByRole("button", { name: /setup key copied/i })).toBeInTheDocument();
    });

    const input = screen.getByLabelText(/6-digit authenticator verification code/i);

    // Invalid short code shows alert and invalid state
    fireEvent.change(input, { target: { value: "12" } });
    fireEvent.click(screen.getByRole("button", { name: /confirm & enable/i }));
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent(/valid 6-digit/i);

    // Pasting formatted code strips whitespace cleanly
    fireEvent.paste(input, {
      clipboardData: { getData: () => "123 456" },
    });
    expect(input).toHaveValue("123456");

    fireEvent.click(screen.getByRole("button", { name: /confirm & enable/i }));

    await waitFor(() => {
      expect(mockEnable).toHaveBeenCalledWith("123456");
      expect(screen.getByRole("status")).toHaveTextContent("enabled");
    });

    const disableInput = screen.getByLabelText(/6-digit code to disable 2fa/i);
    fireEvent.change(disableInput, { target: { value: "654321" } });
    fireEvent.click(screen.getByRole("button", { name: /disable 2fa/i }));

    await waitFor(() => {
      expect(mockDisable).toHaveBeenCalledWith("654321");
      expect(screen.getByRole("status")).toHaveTextContent("disabled");
    });
  });
});
