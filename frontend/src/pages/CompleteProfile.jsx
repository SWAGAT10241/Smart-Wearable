import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TbArrowRight, TbShieldCheck } from 'react-icons/tb';
import Field from "../components/auth/Field";
import Button from '../components/auth/Button';
import { useAuth } from '../context/AuthContext';
import PhoneField from "../components/auth/PhoneField";

export default function CompleteProfile() {
  const { completeProfile } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    phoneNumber: '', emergencyContactName: '', emergencyContactPhone: '', height: '', weight: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [completed, setCompleted] = useState(false);

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const filledCount = [
    form.phoneNumber,
    form.height,
    form.weight,
    form.emergencyContactName,
    form.emergencyContactPhone,
  ].filter((value) => String(value || '').trim().length > 0).length;
  const completionPct = Math.round((filledCount / 5) * 100);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await completeProfile({
        ...form,
        emergencyContactName: String(form.emergencyContactName || '').trim(),
      });
      setCompleted(true);
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setBusy(false);
    }
  };

  if (completed) {
    return (
      <div className="flex min-h-svh items-center justify-center px-5 py-10">
        <div className="tg-formcard tg-formcard--card text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-500/15 text-emerald-500">
            <TbShieldCheck className="h-6 w-6" strokeWidth={1.85} />
          </div>
          <span className="tg-badge-pill">SETUP COMPLETE · 100%</span>
          <h2 className="tg-formcard__title">Safety profile armed</h2>
          <p className="tg-formcard__sub">
            Emergency contact <strong className="text-[var(--color-text)]">{form.emergencyContactName}</strong> and your kinematic baseline ({form.height} cm · {form.weight} kg) are saved for SOS dispatch.
          </p>

          <div className="my-4 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-border)]">
            <div className="h-full w-full rounded-full bg-emerald-500" />
          </div>

          <Button type="button" onClick={() => navigate('/dashboard')}>
            <span className="inline-flex items-center justify-center gap-2">
              <span>Open Live Dashboard</span>
              <TbArrowRight className="h-4 w-4" strokeWidth={1.85} />
            </span>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-svh items-center justify-center px-5 py-10">
      <form className="tg-formcard tg-formcard--card" onSubmit={onSubmit}>
        <div className="flex items-center justify-between gap-2">
          <span className="tg-badge-pill">ONE LAST STEP</span>
          <span className="font-mono text-xs font-semibold text-[var(--color-text-muted)]">
            {filledCount}/5 ready ({completionPct}%)
          </span>
        </div>

        {/* Goal-Gradient Progress Meter */}
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-border)]">
          <div
            className="h-full rounded-full bg-[var(--action-primary)] transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{ width: `${Math.max(8, completionPct)}%` }}
          />
        </div>

        <h2 className="tg-formcard__title">Finish setting up your safety profile</h2>
        <p className="tg-formcard__sub">
          Google didn&apos;t share this with us — we need it so TrailGuard knows who to alert, and where, if something goes wrong.
        </p>

        {error && <div className="tg-formcard__error">{error}</div>}

        <div className="mt-2 space-y-1">
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
            1. Biometrics &amp; Operator Line
          </p>
          <div className="tg-formcard__row">
            <PhoneField label="Phone number" name="phoneNumber" placeholder="Enter phone number" value={form.phoneNumber} onChange={onChange} defaultCountry="IN" autoComplete="tel" required />
            <Field label="Height (cm)" name="height" type="number" placeholder="175" value={form.height} onChange={onChange} autoComplete="off" required />
          </div>
          <Field label="Weight (kg)" name="weight" type="number" placeholder="70" value={form.weight} onChange={onChange} autoComplete="off" required />
        </div>

        <div className="mt-3 space-y-1 border-t border-[var(--color-border)] pt-3">
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
            2. Emergency Response Contact
          </p>
          <Field label="Emergency contact name" name="emergencyContactName" placeholder="Priya Nair" value={form.emergencyContactName} onChange={onChange} autoComplete="off" required />
          <PhoneField label="Emergency contact phone" name="emergencyContactPhone" placeholder="Emergency contact number" value={form.emergencyContactPhone} onChange={onChange} defaultCountry="IN" autoComplete="off" required />
        </div>

        <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Complete profile & continue'}</Button>
      </form>
    </div>
  );
}
