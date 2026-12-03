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
      {({ isDark }) => {
        const cardCls = `rounded-2xl border p-5 ${
          isDark ? "border-slate-800 bg-[#0c1017]" : "border-slate-200 bg-white"
        }`;
        const bodyCls = `mt-2 text-sm ${isDark ? "text-slate-300" : "text-slate-700"}`;

        return (
          <>
            <h1 className="text-3xl font-semibold tracking-tight">Pricing</h1>
            <p className={`mt-4 text-sm leading-relaxed ${isDark ? "text-slate-300" : "text-slate-700"}`}>
              TrailGuard is an open-source research and emergency coordination platform. Operator accounts are free and do not require payment details.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <section className={cardCls}>
                <h2 className="text-lg font-semibold">Operator account</h2>
                <p className="mt-2 text-3xl font-semibold tabular-nums">Free</p>
                <p className={bodyCls}>
                  Full access to the Rescue Web dashboard, WebSocket incident rooms, and ESP32-S3 Web Bluetooth pairing.
                </p>
                <Link
                  to="/register"
                  className={`mt-4 inline-block text-sm font-medium ${
                    isDark ? "text-cyan-400 hover:underline" : "text-cyan-700 hover:underline"
                  }`}
                >
                  Create account
                </Link>
              </section>
              <section className={cardCls}>
                <h2 className="text-lg font-semibold">Wearable hardware</h2>
                <p className="mt-2 text-3xl font-semibold">Open BOM</p>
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
