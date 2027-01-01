import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import { prefetchRoute } from "../utils/prefetch";
import InstallAppButton from "../components/common/InstallAppButton";
import Motion3DCard from "../components/ui/Motion3DCard";
import loginBg from "../assets/images/login-background.webp";
import sarHelicopterImg from "../assets/images/sar-helicopter.webp";
import {
  PiArrowRight,
  PiBroadcast,
  PiCaretDown,
  PiCompass,
  PiCpu,
  PiGauge,
  PiHeartbeat,
  PiList,
  PiLock,
  PiMoon,
  PiShieldCheck,
  PiStack,
  PiSun,
  PiX,
} from "react-icons/pi";

/* =========================================================================
   1B. HERO INTERACTIVE TELEMETRY CONSOLE
   ========================================================================= */
function HeroTelemetryConsole({ isDark = true }) {
  const [activeTab, setActiveTab] = useState("vitals"); // "vitals" | "kinematics" | "mesh"
  const [pulse, setPulse] = useState(74);

  // Subtle real-time heartbeat oscillation (72-76 bpm)
  useEffect(() => {
    const interval = setInterval(() => {
      setPulse(72 + Math.floor(Math.sin(Date.now() / 1500) * 4));
    }, 1200);
    return () => clearInterval(interval);
  }, []);

  return (
    <Motion3DCard maxTilt={8} scale={1.015}>
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-5 sm:p-6 text-[var(--text-primary)] shadow-[var(--shadow-card-lg)] transition-[color,background-color,border-color,opacity,transform,box-shadow] duration-300">
      {/* Console Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-default)] pb-3.5 text-xs">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          <span className="font-semibold tracking-wide">
            ESP32-S3 Console
          </span>
          <span className="rounded-[var(--radius-xs)] border border-[var(--border-default)] bg-[var(--surface-elevated)] px-1.5 py-0.5 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Simulated Preview
          </span>
        </div>
        <div className="flex items-center gap-1.5 font-mono text-xs text-[var(--text-muted)]">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          <span>Ed25519 Verified</span>
          <span>·</span>
          <span>868 MHz Mesh</span>
        </div>
      </div>

      {/* Interactive Tabs */}
      <div className="mt-3.5 flex items-center gap-1.5 rounded-[var(--btn-radius)] border border-[var(--border-default)] bg-[var(--surface-elevated)] p-1 text-xs font-mono">
        {[
          { id: "vitals", label: "Vitals & PPG", mdLabel: "Vitals", short: "VITALS", icon: PiHeartbeat },
          { id: "kinematics", label: "Kinematics", mdLabel: "Motion", short: "MOTION", icon: PiGauge },
          { id: "mesh", label: "LoRa Mesh", mdLabel: "LoRa", short: "MESH", icon: PiBroadcast },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-w-0 flex-1 flex items-center justify-center gap-1.5 whitespace-nowrap border py-1.5 px-1.5 xl:px-2 rounded-[var(--radius-sm)] transition-colors cursor-pointer text-xs xl:text-xs font-medium ${
                isActive
                  ? isDark
                    ? "bg-teal-500/15 text-teal-300 border-teal-500/35 font-semibold shadow-xs"
                    : "bg-[var(--surface-card)] text-teal-700 border-[var(--border-default)] font-semibold shadow-xs"
                  : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)]/60"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:hidden">{tab.short}</span>
              <span className="hidden sm:inline xl:hidden">{tab.mdLabel}</span>
              <span className="hidden xl:inline">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Vitals & PPG */}
      {activeTab === "vitals" && (
        <div className="mt-4 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
                GNSS Position Lock
              </div>
              <div
                className={`text-sm font-semibold mt-0.5 ${
                  isDark ? "text-white" : "text-slate-900"
                }`}
              >
                Sector IV (Mont Blanc Ridge)
              </div>
              <div className="font-mono text-xs text-slate-400 mt-0.5 tabular-nums">
                45.8326° N, 6.8652° E
              </div>
            </div>

            <div className="text-right">
              <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Altitude
              </div>
              <div className="text-xl font-bold font-mono text-emerald-500 dark:text-emerald-400 tabular-nums">
                2,840 m
              </div>
              <div className="font-mono text-xs text-slate-400 tabular-nums">
                Baro: 712 hPa
              </div>
            </div>
          </div>

          <div
            className={`rounded-xl border p-3.5 ${
              isDark ? "border-slate-800 bg-slate-900/60" : "border-slate-200 bg-slate-50"
            }`}
          >
            <div className="flex items-center justify-between font-mono text-xs mb-2">
              <span className="text-slate-400 flex items-center gap-1.5">
                <PiHeartbeat className="h-3.5 w-3.5 text-emerald-400" />
                <span className={`font-medium ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                  MAX30100 Optical PPG
                </span>
              </span>
              <span className="text-emerald-500 dark:text-emerald-400 font-bold tabular-nums">
                {pulse} BPM · 99% SpO2
              </span>
            </div>

            {/* PPG Pulse Waveform */}
            <div className="relative h-10 w-full overflow-hidden">
              <svg className="h-full w-full" viewBox="0 0 200 40" preserveAspectRatio="none">
                <path
                  d="M0,20 L30,20 L40,8 L50,32 L60,18 L70,20 L110,20 L120,5 L130,35 L140,15 L150,20 L200,20"
                  fill="none"
                  stroke="var(--action-primary)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="40"
                  stroke="oklch(0.76 0.16 155)"
                  strokeWidth="2"
                  className="animate-oscilloscope-beam"
                />
              </svg>
            </div>
          </div>

          <div
            className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 font-mono text-xs ${
              isDark ? "border-slate-800 bg-slate-900/40" : "border-slate-200 bg-slate-50"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-cyan-400" />
              <span className="text-slate-400">SAR Basecamp HQ Link:</span>
            </div>
            <span className="text-cyan-600 dark:text-cyan-400 font-semibold tabular-nums">
              11.4 km · -68 dBm (Strong)
            </span>
          </div>
        </div>
      )}

      {/* Tab 2: Kinematic Engine */}
      {activeTab === "kinematics" && (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div
              className={`rounded-xl border p-3 ${
                isDark ? "border-slate-800 bg-slate-900/60" : "border-slate-200 bg-slate-50"
              }`}
            >
              <div className="text-xs font-mono text-slate-400 uppercase">Current Force (G)</div>
              <div className="text-xl font-bold font-mono text-teal-600 dark:text-teal-400 mt-1 tabular-nums">
                0.98 G
              </div>
              <div className="text-xs text-emerald-500 mt-0.5">● Nominal Gravity Vector</div>
            </div>
            <div
              className={`rounded-xl border p-3 ${
                isDark ? "border-slate-800 bg-slate-900/60" : "border-slate-200 bg-slate-50"
              }`}
            >
              <div className="text-xs font-mono text-slate-400 uppercase">Impact Threshold</div>
              <div className="text-xl font-bold font-mono text-amber-400 mt-1 tabular-nums">
                &gt; 3.0 G
              </div>
              <div className="text-xs text-slate-400 mt-0.5">Emergency Fall Threshold</div>
            </div>
          </div>

          <div
            className={`rounded-xl border p-3.5 font-mono text-xs ${
              isDark ? "border-slate-800 bg-slate-900/40" : "border-slate-200 bg-slate-50"
            }`}
          >
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1.5">
              <span>MPU-6050 6-Axis DMP</span>
              <span className="text-emerald-500 font-semibold">200 Hz Sampling</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs mt-2">
              <div
                className={`rounded border p-1.5 ${
                  isDark ? "border-slate-700/50" : "border-slate-200 bg-white"
                }`}
              >
                <div className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"}`}>ACCEL X</div>
                <div className={`font-bold tabular-nums ${isDark ? "text-slate-200" : "text-slate-900"}`}>+0.04g</div>
              </div>
              <div
                className={`rounded border p-1.5 ${
                  isDark ? "border-slate-700/50" : "border-slate-200 bg-white"
                }`}
              >
                <div className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"}`}>ACCEL Y</div>
                <div className={`font-bold tabular-nums ${isDark ? "text-slate-200" : "text-slate-900"}`}>-0.12g</div>
              </div>
              <div
                className={`rounded border p-1.5 ${
                  isDark ? "border-slate-700/50" : "border-slate-200 bg-white"
                }`}
              >
                <div className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"}`}>ACCEL Z</div>
                <div className={`font-bold tabular-nums ${isDark ? "text-slate-200" : "text-slate-900"}`}>+0.98g</div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-slate-400 px-1">
            <span>Autonomous Fall Lock:</span>
            <span className="text-emerald-500 font-semibold">Armed · 30s Reversal Window</span>
          </div>
        </div>
      )}

      {/* Tab 3: LoRa 15km Mesh Link */}
      {activeTab === "mesh" && (
        <div className="mt-4 space-y-4">
          <div
            className={`rounded-xl border p-3.5 ${
              isDark ? "border-slate-800 bg-slate-900/60" : "border-slate-200 bg-slate-50"
            }`}
          >
            <div className="flex items-center justify-between text-xs font-mono mb-2">
              <span className="text-slate-400">SX1278 Sub-GHz Transceiver</span>
              <span className="text-cyan-400 font-semibold">+20 dBm (100mW)</span>
            </div>
            <div className="space-y-2 text-xs">
              <div className={`flex justify-between items-center ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                <span className={isDark ? "text-slate-400" : "text-slate-600"}>Hop 1: Mont Blanc Ridge Relay</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">4.8 km · SNR +8.2 dB</span>
              </div>
              <div className={`flex justify-between items-center ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                <span className={isDark ? "text-slate-400" : "text-slate-600"}>Hop 2: Alpine Valley Gateway</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">6.6 km · SNR +5.4 dB</span>
              </div>
              <div
                className={`flex justify-between items-center border-t pt-1.5 ${
                  isDark ? "border-slate-800 text-slate-300" : "border-slate-200 text-slate-700"
                }`}
              >
                <span className={isDark ? "text-slate-400" : "text-slate-600"}>Total Mesh Reach:</span>
                <span className={`font-mono font-bold tabular-nums ${isDark ? "text-white" : "text-slate-900"}`}>
                  11.4 km to Basecamp
                </span>
              </div>
            </div>
          </div>

          <div
            className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 font-mono text-xs ${
              isDark ? "border-slate-800 bg-slate-900/40" : "border-slate-200 bg-slate-50"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span className="text-slate-400">Cellular / Cloud Need:</span>
            </div>
            <span className="text-emerald-400 font-semibold">0% (Completely Off-Grid)</span>
          </div>
        </div>
      )}
      </div>
    </Motion3DCard>
  );
}

/* =========================================================================
   1C. HOW IT WORKS 3-STEP VISUAL TIMELINE SECTION
   ========================================================================= */
function HowItWorksSection() {
  const steps = [
    {
      number: "01",
      title: "Pair over Bluetooth",
      description:
        "Connect your band to your phone in half a second with built-in Ed25519 keys.",
      specTag: "Ed25519 · Offline Pair",
      icon: PiShieldCheck,
    },
    {
      number: "02",
      title: "Watch locally on-device",
      description:
        "Motion and pulse stay on your device in a rolling 7-day buffer—never streamed to the cloud.",
      specTag: "7-Day Local Buffer",
      icon: PiHeartbeat,
    },
    {
      number: "03",
      title: "Alert rescue off-grid",
      description:
        "Hard falls (>3.0g) or manual SOS send your GPS location up to 15 km over LoRa radio.",
      specTag: "15 km LoRa Mesh",
      icon: PiBroadcast,
    },
  ];

  return (
    <section
      id="how-it-works"
      className="relative z-10 border-b border-[var(--border-default)] bg-[var(--surface-elevated)]/45 px-4 py-16 sm:px-6 sm:py-20 lg:px-8 transition-colors duration-300"
    >
      <div className="mx-auto max-w-7xl">
        {/* Section Heading */}
        <div className="max-w-xl">
          <div className="flex items-center gap-2 font-mono text-xs text-teal-600 dark:text-teal-400 font-semibold uppercase tracking-wider">
            <PiShieldCheck className="h-4 w-4" />
            <span>Workflow</span>
          </div>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            How TrailGuard protects you in 3 steps
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            Pair once, keep telemetry on-device, and alert rescuers only if something goes wrong.
          </p>
        </div>

        {/* 3-Step Timeline Grid */}
        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <Motion3DCard key={step.number} maxTilt={9} scale={1.02}>
                <div className="h-full group relative rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-6 text-[var(--text-primary)] shadow-[var(--shadow-card)] transition-[color,background-color,border-color,opacity,transform,box-shadow] duration-300 hover:border-teal-500/40">
                  {/* Step Pill & Icon */}
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-2xl font-black text-teal-600 dark:text-teal-400">
                      {step.number}
                    </span>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--surface-elevated)] text-teal-600 dark:text-teal-400">
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>

                  {/* Title */}
                  <h3 className="mt-4 text-base font-bold tracking-tight text-[var(--text-primary)]">
                    {step.title}
                  </h3>

                  {/* Description */}
                  <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {step.description}
                  </p>

                  {/* Bottom Technical Spec Pill */}
                  <div className="mt-4 flex items-center justify-between border-t border-[var(--border-default)] pt-3 text-xs font-mono text-[var(--text-muted)]">
                    <span className="text-xs">Spec:</span>
                    <span className="rounded-md border border-teal-500/30 bg-teal-500/10 px-2 py-0.5 text-xs font-semibold text-teal-700 dark:text-teal-300">
                      {step.specTag}
                    </span>
                  </div>
                </div>
              </Motion3DCard>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* =========================================================================
   6. 21ST.DEV INTERACTIVE BENTO GRID (WITH DYNAMIC SENSOR VISUALIZERS)
   ========================================================================= */
function InteractiveBentoGrid() {
  const cardCls = "border-[var(--border-default)] bg-[var(--surface-card)] shadow-[var(--shadow-card)]";
  const headerBorder = "border-[var(--border-default)]";
  const titleCls = "text-[var(--text-primary)]";
  const descCls = "text-[var(--text-secondary)]";
  const statBoxCls = "border-[var(--border-default)] bg-[var(--surface-elevated)]";

  return (
    <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-5">
      {/* Featured Bento 1: Optical PPG Pulse Vitals */}
      <div className={`md:col-span-2 rounded-3xl border p-6 sm:p-7 transition-[color,background-color,border-color,opacity,transform,box-shadow] duration-300 hover:border-cyan-500/40 ${cardCls}`}>
        <div className={`flex items-center justify-between font-mono text-xs text-emerald-600 dark:text-emerald-400 border-b pb-3 ${headerBorder}`}>
          <span className="flex items-center gap-1.5">
            <PiHeartbeat className="h-4 w-4" />
            <span>MAX30100 Optical Biosensor</span>
          </span>
          <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5">
            Realtime 100Hz
          </span>
        </div>
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
          <div>
            <div className={`text-xl font-semibold tracking-tight ${titleCls}`}>
              Heart Rate &amp; Blood Oxygen
            </div>
            <p className={`mt-2 text-xs leading-relaxed ${descCls}`}>
              Optical PPG tracks pulse and SpO2 on your wrist to catch sudden fatigue or hypoxia early.
            </p>
          </div>
          <div className={`rounded-lg border p-4 ${statBoxCls}`}>
            <div className="flex items-center justify-between font-mono text-xs mb-2">
              <span className={descCls}>Optical Waveform</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-bold">74 BPM · 99% SpO2</span>
            </div>
            <div className="relative h-14 w-full overflow-hidden">
              <svg className="h-full w-full" viewBox="0 0 200 40" preserveAspectRatio="none">
                <path
                  d="M0,20 L30,20 L40,8 L50,32 L60,18 L70,20 L110,20 L120,5 L130,35 L140,15 L150,20 L200,20"
                  fill="none"
                  stroke="var(--action-primary)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="40"
                  stroke="oklch(0.76 0.16 155)"
                  strokeWidth="2"
                  className="animate-oscilloscope-beam"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Featured Bento 2: LoRa SX1278 Sub-GHz Radio */}
      <div className={`rounded-3xl border p-6 sm:p-7 transition-[color,background-color,border-color,opacity,transform,box-shadow] duration-300 hover:border-blue-500/40 ${cardCls}`}>
        <div className={`flex items-center justify-between font-mono text-xs text-blue-600 dark:text-blue-400 border-b pb-3 ${headerBorder}`}>
          <span className="flex items-center gap-1.5">
            <PiBroadcast className="h-4 w-4" />
            <span>SX1278 Transceiver</span>
          </span>
          <span className="rounded-full bg-blue-500/15 border border-blue-500/30 px-2.5 py-0.5">
            15 km LOS
          </span>
        </div>
        <div className="mt-4">
          <div className={`text-lg font-semibold tracking-tight ${titleCls}`}>
            Long-Range Radio
          </div>
          <p className={`mt-2 text-xs leading-relaxed ${descCls}`}>
            Sends alerts on 868MHz LoRa through dense forest and ridges with zero cellular plan.
          </p>
          <div className={`mt-4 flex items-center justify-between rounded-xl border p-3 font-mono text-xs ${statBoxCls}`}>
            <span className={descCls}>Sensitivity:</span>
            <span className="text-cyan-700 dark:text-cyan-300 font-bold">-148 dBm</span>
          </div>
        </div>
      </div>

      {/* Bento 3: MPU6050 6-DoF Kinematics */}
      <div className={`rounded-3xl border p-6 sm:p-7 transition-[color,background-color,border-color,opacity,transform,box-shadow] duration-300 hover:border-cyan-500/40 ${cardCls}`}>
        <div className={`flex items-center justify-between font-mono text-xs text-cyan-700 dark:text-cyan-400 border-b pb-3 ${headerBorder}`}>
          <span className="flex items-center gap-1.5">
            <PiGauge className="h-4 w-4" />
            <span>MPU6050 Motion</span>
          </span>
          <span className="rounded-full bg-cyan-500/15 border border-cyan-500/30 px-2.5 py-0.5">
            ±16g Range
          </span>
        </div>
        <div className="mt-4">
          <div className={`text-lg font-semibold tracking-tight ${titleCls}`}>
            Fall Detection
          </div>
          <p className={`mt-2 text-xs leading-relaxed ${descCls}`}>
            Watches freefall (&lt;0.2g), hard impact (&gt;3.0g), and stillness to ignore simple stumbles.
          </p>
          <div className={`mt-4 flex items-center justify-between rounded-xl border p-3 font-mono text-xs ${statBoxCls}`}>
            <span className={descCls}>Current Shock:</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-bold">0.98g Nominal</span>
          </div>
        </div>
      </div>

      {/* Bento 4: NEO-6M Multi-GNSS Satellite */}
      <div className={`rounded-3xl border p-6 sm:p-7 transition-[color,background-color,border-color,opacity,transform,box-shadow] duration-300 hover:border-amber-500/40 ${cardCls}`}>
        <div className={`flex items-center justify-between font-mono text-xs text-amber-600 dark:text-amber-400 border-b pb-3 ${headerBorder}`}>
          <span className="flex items-center gap-1.5">
            <PiCompass className="h-4 w-4" />
            <span>NEO-6M GNSS</span>
          </span>
          <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5">
            50 Channel
          </span>
        </div>
        <div className="mt-4">
          <div className={`text-lg font-semibold tracking-tight ${titleCls}`}>
            Satellite GPS Fix
          </div>
          <p className={`mt-2 text-xs leading-relaxed ${descCls}`}>
            Keeps 2.5m location accuracy even inside deep canyons or under heavy tree cover.
          </p>
          <div className={`mt-4 flex items-center justify-between rounded-xl border p-3 font-mono text-xs ${statBoxCls}`}>
            <span className={descCls}>Satellites Tracked:</span>
            <span className="text-amber-700 dark:text-amber-300 font-bold">12 Locked</span>
          </div>
        </div>
      </div>

      {/* Bento 5: ESP32-S3 Compute & Cryptography */}
      <div className={`rounded-3xl border p-6 sm:p-7 transition-[color,background-color,border-color,opacity,transform,box-shadow] duration-300 hover:border-rose-500/40 ${cardCls}`}>
        <div className={`flex items-center justify-between font-mono text-xs text-rose-600 dark:text-rose-400 border-b pb-3 ${headerBorder}`}>
          <span className="flex items-center gap-1.5">
            <PiStack className="h-4 w-4" />
            <span>ESP32-S3 Core</span>
          </span>
          <span className="rounded-full bg-rose-500/15 border border-rose-500/30 px-2.5 py-0.5">
            240MHz
          </span>
        </div>
        <div className="mt-4">
          <div className={`text-lg font-semibold tracking-tight ${titleCls}`}>
            Encrypted On-Device Storage
          </div>
          <p className={`mt-2 text-xs leading-relaxed ${descCls}`}>
            Signs distress packets with Ed25519 keys and keeps everyday vitals out of the cloud.
          </p>
          <div className={`mt-4 flex items-center justify-between rounded-xl border p-3 font-mono text-xs ${statBoxCls}`}>
            <span className={descCls}>Crypto Engine:</span>
            <span className="text-rose-700 dark:text-rose-300 font-bold">AES-256-GCM</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   7. TACTICAL RADAR TERMINAL & RESCUE SIMULATOR (WITH ROTATING RADAR SWEEP)
   ========================================================================= */
function TacticalRadarTerminal({ isDark = true }) {
  const [simMode, setSimMode] = useState("normal"); // 'normal' | 'impact' | 'sos'
  const [simTimer, setSimTimer] = useState(30);

  useEffect(() => {
    let timer;
    if (simMode === "impact") {
      setSimTimer(30);
      timer = setInterval(() => {
        setSimTimer((prev) => {
          if (prev <= 1) {
            setSimMode("sos");
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [simMode]);

  return (
    <div className="rounded-3xl border border-[var(--border-default)] bg-[var(--surface-card)] p-6 sm:p-8 shadow-[var(--shadow-card-lg)] transition-[color,background-color,border-color,opacity,transform,box-shadow] duration-300">
      {/* Simulation Stage Pills */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-default)] pb-5 font-mono text-xs">
        <div className="flex items-center gap-2">
          <span className="font-medium text-[var(--text-secondary)]">Incident Stage:</span>
          <span
            className={`rounded-full border px-3 py-1 font-semibold text-xs ${
              simMode === "normal"
                ? isDark
                  ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                  : "bg-emerald-50 text-emerald-800 border-emerald-300"
                : simMode === "impact"
                ? isDark
                  ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
                  : "bg-amber-50 text-amber-900 border-amber-300"
                : isDark
                ? "bg-rose-500/15 text-rose-400 border-rose-500/30"
                : "bg-rose-50 text-rose-800 border-rose-300"
            }`}
          >
            {simMode === "normal" && "Nominal Patrol"}
            {simMode === "impact" && `Fall Impact Detected (${simTimer}s Countdown)`}
            {simMode === "sos" && "Emergency SOS Broadcasting"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSimMode("normal")}
            className={`rounded-[var(--btn-radius)] border-[1.5px] px-3.5 py-1.5 font-semibold transition-colors duration-120 cursor-pointer text-xs ${
              simMode === "normal"
                ? "border-[var(--action-primary)] bg-[var(--action-primary)] text-[var(--text-on-action)]"
                : "border-[var(--border-strong)] bg-transparent text-[var(--text-primary)] hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--surface-canvas)]"
            }`}
          >
            Nominal
          </button>
          <button
            type="button"
            onClick={() => setSimMode("impact")}
            className={`rounded-[var(--btn-radius)] border-[1.5px] px-3.5 py-1.5 font-semibold transition-colors duration-120 cursor-pointer text-xs ${
              simMode === "impact"
                ? "border-amber-500 bg-amber-500 text-slate-950"
                : "border-[var(--border-strong)] bg-transparent text-[var(--text-primary)] hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--surface-canvas)]"
            }`}
          >
            Simulate Fall
          </button>
          <button
            type="button"
            onClick={() => setSimMode("sos")}
            className={`rounded-[var(--btn-radius)] border-[1.5px] px-3.5 py-1.5 font-semibold transition-colors duration-120 cursor-pointer text-xs ${
              simMode === "sos"
                ? "border-[var(--action-destructive)] bg-[var(--action-destructive)] text-white"
                : "border-[var(--border-strong)] bg-transparent text-[var(--text-primary)] hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--surface-canvas)]"
            }`}
          >
            Emergency SOS
          </button>
        </div>
      </div>

      {/* Main Cockpit Grid */}
      <div className="mt-8 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        {/* Left Telemetry Console */}
        <div className="lg:col-span-6 space-y-5">
          {simMode === "normal" && (
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span className={`font-mono text-xs font-semibold ${isDark ? "text-emerald-400" : "text-emerald-700"}`}>
                  All Sensors Nominal · Local Buffer Secure
                </span>
              </div>
              <p className={`mt-2.5 text-sm leading-relaxed ${isDark ? "text-slate-300" : "text-slate-600"}`}>
                Vitals and location stay saved locally in SQLite. Nothing goes over the radio unless you trigger an emergency.
              </p>

              <div className="mt-6 grid grid-cols-3 gap-3 font-mono text-xs">
                <div className={`rounded-xl border p-3.5 ${isDark ? "border-slate-800/80 bg-slate-950/40" : "border-slate-200 bg-slate-50"}`}>
                  <div className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"}`}>HEART RATE</div>
                  <div className={`mt-1 text-xl font-bold ${isDark ? "text-emerald-400" : "text-emerald-700"}`}>74 BPM</div>
                  <div className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"}`}>Optical PPG</div>
                </div>

                <div className={`rounded-xl border p-3.5 ${isDark ? "border-slate-800/80 bg-slate-950/40" : "border-slate-200 bg-slate-50"}`}>
                  <div className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"}`}>BLOOD SPO2</div>
                  <div className={`mt-1 text-xl font-bold ${isDark ? "text-cyan-400" : "text-cyan-700"}`}>99%</div>
                  <div className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"}`}>Steady</div>
                </div>

                <div className={`rounded-xl border p-3.5 ${isDark ? "border-slate-800/80 bg-slate-950/40" : "border-slate-200 bg-slate-50"}`}>
                  <div className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"}`}>KINEMATICS</div>
                  <div className={`mt-1 text-xl font-bold ${isDark ? "text-blue-400" : "text-blue-700"}`}>0.98g</div>
                  <div className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"}`}>Rest Posture</div>
                </div>
              </div>
            </div>
          )}

          {simMode === "impact" && (
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-2.5 w-2.5 rounded-full bg-amber-500" />
                <span className={`font-mono text-xs font-semibold ${isDark ? "text-amber-400" : "text-amber-800"}`}>
                  3.84g Impact Shock · 30-Second Cancel Window
                </span>
              </div>
              <p className={`mt-2.5 text-sm leading-relaxed ${isDark ? "text-slate-300" : "text-slate-600"}`}>
                Detected impact above 3.0g followed by stillness. Your wrist vibrates so you can cancel if you are fine.
              </p>

              <div className={`mt-5 rounded-lg border p-4 ${
                isDark ? "border-amber-500/30 bg-amber-950/15" : "border-amber-300 bg-amber-50"
              }`}>
                <div className={`flex items-center justify-between font-mono text-xs ${
                  isDark ? "text-amber-300" : "text-amber-900"
                }`}>
                  <span>Haptic Cancel Timer:</span>
                  <span className={`text-lg font-bold ${isDark ? "text-amber-400" : "text-amber-800"}`}>{simTimer}s</span>
                </div>
                <div className={`mt-2.5 w-full rounded-full h-1.5 overflow-hidden ${
                  isDark ? "bg-slate-800/60" : "bg-amber-200"
                }`}>
                  <div
                    className="bg-amber-500 h-full transition-[color,background-color,border-color,opacity,transform,box-shadow] duration-1000 ease-linear"
                    style={{ width: `${(simTimer / 30) * 100}%` }}
                  />
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2.5 font-mono text-xs">
                  <button
                    type="button"
                    onClick={() => setSimMode("normal")}
                    className={`rounded-[var(--btn-radius)] border-[1.5px] bg-transparent px-4 py-1.5 font-semibold transition-colors cursor-pointer ${
                      isDark
                        ? "border-emerald-500 text-emerald-400 hover:bg-emerald-500 hover:text-slate-950"
                        : "border-emerald-700 text-emerald-800 hover:bg-emerald-700 hover:text-white"
                    }`}
                  >
                    I&apos;m Okay (Cancel)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimMode("sos")}
                    className={`rounded-[var(--btn-radius)] border-[1.5px] border-rose-600 bg-rose-600 px-4 py-1.5 font-semibold text-white hover:bg-transparent transition-colors cursor-pointer ${
                      isDark ? "hover:text-rose-400" : "hover:text-rose-700"
                    }`}
                  >
                    Dispatch Now
                  </button>
                </div>
              </div>
            </div>
          )}

          {simMode === "sos" && (
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-2.5 w-2.5 rounded-full bg-rose-500" />
                <span className={`font-mono text-xs font-semibold ${isDark ? "text-rose-400" : "text-rose-700"}`}>
                  Emergency Beacon Active · LoRa Mesh Broadcasting
                </span>
              </div>
              <p className={`mt-2.5 text-sm leading-relaxed ${isDark ? "text-slate-300" : "text-slate-600"}`}>
                Sent your signed alert, GPS fix, and last 6 hours of vitals to rescuers.
              </p>

              <div className="mt-5 space-y-2 font-mono text-xs">
                <div className={`flex items-center justify-between rounded-lg border px-3 py-2 ${
                  isDark ? "border-rose-500/20 bg-rose-950/20 text-rose-300" : "border-rose-300 bg-rose-50 text-rose-900"
                }`}>
                  <span>Coordinates:</span>
                  <span className="font-medium">45.8326° N, 6.8652° E</span>
                </div>
                <div className={`flex items-center justify-between rounded-lg border px-3 py-2 ${
                  isDark ? "border-rose-500/20 bg-rose-950/20 text-rose-300" : "border-rose-300 bg-rose-50 text-rose-900"
                }`}>
                  <span>Authentication:</span>
                  <span className="font-medium">Ed25519 Signature Verified</span>
                </div>
              </div>

              <div className="mt-5">
                <Link
                  to="/dashboard"
                  className={`inline-flex items-center gap-2 rounded-[var(--btn-radius)] border-[1.5px] border-rose-600 bg-rose-600 hover:bg-transparent px-5 py-2 font-mono text-xs font-semibold text-white transition-colors ${
                    isDark ? "hover:text-rose-400" : "hover:text-rose-700"
                  }`}
                >
                  <span>Open Rescue Dashboard</span>
                  <PiArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Right Tactical 360° Circular Radar Terminal */}
        <div className="lg:col-span-6 flex justify-center">
          <div
            className={`relative flex h-72 w-72 sm:h-80 sm:w-80 items-center justify-center rounded-full border shadow-xl overflow-hidden ${
              simMode === "normal"
                ? "border-emerald-500/30 bg-slate-950/90"
                : simMode === "impact"
                ? "border-amber-500/50 bg-slate-950/90 shadow-[0_0_24px_oklch(0.72_0.18_65/0.22)]"
                : "border-rose-500/60 bg-slate-950/90 shadow-[0_0_28px_oklch(0.62_0.24_20/0.25)]"
            }`}
          >
            {/* Concentric Distance Rings */}
            <div className="absolute h-[85%] w-[85%] rounded-full border border-dashed border-emerald-500/15" />
            <div className="absolute h-[60%] w-[60%] rounded-full border border-emerald-500/20" />
            <div className="absolute h-[35%] w-[35%] rounded-full border border-emerald-500/25" />

            {/* Radar Crosshairs */}
            <div className="absolute inset-x-0 h-[1px] bg-emerald-500/15" />
            <div className="absolute inset-y-0 w-[1px] bg-emerald-500/15" />

            {/* Wearable Node (Center) */}
            <div className="relative z-20 flex flex-col items-center">
              <span className="relative flex h-3.5 w-3.5">
                <span
                  className={`relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-white ${
                    simMode === "normal"
                      ? "bg-emerald-500"
                      : simMode === "impact"
                      ? "bg-amber-400"
                      : "bg-rose-500"
                  }`}
                />
              </span>
              <span className="mt-1 font-mono text-xs text-white bg-slate-900/90 px-1.5 py-0.5 rounded border border-white/10">
                Hiker_01
              </span>
            </div>

            {/* Drone Relay Node */}
            <div className="absolute top-14 right-16 z-10 flex flex-col items-center font-mono text-xs text-cyan-300">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
              <span className="bg-slate-900/80 px-1 rounded mt-0.5">Ridge_Relay</span>
            </div>

            {/* SAR Basecamp Node */}
            <div className="absolute bottom-14 left-16 z-10 flex flex-col items-center font-mono text-xs text-blue-300">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
              <span className="bg-slate-900/80 px-1 rounded mt-0.5">Basecamp_HQ</span>
            </div>

            <span className="absolute top-2.5 font-mono text-xs text-emerald-500/50">15 km Range</span>
            <span className="absolute bottom-2.5 font-mono text-xs text-emerald-500/50">LoRa Mesh</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   8.7. SAR MOUNTAIN EXTRACTION & AIRBORNE RAPID RESPONSE SECTION
   ========================================================================= */
function SarAirborneExtractionSection() {
  return (
    <section
      id="sar-extraction"
      className="relative z-10 border-b border-[var(--border-default)] bg-[var(--surface-elevated)]/45 px-4 py-20 sm:px-6 sm:py-24 lg:px-8 transition-colors duration-300"
    >
      <div className="mx-auto max-w-7xl">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 font-mono text-xs text-amber-600 dark:text-amber-400 font-medium">
            <PiShieldCheck className="h-4 w-4" />
            <span>Mountain Search & Rescue (SAR) Support</span>
          </div>
          <h2 className="mt-2.5 text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Direct alerts for mountain rescue
          </h2>
          <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-[var(--text-secondary)]">
            If a fall countdown finishes uncancelled, your signed GPS fix and last vitals go straight to nearby rescue teams without cell service.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Real Photograph with Taste-Skill Micro-Hover Zoom */}
          <div className="lg:col-span-7">
            <div className="group relative overflow-hidden rounded-[var(--card-radius)] border border-[var(--border-default)] bg-[var(--surface-card)] shadow-[var(--shadow-card-lg)] transition-[color,background-color,border-color,opacity,transform,box-shadow] duration-500">
              <div className="relative aspect-[16/10] w-full overflow-hidden">
                <img
                  src={sarHelicopterImg}
                  alt="Mountain Search and Rescue Helicopter"
                  className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                  loading="lazy"
                  decoding="async"
                  fetchPriority="low"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-80" />

                {/* Telemetry Tag */}
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-slate-200">
                  <div className="flex items-center gap-2 rounded-md bg-black/70 px-3 py-1.5 border border-white/10">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    <span className="font-medium">Airborne SAR Unit · Standby</span>
                  </div>
                  <div className="hidden sm:flex items-center gap-1.5 rounded-md bg-black/70 px-3 py-1.5 border border-white/10 text-slate-300">
                    <span>Mountain Flight Coordination</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Tactical Specs List */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5 shadow-[var(--shadow-card)] transition-[color,background-color,border-color,opacity,transform,box-shadow]">
              <div className="flex items-center justify-between font-mono text-xs text-teal-700 dark:text-teal-400 font-semibold">
                <span>01 · AUTONOMOUS DISPATCH</span>
                <span className="tabular-nums">&lt; 60 SECONDS</span>
              </div>
              <h3 className="mt-2 text-base font-bold text-[var(--text-primary)]">
                Works without cell towers
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                Distress pings hop across 868MHz LoRa relays straight to basecamp coordinators.
              </p>
            </div>

            <div className="rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5 shadow-[var(--shadow-card)] transition-[color,background-color,border-color,opacity,transform,box-shadow]">
              <div className="flex items-center justify-between font-mono text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                <span>02 · BIOMETRIC TRIAGE</span>
                <span>FAIL-CLOSED AUDIT</span>
              </div>
              <h3 className="mt-2 text-base font-bold text-[var(--text-primary)]">
                Pre-arrival vitals
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                Responders see your last 6 hours of SpO2 and heart rate trends before reaching you.
              </p>
            </div>

            <div className="rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5 shadow-[var(--shadow-card)] transition-[color,background-color,border-color,opacity,transform,box-shadow]">
              <div className="flex items-center justify-between font-mono text-xs text-amber-700 dark:text-amber-400 font-semibold">
                <span>03 · MULTI-CONSTELLATION GNSS</span>
                <span className="tabular-nums">2.5M RADIAL ACCURACY</span>
              </div>
              <h3 className="mt-2 text-base font-bold text-[var(--text-primary)]">
                Canyon &amp; canopy GPS
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                NEO-6M satellite lock holds steady under steep rock walls and pine cover.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* =========================================================================
   9. MAIN LANDING COMPONENT (FULL-PAGE LIVING ATMOSPHERE & SEAMLESS 60FPS)
   ========================================================================= */
export default function Landing() {
  const { toggleTheme, isDark } = useTheme();
  const [faqOpenIndex, setFaqOpenIndex] = useState(0);
  const [activeSection, setActiveSection] = useState("overview");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const sectionIds = [
        "overview",
        "how-it-works",
        "sensors",
        "sar-extraction",
        "simulator",
        "privacy",
        "faq",
      ];
      const scrollPos = window.scrollY + 140;
      const nearBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 40;
      if (nearBottom) {
        setActiveSection("faq");
        return;
      }
      let current = "overview";
      for (const sectionId of sectionIds) {
        const el = document.getElementById(sectionId);
        if (el) {
          const top = el.getBoundingClientRect().top + window.scrollY;
          if (scrollPos >= top) {
            current = sectionId;
          }
        }
      }
      setActiveSection(current);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const smoothScrollTo = (e, targetId) => {
    e.preventDefault();
    const target = document.querySelector(targetId);
    if (target) {
      const headerOffset = 84;
      const elementPosition = target.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth",
      });
    }
  };

  const NAV_ITEMS = [
    { id: "#how-it-works", label: "How It Works", key: "how-it-works" },
    { id: "#sensors", label: "Sensors", key: "sensors" },
    { id: "#simulator", label: "Simulator", key: "simulator" },
    { id: "#privacy", label: "Privacy", key: "privacy" },
  ];

  const faqs = [
    {
      q: "Does TrailGuard require a monthly cellular subscription?",
      a: "No. TrailGuard is designed to operate over LoRa radio (433/868/915 MHz) and satellite GNSS to a basecamp hub, without a monthly cell plan. You still need whatever backhaul the basecamp hub uses if rescuers are off site.",
    },
    {
      q: "How does the on-device Edge Risk Engine eliminate false fall alarms?",
      a: "The firmware evaluates micro-freefall, impact shock above 3.0 g, and repose posture, with a 30-second haptic cancel countdown.",
    },
    {
      q: "What happens if a hiker's companion phone battery dies?",
      a: "The wrist wearable is designed to keep taking a satellite fix, monitoring vitals, and sending LoRa distress packets without the phone. Range and battery still limit that.",
    },
    {
      q: "What is TrailGuard's privacy rule?",
      a: "The target rule is a local rolling store, with cloud upload only for an active emergency plus at most the previous 6 hours. This build can still read cloud history, and the encrypted 7-day buffer is not finished. See the privacy policy.",
    },
    {
      q: "Can the basecamp dashboard function during internet blackouts?",
      a: "The site caches an app shell for a reload. Live sessions, maps, and the API pause without a network.",
    },
  ];

  return (
    <div className="relative min-h-svh bg-[var(--surface-canvas)] text-[var(--text-primary)] transition-colors duration-300">
      {/* Full-Width Sticky Navigation Bar */}
      <header className="sticky top-0 z-50 border-b border-[var(--border-default)] bg-[var(--surface-canvas)]/90 text-[var(--text-primary)] backdrop-blur-md transition-colors duration-300">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <Link
              to="/"
              className="flex items-center gap-2.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 rounded-[var(--btn-radius)]"
              onClick={() => setMenuOpen(false)}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-[var(--btn-radius)] bg-[var(--action-primary)] text-[var(--text-on-action)]">
                <PiShieldCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-base font-bold tracking-tight font-sans">
                  Trail<span className="text-[var(--action-primary)]">Guard</span>
                </span>
                <span className="hidden sm:inline-block font-mono text-xs font-medium tracking-wider text-[var(--text-muted)]">
                  SWAAS
                </span>
              </div>
            </Link>

            <nav
              className="hidden items-center gap-1 text-xs font-medium text-[var(--text-secondary)] lg:flex"
              aria-label="Page sections"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.key;
                return (
                  <a
                    key={item.id}
                    href={item.id}
                    onClick={(e) => smoothScrollTo(e, item.id)}
                    className={`rounded-[var(--btn-radius)] px-3 py-1.5 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
                      isActive
                        ? "bg-teal-500/15 text-teal-600 dark:text-teal-300 font-semibold"
                        : "hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
              <Link
                to="/docs"
                viewTransition
                onMouseEnter={() => prefetchRoute("/docs")}
                onFocus={() => prefetchRoute("/docs")}
                onTouchStart={() => prefetchRoute("/docs")}
                className="rounded-[var(--btn-radius)] px-3 py-1.5 transition-colors whitespace-nowrap hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
              >
                Docs
              </Link>
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? "Light Mode, switch theme" : "Dark Mode, switch theme"}
                className="inline-flex items-center gap-1.5 rounded-[var(--btn-radius)] border border-transparent bg-transparent px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
              >
                {isDark ? (
                  <PiSun className="h-3.5 w-3.5" />
                ) : (
                  <PiMoon className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline font-mono text-xs">
                  {isDark ? "LIGHT MODE" : "DARK MODE"}
                </span>
              </button>

              <Link
                to="/login"
                viewTransition
                onMouseEnter={() => prefetchRoute("/login")}
                onFocus={() => prefetchRoute("/login")}
                onTouchStart={() => prefetchRoute("/login")}
                className="hidden rounded-[var(--btn-radius)] border-[1.5px] border-[var(--border-strong)] bg-transparent px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-[color,background-color,border-color,transform] active:scale-[0.98] hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--surface-canvas)] sm:inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
              >
                Login
              </Link>

              <Link
                to="/dashboard"
                viewTransition
                onMouseEnter={() => prefetchRoute("/dashboard")}
                onFocus={() => prefetchRoute("/dashboard")}
                onTouchStart={() => prefetchRoute("/dashboard")}
                className="hidden items-center gap-1.5 rounded-[var(--btn-radius)] border-[1.5px] border-[var(--action-primary)] bg-[var(--action-primary)] px-3.5 py-1.5 text-xs font-bold text-[var(--text-on-action)] transition-[color,background-color,border-color,transform] active:scale-[0.98] hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--surface-canvas)] sm:inline-flex whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
              >
                <span className="xl:hidden">Dashboard</span>
                <span className="hidden xl:inline">Access Web Dashboard</span>
              </Link>

              <button
                type="button"
                className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--btn-radius)] border-[1.5px] border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--surface-canvas)] lg:hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
                aria-expanded={menuOpen}
                aria-controls="landing-menu"
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                onClick={() => setMenuOpen((open) => !open)}
              >
                {menuOpen ? <PiX className="h-4 w-4" /> : <PiList className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {menuOpen && (
            <nav
              id="landing-menu"
              className="flex flex-col gap-1 border-t border-[var(--border-default)] py-3 lg:hidden"
              aria-label="Page sections"
            >
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.id}
                  href={item.id}
                  onClick={(e) => {
                    smoothScrollTo(e, item.id);
                    setMenuOpen(false);
                  }}
                  className="rounded-[var(--btn-radius)] px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                >
                  {item.label}
                </a>
              ))}
              <Link
                to="/docs"
                onClick={() => setMenuOpen(false)}
                className="rounded-[var(--btn-radius)] px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
              >
                Engineering Docs
              </Link>
              <Link
                to="/login"
                onClick={() => setMenuOpen(false)}
                className="rounded-[var(--btn-radius)] px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] sm:hidden"
              >
                Operator login
              </Link>
              <Link
                to="/dashboard"
                onClick={() => setMenuOpen(false)}
                className="rounded-[var(--btn-radius)] px-3 py-2 text-sm font-semibold text-teal-600 dark:text-teal-300 hover:bg-[var(--surface-hover)] sm:hidden"
              >
                Open Dashboard
              </Link>
            </nav>
          )}
        </div>
      </header>

      {/* Hero Section (Photo-Driven & Focused Hero Framework) */}
      <section
        id="overview"
        className="relative z-10 border-b border-[var(--border-default)] px-4 pt-16 pb-24 sm:px-6 sm:pt-20 sm:pb-28 lg:px-8 overflow-hidden min-h-[620px] flex items-center"
      >
        {/* Alpine Mountain Backdrop with Contrast-Preserving Scrim */}
        <img
          src={loginBg}
          alt=""
          aria-hidden="true"
          decoding="async"
          fetchPriority="high"
          className={`pointer-events-none absolute inset-0 -z-20 h-full w-full object-cover object-center transition-opacity duration-500 ${
            isDark ? "opacity-25" : "opacity-[0.18]"
          }`}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-[var(--surface-canvas)]/75 via-[var(--surface-canvas)]/65 to-[var(--surface-canvas)]"
        />

        <div className="relative z-10 mx-auto max-w-7xl w-full">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                Autonomous Fall Rescue · 15 km LoRa Mesh · Zero Cellular
              </p>

              {/* Bold Headline in High-Contrast Negative Space */}
              <h1 className="mt-3 max-w-[680px] text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-black tracking-tight leading-[1.08] text-[var(--text-primary)] [text-wrap:balance]">
                Off-Grid Telemetry and Fall Rescue for Wilderness Operations
              </h1>

              {/* Supporting Subheading Clarifying Purpose & Privacy */}
              <p className="mt-4 max-w-[540px] text-base leading-relaxed sm:text-lg text-[var(--text-secondary)] [text-wrap:pretty]">
                Detects hard falls, checks your pulse, and alerts rescue over 15 km LoRa radio—even without cell signal. Your health logs stay on-device unless an emergency starts.
              </p>

              {/* Primary Call-to-Action + Secondary Live Simulator (Swiss Geometric) */}
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/register"
                  viewTransition
                  onMouseEnter={() => prefetchRoute("/register")}
                  onFocus={() => prefetchRoute("/register")}
                  onTouchStart={() => prefetchRoute("/register")}
                  className="group inline-flex min-h-[var(--btn-height)] items-center gap-3 rounded-[var(--btn-radius)] border-[1.5px] border-[var(--action-primary)] bg-[var(--action-primary)] px-6 py-2.5 text-sm sm:text-base font-bold text-[var(--text-on-action)] transition-[color,background-color,border-color,transform] duration-120 active:scale-[0.98] hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--surface-canvas)]"
                >
                  <span>Create Operator Account</span>
                  <PiArrowRight className="text-lg transition-transform duration-120 group-hover:translate-x-0.5" />
                </Link>

                <a
                  href="#simulator"
                  onClick={(e) => smoothScrollTo(e, "#simulator")}
                  className="inline-flex min-h-[var(--btn-height)] items-center gap-2 rounded-[var(--btn-radius)] border-[1.5px] border-[var(--border-strong)] bg-transparent px-6 py-2.5 text-sm sm:text-base font-semibold text-[var(--text-primary)] transition-colors duration-120 hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--surface-canvas)] cursor-pointer"
                >
                  <PiBroadcast className="h-4 w-4" />
                  <span>Launch Live Simulator</span>
                </a>
              </div>

              <InstallAppButton className="mt-4" />

              {/* Floating Indicators */}
              <div className="mt-10 grid grid-cols-2 gap-4 border-t border-[var(--border-default)] pt-7 sm:grid-cols-4 font-mono tabular-nums">
                <div>
                  <div className="text-xl font-bold text-teal-600 dark:text-teal-400">15 km</div>
                  <div className="text-xs text-[var(--text-secondary)]">LoRa Mesh</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">&gt; 3.0g</div>
                  <div className="text-xs text-[var(--text-secondary)]">Kinematic Threshold</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-sky-600 dark:text-sky-400">7-Day</div>
                  <div className="text-xs text-[var(--text-secondary)]">Local Buffer</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-amber-600 dark:text-amber-400">Zero</div>
                  <div className="text-xs text-[var(--text-secondary)]">Cellular Dependent</div>
                </div>
              </div>
            </div>

            {/* Hardware Telemetry Live Interactive Console */}
            <div className="lg:col-span-5">
              <HeroTelemetryConsole isDark={isDark} />
            </div>
          </div>
        </div>
      </section>

      {/* How It Works 3-Step Timeline */}
      <HowItWorksSection isDark={isDark} />

      {/* Interactive Bento Grid (Sensor Specifications) */}
      <section
        id="sensors"
        className="tg-cv-auto relative z-10 border-b border-[var(--border-default)] px-4 py-20 sm:px-6 sm:py-24 lg:px-8 transition-colors duration-300"
      >
        <div className="mx-auto max-w-7xl">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 font-mono text-xs text-teal-600 dark:text-teal-400 font-medium">
              <PiCpu className="h-4 w-4" />
              <span>Hardware Specification</span>
            </div>
            <h2 className="mt-2.5 text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
              Hardware built for long battery &amp; zero signal
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              Five low-power sensors and radios that run locally on the band without depending on the cloud.
            </p>
          </div>

          <InteractiveBentoGrid isDark={isDark} />
        </div>
      </section>

      {/* Mountain SAR Airborne Rapid Response Section */}
      <SarAirborneExtractionSection isDark={isDark} />

      {/* Simulator Section with 360° Rotating Radar */}
      <section
        id="simulator"
        className="tg-cv-auto relative z-10 border-b border-[var(--border-default)] px-4 py-20 sm:px-6 sm:py-24 lg:px-8 transition-colors duration-300"
      >
        <div className="mx-auto max-w-7xl">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 font-mono text-xs text-teal-600 dark:text-teal-400 font-medium">
              <PiBroadcast className="h-4 w-4" />
              <span>Interactive Incident Simulator</span>
            </div>
            <h2 className="mt-2.5 text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
              Try a simulated fall
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              Trigger a fall impact below to see the 30-second cancel timer and live LoRa radar alert.
            </p>
          </div>

          <div className="mt-8">
            <TacticalRadarTerminal isDark={isDark} />
          </div>
        </div>
      </section>

      {/* Privacy Architecture */}
      <section
        id="privacy"
        className="tg-cv-auto relative z-10 border-b border-[var(--border-default)] bg-[var(--surface-elevated)]/45 px-4 py-20 sm:px-6 sm:py-24 lg:px-8 transition-colors duration-300"
      >
        <div className="mx-auto max-w-7xl">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 font-mono text-xs text-teal-600 dark:text-teal-400 font-medium">
              <PiLock className="h-4 w-4" />
              <span>Complete Biometric Privacy</span>
            </div>
            <h2 className="mt-2.5 text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
              No continuous tracking
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              TrailGuard only uploads data during an active emergency—it never tracks your everyday hikes.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              {
                title: "Local-First 7-Day Buffer",
                tag: "Invariant 01",
                desc: "Vitals and motion stay in SQLite on your device for 7 days with zero background cloud uploads.",
              },
              {
                title: "Emergency 6-Hour Window",
                tag: "Invariant 02",
                desc: "Cloud sync turns on only during an SOS or uncancelled fall, capped to the incident plus 6 hours prior.",
              },
              {
                title: "Fail-Closed Security Audit",
                tag: "Invariant 03",
                desc: "Every responder read logs to an audit trail first. If logging fails, access stops immediately.",
              },
            ].map((pillar) => (
              <div
                key={pillar.title}
                className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-5 shadow-[var(--shadow-card)]"
              >
                <div className="flex items-center justify-between font-mono text-xs text-teal-600 dark:text-teal-400 font-medium">
                  <span>{pillar.tag}</span>
                  <PiLock className="h-3.5 w-3.5" />
                </div>
                <h3 className="mt-3 text-sm font-semibold tracking-tight text-[var(--text-primary)]">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {pillar.desc}
                </p>
                {pillar.tag === "Invariant 01" && (
                  <Link to="/privacy" className="mt-3 inline-block text-xs font-medium text-teal-600 dark:text-teal-400 hover:underline">
                    Read the privacy policy →
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section
        id="faq"
        className="tg-cv-auto relative z-10 border-b border-[var(--border-default)] px-4 py-20 sm:px-6 sm:py-24 lg:px-8 transition-colors duration-300"
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: [
                {
                  "@type": "Question",
                  name: "Does TrailGuard require a monthly cellular subscription?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "No. TrailGuard is designed to operate over LoRa radio (433/868/915 MHz) and satellite GNSS to a basecamp hub, without a monthly cell plan. You still need whatever backhaul the basecamp hub uses if rescuers are off site.",
                  },
                },
                {
                  "@type": "Question",
                  name: "How does the on-device Edge Risk Engine eliminate false fall alarms?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "The firmware evaluates micro-freefall, impact shock above 3.0 g, and repose posture, with a 30-second haptic cancel countdown.",
                  },
                },
                {
                  "@type": "Question",
                  name: "What happens if a hiker's companion phone battery dies?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "The wrist wearable is designed to keep taking a satellite fix, monitoring vitals, and sending LoRa distress packets without the phone. Range and battery still limit that.",
                  },
                },
                {
                  "@type": "Question",
                  name: "What is TrailGuard's privacy rule?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "The target rule is that continuous vitals and GPS stay on the device, and the cloud receives at most the active emergency plus the previous 6 hours. The current app build can still read cloud history, and the encrypted 7-day on-device buffer is not finished. Read the privacy policy for the exact wording.",
                  },
                },
                {
                  "@type": "Question",
                  name: "Can the basecamp dashboard function during internet blackouts?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "The dashboard registers a service worker and can open a cached shell. Live API and map tiles still need a network. A blackout does not mean a full rescue workflow keeps running.",
                  },
                },
              ],
            }),
          }}
        />
        <div className="mx-auto max-w-3xl">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 font-mono text-xs text-teal-600 dark:text-teal-400 font-medium mb-1.5">
              <PiShieldCheck className="h-4 w-4" />
              <span>Field Operations FAQ</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
              Operational & Technical Clarifications
            </h2>
          </div>

          <div className="mt-10 space-y-3">
            {faqs.map((faq, index) => {
              const isOpen = faqOpenIndex === index;
              return (
                <div
                  key={faq.q}
                  className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] shadow-[var(--shadow-card)] transition-[color,background-color,border-color,opacity,transform,box-shadow] duration-200"
                >
                  <button
                    type="button"
                    onClick={() => setFaqOpenIndex(isOpen ? -1 : index)}
                    className="flex w-full items-center justify-between p-4.5 text-left font-sans text-sm font-medium tracking-tight cursor-pointer"
                  >
                    <span className="text-[var(--text-primary)]">{faq.q}</span>
                    <PiCaretDown
                      className={`h-4 w-4 text-teal-600 dark:text-teal-400 transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-[var(--border-default)] px-4.5 pb-4.5 pt-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-[var(--border-default)] bg-[var(--surface-elevated)]/55 px-4 py-10 sm:px-6 lg:px-8 font-mono text-xs text-[var(--text-secondary)]">
        <div className="mx-auto max-w-7xl flex flex-col items-center justify-between gap-4 lg:flex-row">
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="flex h-5 w-5 items-center justify-center rounded-[var(--btn-radius)] bg-[var(--action-primary)] text-xs font-bold text-[var(--text-on-action)]">
              <PiShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="font-medium whitespace-nowrap text-[var(--text-secondary)]">
              TRAILGUARD / SWAAS · Wilderness Safety
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5 text-xs">
            <Link to="/privacy" className="hover:text-[var(--action-primary)] transition whitespace-nowrap">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-[var(--action-primary)] transition whitespace-nowrap">
              Terms
            </Link>
            <Link to="/contact" className="hover:text-[var(--action-primary)] transition whitespace-nowrap">
              Contact
            </Link>
            <Link to="/pricing" className="hover:text-[var(--action-primary)] transition whitespace-nowrap">
              Pricing
            </Link>
            <Link to="/docs" className="hover:text-[var(--action-primary)] transition whitespace-nowrap">
              Docs
            </Link>
            <Link to="/compliance" className="hover:text-[var(--action-primary)] transition whitespace-nowrap">
              Compliance
            </Link>
            <a href="#overview" className="hover:text-[var(--action-primary)] transition whitespace-nowrap">
              Back to Top
            </a>
          </div>

          <div className="text-xs shrink-0 whitespace-nowrap text-[var(--text-muted)]">
            ESP32-S3 · LoRa SX1278 · MAX30100 · MPU6050
          </div>
        </div>
      </footer>
    </div>
  );
}
