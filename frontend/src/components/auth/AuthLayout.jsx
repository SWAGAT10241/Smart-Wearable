import loginBackground from "../../assets/images/login-background.png";
import { LuHeartPulse } from "react-icons/lu";
import { FaPersonFalling, FaRegBell } from "react-icons/fa6";
import { IoLocationOutline } from "react-icons/io5";
import { BrandLogo } from "../BrandMark";

const FEATURES = [
  {
    icon: LuHeartPulse,
    title: "Live vitals on the trail",
    sub: "Continuous heart rate and blood oxygen monitoring.",
  },
  {
    icon: FaPersonFalling,
    title: "Automatic fall detection",
    sub: "Alerts your contacts the moment something goes wrong.",
  },
  {
    icon: IoLocationOutline,
    title: "GPS trail tracking",
    sub: "Share your live position and route with responders.",
  },
  {
    icon: FaRegBell,
    title: "Instant emergency alerts",
    sub: "One tap reaches the people who matter most.",
  },
];

export default function AuthLayout({
  headline,
  description = "Live vitals, fall detection, and GPS tracking for hikers — with instant alerts to the people who matter.",
  children,
  wide = false,
}) {
  return (
    <div className="relative min-h-screen bg-[var(--surface-canvas)] lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      {/* Brand / story panel */}
      <section className="relative isolate overflow-hidden bg-[#061B2D] text-white lg:flex lg:min-h-screen lg:flex-col lg:justify-between">
        <img
          src={loginBackground}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-70"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(180deg,rgba(4,22,36,0.94)_0%,rgba(5,32,52,0.86)_42%,rgba(7,45,70,0.58)_100%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_15%_10%,rgba(45,212,191,0.18),transparent_55%)]"
        />

        <div className="relative z-10 px-5 pb-8 pt-6 sm:px-10 lg:px-14 lg:pb-0 lg:pt-12 xl:px-20">
          <BrandLogo size={40} onDark />

          <div className="mt-7 lg:mt-20 lg:max-w-[560px]">
            <h1 className="text-balance text-[30px] font-bold leading-[1.08] tracking-[-0.03em] sm:text-[38px] lg:text-[52px] xl:text-[58px]">
              {headline}
            </h1>

            <p className="mt-4 max-w-[480px] text-pretty text-[15px] leading-7 text-slate-200 sm:text-base lg:mt-6">
              {description}
            </p>
          </div>

          <ul className="mt-10 hidden list-none flex-col gap-4 p-0 lg:flex">
            {FEATURES.map(({ icon: Icon, title, sub }) => (
              <li key={title} className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-teal-300/25 bg-teal-400/15 text-[19px] text-[#5EEAD4]">
                  <Icon aria-hidden="true" />
                </span>

                <div className="pt-0.5">
                  <p className="text-sm font-semibold text-white">{title}</p>
                  <p className="mt-0.5 text-[13px] leading-5 text-slate-300">
                    {sub}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <footer className="relative z-10 hidden items-center gap-2 px-14 pb-8 text-xs text-slate-300 lg:flex xl:px-20">
          <span>TrailGuard secures your adventures.</span>
          <span aria-hidden="true" className="text-slate-500">
            ·
          </span>
          <span>Stay safe. Explore more.</span>
        </footer>
      </section>

      {/* Form panel */}
      <main className="flex items-center justify-center px-4 py-8 sm:px-8 lg:min-h-screen lg:px-10 lg:py-12">
        <div className={`w-full ${wide ? "max-w-[560px]" : "max-w-[440px]"}`}>
          {children}

          <p className="mt-6 text-center text-xs leading-5 text-[var(--text-muted)] lg:hidden">
            TrailGuard secures your adventures. Stay safe. Explore more.
          </p>
        </div>
      </main>
    </div>
  );
}
