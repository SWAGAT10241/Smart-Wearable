import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthLayout from "../components/auth/AuthLayout";
import AuthCard from "../components/auth/AuthCard";
import Field from "../components/auth/Field";
import Button from "../components/auth/Button";
import PhoneField from "../components/auth/PhoneField";
import { useAuth } from "../context/AuthContext";

export default function CompleteProfile() {
  const { completeProfile } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    phoneNumber: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    height: "",
    weight: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const onChange = (e) =>
    setForm((current) => ({ ...current, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      await completeProfile(form);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      wide
      headline="One last step to complete your safety net."
      description="Tell us who to alert and where to find you — TrailGuard uses this only when an emergency is detected."
    >
      <AuthCard>
        <form className="flex flex-col gap-5" onSubmit={onSubmit}>
          <header>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-accent)]">
              Almost there
            </p>
            <h2 className="mt-2 text-[26px] font-bold leading-tight tracking-[-0.02em] text-[var(--text-primary)]">
              Complete your safety profile
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-[var(--text-secondary)]">
              Google didn&apos;t share these details. We need them so
              TrailGuard knows who to alert if something goes wrong.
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

          <div className="grid gap-4 sm:grid-cols-2">
            <PhoneField
              label="Phone number"
              name="phoneNumber"
              placeholder="Enter phone number"
              value={form.phoneNumber}
              onChange={onChange}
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
            placeholder="Emergency contact number"
            value={form.emergencyContactPhone}
            onChange={onChange}
            defaultCountry="IN"
            required
          />

          <Button type="submit" disabled={busy}>
            {busy ? "Saving…" : "Save and continue"}
          </Button>
        </form>
      </AuthCard>
    </AuthLayout>
  );
}
