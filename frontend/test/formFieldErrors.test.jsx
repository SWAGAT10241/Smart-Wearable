import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import Field from "../src/components/auth/Field";
import PhoneField from "../src/components/auth/PhoneField";

describe("Accessible form field errors", () => {
  it("sets aria-invalid, aria-describedby, and role=alert on Field when error is passed", () => {
    render(
      <Field
        id="email"
        name="email"
        type="email"
        label="Email"
        value="bad-email"
        onChange={vi.fn()}
        error="Enter a valid email address."
      />,
    );

    const input = screen.getByLabelText("Email");
    const alert = screen.getByRole("alert");

    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute("aria-describedby", "email-error");
    expect(alert).toHaveAttribute("id", "email-error");
    expect(alert).toHaveTextContent("Enter a valid email address.");
  });

  it("omits aria-invalid and alert when Field has no error", () => {
    render(
      <Field
        id="username"
        name="username"
        type="text"
        label="Username"
        value="swagat"
        onChange={vi.fn()}
      />,
    );

    const input = screen.getByLabelText("Username");
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("renders inline alert and aria-invalid on PhoneField when error is passed", () => {
    render(
      <PhoneField
        name="emergencyPhone"
        label="Emergency Phone"
        value=""
        onChange={vi.fn()}
        error="Phone number is required."
      />,
    );

    const alert = screen.getByRole("alert");
    expect(alert).toHaveAttribute("id", "emergencyPhone-error");
    expect(alert).toHaveTextContent("Phone number is required.");
  });
});
