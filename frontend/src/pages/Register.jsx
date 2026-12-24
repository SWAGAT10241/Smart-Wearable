import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { IoWatchOutline } from "react-icons/io5";
import AuthLayout from "../components/auth/AuthLayout";
import AuthCard from "../components/auth/AuthCard";
import Field from "../components/auth/Field";
import PhoneField from "../components/auth/PhoneField";
import Button from "../components/auth/Button";
import { useAuth } from "../context/AuthContext";

const EMPTY = {
  username: "",
  email: "",
  password: "",
  phoneNumber: "",
  emergencyContactName: "",
  emergencyContactPhone: "",
  height: "",
  weight: "",
};

function SectionTitle({ children }) {
  return (
    <div className="flex items-center gap-2.5 pt-1">
      <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
        {children}
      </h3>
      <span aria-hidden="true" className="h-px flex-1 bg-[var(--border-default)]" />
    </div>
  );
}

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const onChange = (e) =>
    setForm((current) => ({ ...current, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      await register(form);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Registration failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      wide
      headline="Set up your safety profile."
      description="One account keeps your vitals, location, and emergency contacts connected — so help is always one signal away."
    >
      <AuthCard>
        <form className="flex flex-col gap-5" onSubmit={onSubmit}>
          <header>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-accent)]">
              Get started
            </p>
            <h2 className="mt-2 text-[26px] font-bold leading-tight tracking-[-0.02em] text-[var(--text-primary)]">
              Create your account
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-[var(--text-secondary)]">
              Takes about a minute. You can pair your wearable after signing up.
            </p>
          </header>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[var(--border-error)] bg-[var(--surface-error)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--text-error)]"
            >
              {error}
            </div>
          )}

          <fieldset className="flex flex-col gap-4 border-0 p-0">
            <legend className="sr-only">Account details</legend>
            <SectionTitle>Account</SectionTitle>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Username"
                name="username"
                autoComplete="username"
                placeholder="trailblazer_23"
                value={form.username}
                onChange={onChange}
                required
              />

              <Field
                label="Email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={onChange}
                required
              />
            </div>

            <Field
              label="Password"
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="Create a password"
              value={form.password}
              onChange={onChange}
              required
            />
          </fieldset>

          <fieldset className="flex flex-col gap-4 border-0 p-0">
            <legend className="sr-only">Safety profile</legend>
            <SectionTitle>Safety profile</SectionTitle>

            <div className="grid gap-4 sm:grid-cols-2">
              <PhoneField
                label="Phone number"
                name="phoneNumber"
                value={form.phoneNumber}
                onChange={onChange}
                placeholder="Enter phone number"
                defaultCountry="IN"
                required
              />

              <Field
                label="Height (cm)"
                name="height"
                type="number"
                inputMode="numeric"
                placeholder="175"
                value={form.height}
                onChange={onChange}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Emergency contact name"
                name="emergencyContactName"
                placeholder="Priya Nair"
                value={form.emergencyContactName}
                onChange={onChange}
                required
              />

              <Field
                label="Weight (kg)"
                name="weight"
                type="number"
                inputMode="decimal"
                placeholder="70"
                value={form.weight}
                onChange={onChange}
                required
              />
            </div>

            <PhoneField
              label="Emergency contact phone"
              name="emergencyContactPhone"
              value={form.emergencyContactPhone}
              onChange={onChange}
              placeholder="Emergency contact number"
              defaultCountry="IN"
              required
            />
          </fieldset>

          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-accent)] bg-[var(--surface-accent)] px-3.5 py-3 text-xs leading-5 text-[var(--text-secondary)]">
            <IoWatchOutline
              aria-hidden="true"
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-accent)]"
            />
            <span>
              Your wearable is paired next, using the secure QR and Bluetooth
              flow in Settings.
            </span>
          </div>

          <Button type="submit" disabled={busy}>
            {busy ? "Creating account…" : "Create account"}
          </Button>

          <p className="text-center text-[13px] leading-5 text-[var(--text-secondary)]">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-semibold text-[var(--text-accent)] underline-offset-4 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </form>
      </AuthCard>
    </AuthLayout>
  );
}
