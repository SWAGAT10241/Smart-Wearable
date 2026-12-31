import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PiArrowLeft, PiArrowRight, PiShield, PiUserCheck } from "react-icons/pi";
import AuthLayout from "../components/auth/AuthLayout";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "../components/ui/card";
import Field from "../components/auth/Field";
import PhoneField from "../components/auth/PhoneField";
import Button from "../components/auth/Button";
import GoogleOneTap from "../components/auth/GoogleOneTap";
import { useAuth } from "../context/AuthContext";
import { isProfileComplete } from "../lib/profileCompletion";
import { cleanEmail } from "../utils/sanitizeEmail";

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

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [step, setStep] = useState(1);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setFieldErrors((prev) => (prev[name] ? { ...prev, [name]: "" } : prev));
  };

  const goToNextStep = () => {
    const cleanedEmail = cleanEmail(form.email);
    const nextErrors = {};
    if (!String(form.username || "").trim()) {
      nextErrors.username = "Username is required to continue.";
    }
    if (!cleanedEmail || !cleanedEmail.includes("@")) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (String(form.password || "").length < 6) {
      nextErrors.password = "Password must be at least 6 characters.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setError(
        nextErrors.username || nextErrors.email || nextErrors.password,
      );
      return;
    }
    setFieldErrors({});
    setError("");
    setForm((f) => ({ ...f, email: cleanedEmail }));
    setStep(2);
  };

  const countDigits = (value) => String(value || "").replace(/\D/g, "").length;

  const goToNextStep = () => {
    const cleanedEmail = cleanEmail(form.email);
    if (!String(form.username || "").trim()) {
      setError("Username is required to continue.");
      return;
    }
    if (!cleanedEmail || !cleanedEmail.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    if (String(form.password || "").length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setError("");
    setForm((f) => ({ ...f, email: cleanedEmail }));
    setStep(2);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (step === 1) {
      goToNextStep();
      return;
    }
    const nextErrors = {};
    if (countDigits(form.phoneNumber) < 8) {
      nextErrors.phoneNumber = "Enter a complete phone number with country code.";
    }
    if (!String(form.emergencyContactName || "").trim()) {
      nextErrors.emergencyContactName = "Emergency contact name is required.";
    }
    if (countDigits(form.emergencyContactPhone) < 8) {
      nextErrors.emergencyContactPhone = "Enter a complete emergency contact number.";
    }
    if (!form.height || Number(form.height) <= 0) {
      nextErrors.height = "Enter your height in cm.";
    }
    if (!form.weight || Number(form.weight) <= 0) {
      nextErrors.weight = "Enter your weight in kg.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setError(Object.values(nextErrors)[0]);
      return;
    }
    setFieldErrors({});
    setError("");
    setBusy(true);

    try {
      await register({ ...form, email: cleanEmail(form.email) });
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Registration failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout headline="Set up your safety profile.">
      <Card className="w-full max-w-[var(--auth-card-max-width-wide)] border border-[var(--border-default)] bg-[var(--surface-card)] shadow-2xl">
        <GoogleOneTap
          context="signup"
          disabled={busy}
          onStart={() => {
            setError("");
            setBusy(true);
          }}
          onSuccess={(user) => {
            setBusy(false);
            navigate(isProfileComplete(user) ? "/dashboard" : "/complete-profile");
          }}
          onError={(message) => {
            setBusy(false);
            setError(message);
          }}
        />
        <CardHeader className="pb-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)]">
              <span>STEP {step} OF 2</span>
              <span>{step === 1 ? "50%" : "90% · Final details"}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-default)]">
              <div
                className="h-full rounded-full bg-[var(--action-primary)] transition-[width] duration-200"
                style={{ width: step === 1 ? "50%" : "90%" }}
              />
            </div>
            <CardTitle className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              Create your account
            </CardTitle>
            <CardDescription className="text-sm text-[var(--text-secondary)]">
              {step === 1
                ? "Step 1: Set up your operator login credentials."
                : "Step 2: Add your emergency contact and kinematic baseline."}
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent>
          <form className="flex flex-col space-y-4" onSubmit={onSubmit}>
            {error && Object.keys(fieldErrors).length === 0 && (
              <div
                role="alert"
                className="rounded-lg border border-red-200/80 bg-red-50/90 px-3.5 py-2.5 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400"
              >
                {error}
              </div>
            )}

            {step === 1 && (
              <>
                <div className="flex items-center gap-2 pt-1 text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 border-b border-slate-100 dark:border-slate-800 pb-1.5">
                  <PiUserCheck className="h-3.5 w-3.5 text-[var(--action-primary)]" />
                  <span>01 / Account & Credentials</span>
                </div>

                <div className="space-y-4">
                  <Field
                    label="Username"
                    name="username"
                    placeholder="trailblazer_23"
                    value={form.username}
                    onChange={onChange}
                    error={fieldErrors.username}
                    required
                  />

                  <Field
                    label="Email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="alex@mail.com"
                    value={form.email}
                    onChange={onChange}
                    onBlur={() => setForm((f) => ({ ...f, email: cleanEmail(f.email) }))}
                    error={fieldErrors.email}
                    required
                  />
                </div>

                <Field
                  label="Password"
                  name="password"
                  type="password"
                  minLength={6}
                  placeholder="••••••••"
                  value={form.password}
                  onChange={onChange}
                  error={fieldErrors.password}
                  required
                />

                <div className="pt-2">
                  <Button type="button" onClick={goToNextStep} disabled={busy}>
                    <span className="inline-flex items-center justify-center gap-2">
                      <span>Continue to Emergency Profile</span>
                      <PiArrowRight className="h-4 w-4" />
                    </span>
                  </Button>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div className="flex items-center gap-2 pt-1 text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 border-b border-slate-100 dark:border-slate-800 pb-1.5">
                  <PiShield className="h-3.5 w-3.5 text-[var(--action-primary)]" />
                  <span>02 / Emergency Contact & Fall Baseline</span>
                </div>

                <PhoneField
                  label="Phone Number"
                  name="phoneNumber"
                  value={form.phoneNumber}
                  onChange={onChange}
                  placeholder="Enter phone number"
                  defaultCountry="IN"
                  error={fieldErrors.phoneNumber}
                  required
                />

                <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2">
                  <Field
                    label="Emergency contact name"
                    name="emergencyContactName"
                    placeholder="Priya Nair"
                    value={form.emergencyContactName}
                    onChange={onChange}
                    error={fieldErrors.emergencyContactName}
                    required
                  />

                  <PhoneField
                    label="Emergency contact phone"
                    name="emergencyContactPhone"
                    value={form.emergencyContactPhone}
                    onChange={onChange}
                    placeholder="Emergency contact number"
                    defaultCountry="IN"
                    error={fieldErrors.emergencyContactPhone}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2">
                  <Field
                    label="Height (cm)"
                    name="height"
                    type="number"
                    placeholder="175"
                    value={form.height}
                    onChange={onChange}
                    error={fieldErrors.height}
                    required
                  />

                  <Field
                    label="Weight (kg)"
                    name="weight"
                    type="number"
                    placeholder="70"
                    value={form.weight}
                    onChange={onChange}
                    error={fieldErrors.weight}
                    required
                  />
                </div>

                <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setError("");
                      setStep(1);
                    }}
                    disabled={busy}
                    className="sm:w-auto sm:px-5"
                  >
                    <span className="inline-flex items-center justify-center gap-1.5">
                      <PiArrowLeft className="h-4 w-4" />
                      <span>Back</span>
                    </span>
                  </Button>

                  <Button type="submit" disabled={busy}>
                    {busy ? (
                      <span className="flex items-center justify-center gap-2">
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                        <span>Creating Safety Profile…</span>
                      </span>
                    ) : (
                      "Create Safety Profile"
                    )}
                  </Button>
                </div>
              </>
            )}
          </form>
        </CardContent>

        <CardFooter className="justify-center border-t border-slate-100 dark:border-slate-800/60 pt-4 text-center text-sm text-slate-500 dark:text-slate-400">
          <span>
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-semibold text-[var(--action-primary)] transition-colors hover:text-[var(--action-primary-hover)] underline underline-offset-4"
            >
              Sign in
            </Link>
          </span>
        </CardFooter>
      </Card>
    </AuthLayout>
  );
}
