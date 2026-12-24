import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FcGoogle } from "react-icons/fc";
import AuthLayout from "../components/auth/AuthLayout";
import AuthCard from "../components/auth/AuthCard";
import Field from "../components/auth/Field";
import Button from "../components/auth/Button";
import { useAuth } from "../context/AuthContext";
import { authApi } from "../lib/apiClient";
import { isProfileComplete } from "../lib/profileCompletion";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const onChange = (e) =>
    setForm((current) => ({ ...current, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      const user = await login(form.email, form.password);
      navigate(isProfileComplete(user) ? "/dashboard" : "/complete-profile");
    } catch (err) {
      setError(err.message || "Invalid email or password");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      headline={
        <>
          Peace of mind
          <br />
          on every <span className="text-[#5EEAD4]">trail.</span>
        </>
      }
    >
      <AuthCard>
        <form className="flex flex-col gap-5" onSubmit={onSubmit}>
          <header>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-accent)]">
              Welcome back
            </p>
            <h2 className="mt-2 text-[26px] font-bold leading-tight tracking-[-0.02em] text-[var(--text-primary)]">
              Sign in to TrailGuard
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-[var(--text-secondary)]">
              Access live vitals, location, and emergency dispatch.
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

          <Field
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={form.password}
            onChange={onChange}
            required
          />

          <Button type="submit" disabled={busy}>
            {busy ? (
              <>
                <span
                  aria-hidden="true"
                  className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                />
                Signing in…
              </>
            ) : (
              "Sign in"
            )}
          </Button>

          <div className="flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-[var(--border-default)]" />
            <span className="text-xs font-medium text-[var(--text-muted)]">
              or
            </span>
            <span className="h-px flex-1 bg-[var(--border-default)]" />
          </div>

          <Button
            variant="secondary"
            type="button"
            onClick={() => (window.location.href = authApi.googleLoginUrl())}
          >
            <FcGoogle className="text-[20px]" aria-hidden="true" />
            Continue with Google
          </Button>

          <p className="text-center text-[13px] leading-5 text-[var(--text-secondary)]">
            New to TrailGuard?{" "}
            <Link
              to="/register"
              className="font-semibold text-[var(--text-accent)] underline-offset-4 hover:underline"
            >
              Create an account
            </Link>
          </p>
        </form>
      </AuthCard>
    </AuthLayout>
  );
}
