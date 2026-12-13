import { Link } from "react-router-dom";
import PublicPageLayout from "../components/common/PublicPageLayout";
import usePageMeta from "../hooks/usePageMeta";

export default function Pricing() {
  usePageMeta({
    title: "Pricing — TrailGuard",
    description: "TrailGuard operator registration is free in this open-source build; no card or checkout is required.",
    path: "/pricing",
  });

  return (
    <PublicPageLayout>
      {() => {
        const cardCls =
          "rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5";
        const bodyCls = "mt-2 text-sm text-[var(--text-secondary)]";

        return (
          <>
            <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)]">Pricing</h1>
            <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
              TrailGuard is an open-source research and emergency coordination platform. Operator accounts are free and do not require payment details.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <section className={cardCls}>
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">Operator account</h2>
                <p className="mt-2 text-3xl font-semibold tabular-nums text-[var(--text-primary)]">Free</p>
                <p className={bodyCls}>
                  Full access to the Rescue Web dashboard, WebSocket incident rooms, and ESP32-S3 Web Bluetooth pairing.
                </p>
                <Link
                  to="/register"
                  className="mt-4 inline-block text-sm font-medium text-[var(--action-primary)] hover:underline"
                >
                  Create account
                </Link>
              </section>
              <section className={cardCls}>
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">Wearable hardware</h2>
                <p className="mt-2 text-3xl font-semibold text-[var(--text-primary)]">Open BOM</p>
                <p className={bodyCls}>
                  Built on off-the-shelf ESP32-S3, MAX30100, MPU6050, NEO-6M GPS, and LoRa SX1278 modules. No hardware storefront is hosted here.
                </p>
              </section>
            </div>
          </>
        );
      }}
    </PublicPageLayout>
  );
}
