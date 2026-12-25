import { Link } from "react-router-dom";
import { TbArrowRight, TbCheck, TbCpu, TbShieldCheck } from "react-icons/tb";
import PublicPageLayout from "../components/common/PublicPageLayout";
import usePageMeta from "../hooks/usePageMeta";

const OPERATOR_FEATURES = [
  "Live Rescue Web dashboard & incident rooms",
  "Web Bluetooth pairing for ESP32-S3 wearables",
  "Role-scoped emergency sessions & TOTP 2FA",
];

const HARDWARE_MODULES = [
  "ESP32-S3 MCU",
  "MAX30100 SpO2/HR",
  "MPU6050 IMU",
  "NEO-6M GPS",
  "LoRa SX1278",
];

export default function Pricing() {
  usePageMeta({
    title: "Pricing — TrailGuard",
    description: "TrailGuard operator registration is free in this open-source build; no card or checkout is required.",
    path: "/pricing",
  });

  return (
    <PublicPageLayout>
      {() => (
        <>
          <header className="max-w-2xl">
            <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Pricing
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              TrailGuard is an open-source research and emergency coordination platform. Operator accounts are free and do not require payment details.
            </p>
          </header>

          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            <section className="flex flex-col rounded-[var(--radius-xl)] border border-[var(--border-success)] bg-[var(--surface-card)] p-6">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-success)] bg-[var(--surface-accent)] text-[var(--text-success)]">
                  <TbShieldCheck className="h-4.5 w-4.5" strokeWidth={1.85} />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[var(--text-primary)]">
                    Operator account
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    No credit card required
                  </p>
                </div>
              </div>

              <p className="mt-5 text-3xl font-semibold tabular-nums tracking-tight text-[var(--text-primary)]">
                Free
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Full access to the Rescue Web dashboard, WebSocket incident rooms, and ESP32-S3 Web Bluetooth pairing.
              </p>

              <ul className="mt-5 space-y-2.5 text-sm text-[var(--text-secondary)]">
                {OPERATOR_FEATURES.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <TbCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-success)]" strokeWidth={2.2} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 pt-1">
                <Link
                  to="/register"
                  className="inline-flex min-h-[var(--btn-height)] w-full items-center justify-center gap-2 rounded-[var(--btn-radius)] border-[1.5px] border-[var(--action-primary)] bg-[var(--action-primary)] px-5 py-2 text-sm font-bold text-[var(--text-on-action)] transition-colors hover:border-[var(--action-primary-hover)] hover:bg-[var(--action-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)] sm:w-auto"
                >
                  <span>Create account</span>
                  <TbArrowRight className="h-4 w-4" strokeWidth={2} />
                </Link>
              </div>
            </section>

            <section className="flex flex-col rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] p-6">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--text-secondary)]">
                  <TbCpu className="h-4.5 w-4.5" strokeWidth={1.85} />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[var(--text-primary)]">
                    Wearable hardware
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Build it yourself — no storefront
                  </p>
                </div>
              </div>

              <p className="mt-5 text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
                Open BOM
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Designed around off-the-shelf components so teams can source, flash, and audit their own devices directly.
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {HARDWARE_MODULES.map((mod) => (
                  <span
                    key={mod}
                    className="rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-elevated)] px-2.5 py-1 font-mono text-xs font-medium text-[var(--text-primary)]"
                  >
                    {mod}
                  </span>
                ))}
              </div>

              <div className="mt-6 pt-1">
                <Link
                  to="/docs"
                  className="inline-flex min-h-[var(--btn-height)] w-full items-center justify-center gap-2 rounded-[var(--btn-radius)] border-[1.5px] border-[var(--border-strong)] bg-transparent px-5 py-2 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--surface-canvas)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)] sm:w-auto"
                >
                  <span>Read hardware docs</span>
                  <TbArrowRight className="h-4 w-4" strokeWidth={2} />
                </Link>
              </div>
            </section>
          </div>
        </>
      )}
    </PublicPageLayout>
  );
}
