import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import { prefetchRoute } from "../utils/prefetch";
import Motion3DCard from "../components/ui/Motion3DCard";
import EngineeringRfcSection from "../components/EngineeringRfcSection";
import loginBg from "../assets/images/login-background.webp";
import sarHelicopterImg from "../assets/images/sar-helicopter.webp";
import {
  IoShieldCheckmarkOutline,
  IoPulseOutline,
  IoRadioOutline,
  IoCompassOutline,
  IoSunnyOutline,
  IoMoonOutline,
  IoArrowForwardOutline,
  IoHardwareChipOutline,
  IoChevronDownOutline,
  IoLockClosedOutline,
  IoSpeedometerOutline,
  IoLayersOutline,
  IoThermometerOutline,
  IoWifiOutline,
  IoFlashOutline,
  IoAlertCircleOutline,
  IoTimeOutline,
  IoCheckmarkCircleOutline,
  IoPaperPlaneOutline,
  IoCloseOutline,
  IoMenuOutline,
} from "react-icons/io5";

/* =========================================================================
   1. INDUSTRIAL SURFACE CARD CONTAINER
   ========================================================================= */
function BorderBeamCard({ children, className = "", isDark = true }) {
  return (
    <div
      className={`relative rounded-2xl border p-6 sm:p-7 transition-all duration-300 ${
        isDark
          ? "border-slate-800 bg-[#0c1017] text-slate-100 shadow-xl"
          : "border-slate-200 bg-white text-slate-900 shadow-lg"
      } ${className}`}
    >
      {children}
    </div>
  );
}

/* =========================================================================
   1B. HERO INTERACTIVE TELEMETRY CONSOLE
   ========================================================================= */
function HeroTelemetryConsole({ isDark = true }) {
  const [activeTab, setActiveTab] = useState("vitals"); // "vitals" | "kinematics" | "mesh"
  const [pulse, setPulse] = useState(74);

  // Subtle real-time heartbeat oscillation (72-76 bpm)
  useEffect(() => {
    const interval = setInterval(() => {
      setPulse((prev) => 72 + Math.floor(Math.sin(Date.now() / 1500) * 4));
    }, 1200);
    return () => clearInterval(interval);
  }, []);

  return (
    <Motion3DCard maxTilt={8} scale={1.015}>
      <div
        className={`rounded-2xl border p-5 sm:p-6 transition-all duration-300 shadow-2xl ${
          isDark
            ? "border-slate-800 bg-[#0c1017] text-slate-100"
            : "border-slate-200 bg-white text-slate-900 shadow-slate-200/60"
        }`}
      >
      {/* Console Top Header */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b pb-3.5 text-xs ${
          isDark ? "border-slate-800" : "border-slate-200"
        }`}
      >
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
          <span className="font-semibold tracking-wide">
            ESP32-S3 Live Console
          </span>
        </div>
        <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          <span>Ed25519 Verified</span>
          <span>·</span>
          <span>868 MHz Mesh</span>
        </div>
      </div>

      {/* Interactive Tabs */}
      <div
        className={`mt-3.5 flex items-center gap-1.5 rounded-lg p-1 text-xs font-mono ${
          isDark ? "bg-slate-900/80 border border-slate-800/80" : "bg-slate-100 border border-slate-200/80"
        }`}
      >
        {[
          { id: "vitals", label: "Vitals & PPG", icon: IoPulseOutline },
          { id: "kinematics", label: "Kinematic Engine", icon: IoSpeedometerOutline },
          { id: "mesh", label: "LoRa 15km Mesh", icon: IoRadioOutline },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md transition-all cursor-pointer font-medium ${
                isActive
                  ? isDark
                    ? "bg-[#00D4FF]/15 text-[#00D4FF] border border-[#00D4FF]/30 font-semibold shadow-xs"
                    : "bg-white text-cyan-700 border border-slate-200 font-semibold shadow-xs"
                  : isDark
                  ? "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/50"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.id.toUpperCase()}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Vitals & PPG */}
      {activeTab === "vitals" && (
        <div className="mt-4 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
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
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                Altitude
              </div>
              <div className="text-xl font-bold font-mono text-emerald-500 dark:text-emerald-400 tabular-nums">
                2,840 m
              </div>
              <div className="font-mono text-[10px] text-slate-400 tabular-nums">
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
                <IoPulseOutline className="h-3.5 w-3.5 text-emerald-400" />
                <span className="font-medium text-slate-300 dark:text-slate-300">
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
                  stroke="#10B981"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="40"
                  stroke="#34d399"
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
              <div className="text-[10px] font-mono text-slate-400 uppercase">Current Force (G)</div>
              <div className="text-xl font-bold font-mono text-[#00D4FF] mt-1 tabular-nums">
                0.98 G
              </div>
              <div className="text-[10px] text-emerald-500 mt-0.5">● Nominal Gravity Vector</div>
            </div>
            <div
              className={`rounded-xl border p-3 ${
                isDark ? "border-slate-800 bg-slate-900/60" : "border-slate-200 bg-slate-50"
              }`}
            >
              <div className="text-[10px] font-mono text-slate-400 uppercase">Impact Threshold</div>
              <div className="text-xl font-bold font-mono text-amber-400 mt-1 tabular-nums">
                &gt; 3.0 G
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">Emergency Fall Threshold</div>
            </div>
          </div>

          <div
            className={`rounded-xl border p-3.5 font-mono text-xs ${
              isDark ? "border-slate-800 bg-slate-900/40" : "border-slate-200 bg-slate-50"
            }`}
          >
            <div className="flex items-center justify-between text-slate-400 text-[11px] mb-1.5">
              <span>MPU-6050 6-Axis DMP</span>
              <span className="text-emerald-500 font-semibold">200 Hz Sampling</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs mt-2">
              <div className="rounded border border-slate-700/50 p-1.5">
                <div className="text-[9px] text-slate-400">ACCEL X</div>
                <div className="font-bold text-slate-200 tabular-nums">+0.04g</div>
              </div>
              <div className="rounded border border-slate-700/50 p-1.5">
                <div className="text-[9px] text-slate-400">ACCEL Y</div>
                <div className="font-bold text-slate-200 tabular-nums">-0.12g</div>
              </div>
              <div className="rounded border border-slate-700/50 p-1.5">
                <div className="text-[9px] text-slate-400">ACCEL Z</div>
                <div className="font-bold text-slate-200 tabular-nums">+0.98g</div>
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
              <div className="flex justify-between items-center text-slate-300">
                <span className="text-slate-400">Hop 1: Mont Blanc Ridge Relay</span>
                <span className="font-mono text-emerald-400 tabular-nums">4.8 km · SNR +8.2 dB</span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span className="text-slate-400">Hop 2: Alpine Valley Gateway</span>
                <span className="font-mono text-emerald-400 tabular-nums">6.6 km · SNR +5.4 dB</span>
              </div>
              <div className="flex justify-between items-center text-slate-300 border-t border-slate-800 pt-1.5">
                <span className="text-slate-400">Total Mesh Reach:</span>
                <span className="font-mono font-bold text-white tabular-nums">11.4 km to Basecamp</span>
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
function HowItWorksSection({ isDark = true }) {
  const steps = [
    {
      number: "01",
      title: "Equip & Local Pair",
      description:
        "Instant 0.5s local BLE pairing with Ed25519 keys. Completely offline with zero account friction.",
      specTag: "Ed25519 · Zero-Cloud",
      icon: IoShieldCheckmarkOutline,
    },
    {
      number: "02",
      title: "Edge Kinematics Watch",
      description:
        "Continuous 200Hz motion and pulse evaluation saved strictly in an on-device 7-day rolling buffer.",
      specTag: "7-Day Local Buffer",
      icon: IoPulseOutline,
    },
    {
      number: "03",
      title: "Autonomous SAR Dispatch",
      description:
        "Severe impacts (>3.0g) or uncancelled SOS broadcast live GPS up to 15 km over LoRa mesh in <60s.",
      specTag: "15 km LoRa Mesh",
      icon: IoRadioOutline,
    },
  ];

  return (
    <section
      id="how-it-works"
      className={`relative z-10 border-b px-4 py-16 sm:px-6 sm:py-20 lg:px-8 transition-colors duration-500 ${
        isDark ? "border-white/[0.06] bg-[#080b12]" : "border-slate-200/80 bg-slate-50/80"
      }`}
    >
      <div className="mx-auto max-w-7xl">
        {/* Section Heading */}
        <div className="max-w-xl">
          <div className="flex items-center gap-2 font-mono text-xs text-cyan-500 dark:text-cyan-400 font-semibold uppercase tracking-wider">
            <IoShieldCheckmarkOutline className="h-4 w-4" />
            <span>Workflow</span>
          </div>
          <h2
            className={`mt-2 text-2xl sm:text-3xl font-bold tracking-tight ${
              isDark ? "text-white" : "text-slate-900"
            }`}
          >
            How TrailGuard Protects in 3 Steps
          </h2>
          <p
            className={`mt-2 text-sm leading-relaxed ${
              isDark ? "text-slate-400" : "text-slate-600"
            }`}
          >
            Decentralized safety from the trailhead to extreme backcountry terrain.
          </p>
        </div>

        {/* 3-Step Timeline Grid */}
        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <Motion3DCard key={step.number} maxTilt={9} scale={1.02}>
                <div
                  className={`h-full group relative rounded-2xl border p-6 transition-all duration-300 hover:border-cyan-500/40 hover:shadow-lg ${
                    isDark
                      ? "border-slate-800 bg-[#0c1017] text-slate-100"
                      : "border-slate-200 bg-white text-slate-900 shadow-sm"
                  }`}
                >
                  {/* Step Pill & Icon */}
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-2xl font-black text-cyan-500 dark:text-cyan-400">
                      {step.number}
                    </span>
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                        isDark
                          ? "border-slate-800 bg-slate-900/80 text-cyan-400"
                          : "border-slate-200 bg-slate-50 text-cyan-600"
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>

                  {/* Title */}
                  <h3
                    className={`mt-4 text-base font-bold tracking-tight ${
                      isDark ? "text-white" : "text-slate-900"
                    }`}
                  >
                    {step.title}
                  </h3>

                  {/* Description */}
                  <p
                    className={`mt-2 text-xs leading-relaxed ${
                      isDark ? "text-slate-400" : "text-slate-600"
                    }`}
                  >
                    {step.description}
                  </p>

                  {/* Bottom Technical Spec Pill */}
                  <div
                    className={`mt-4 flex items-center justify-between border-t pt-3 text-xs font-mono ${
                      isDark ? "border-slate-800/80 text-slate-400" : "border-slate-100 text-slate-500"
                    }`}
                  >
                    <span className="text-[11px] text-slate-400">Spec:</span>
                    <span className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-semibold text-cyan-600 dark:text-cyan-400">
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
   4. 21ST.DEV MARQUEE TICKER (SILKY SMOOTH REALTIME TELEMETRY FEED)
   ========================================================================= */
function TelemetryMarqueeStrip({ isDark = true }) {
  const items = [
    "🛰 GNSS FIX: 12-SATELLITE LOCK · LAT 45.8326° N, LON 6.8652° E",
    "📡 LORA 868MHz MESH: +20dBm · 15 KM MOUNTAIN REACH",
    "⚡ KINEMATIC THRESHOLD: <3.0G IMPACT ENGINE ACTIVE",
    "❤️ OPTICAL PPG: 74 BPM · 99% SPO2 · ZERO-CLOUD STREAMING",
    "🏔 ELEVATION BAROMETER: 2,840M · 712 hPa",
    "🔒 PRIVACY INVARIANT: 7-DAY ROLLING LOCAL SQLITE BUFFER",
    "🛡 FAIL-CLOSED AUDIT: ED25519 ASYMMETRIC DEVICE SIGNATURES",
  ];

  return (
    <div
      className={`relative overflow-hidden border-y py-3 font-mono text-xs ${
        isDark
          ? "border-white/[0.08] bg-[#070910] text-slate-400"
          : "border-slate-200 bg-slate-100 text-slate-600"
      }`}
    >
      <div className="animate-marquee-scroll flex gap-8 whitespace-nowrap">
        {[...items, ...items].map((text, idx) => (
          <div key={`${text}-${idx}`} className="flex items-center gap-3">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
            <span className="font-medium tracking-wider">{text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* =========================================================================
   5. 21ST.DEV ANIMATED BEAM MULTI-NODE MESH NETWORK DIAGRAM
   ========================================================================= */
function AnimatedBeamMeshDiagram({ isDark = true }) {
  return (
    <div
      className={`mt-12 rounded-2xl border p-6 sm:p-8 ${
        isDark ? "border-slate-800 bg-[#0c1017] shadow-xl" : "border-slate-200 bg-white shadow-md"
      }`}
    >
      <div className="text-center max-w-xl mx-auto">
        <div className="flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-600 dark:text-cyan-400 mb-2">
          <IoWifiOutline className="h-4 w-4" />
          <span>Multi-Hop Radio Mesh Network</span>
        </div>
        <h3 className={`text-xl sm:text-2xl font-bold tracking-normal ${isDark ? "text-white" : "text-slate-900"}`}>
          Decentralized LoRa Mesh Signal Propagation
        </h3>
        <p className={`mt-2 text-sm leading-relaxed ${isDark ? "text-slate-300" : "text-slate-600"}`}>
          Emergency telemetry travels along physical radio links from valley ravines over mountain ridges to rescue headquarters.
        </p>
      </div>

      {/* Visual Multi-Node Beam Flow */}
      <div className="relative mt-10 grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
        {/* Node 1: Hiker Wearable */}
        <div className="relative z-10 flex flex-col items-center text-center">
          <div className="relative flex h-16 w-16 items-center justify-center rounded-xl border border-slate-700 bg-slate-900">
            <IoHardwareChipOutline className="h-8 w-8 text-cyan-400" />
            <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-rose-500 border-2 border-slate-950" />
          </div>
          <div className="mt-3 font-semibold text-sm text-white">ESP32-S3 Wearable</div>
          <div className="text-xs text-cyan-400">Origin: Field Sensor</div>
          <div className="mt-1 font-mono text-[11px] text-slate-400">868 MHz · 64-byte payload</div>
        </div>

        {/* Node 2: Ridge Drone / Repeater */}
        <div className="relative z-10 flex flex-col items-center text-center">
          <div className="relative flex h-16 w-16 items-center justify-center rounded-xl border border-slate-700 bg-slate-900">
            <IoRadioOutline className="h-8 w-8 text-amber-400" />
            <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-amber-400 border-2 border-slate-950" />
          </div>
          <div className="mt-3 font-semibold text-sm text-white">Alpine Ridge Relay</div>
          <div className="text-xs text-amber-400">Relay: 15 km Line-of-Sight</div>
          <div className="mt-1 font-mono text-[11px] text-slate-400">Zero Cellular Required</div>
        </div>

        {/* Node 3: SAR Basecamp Command */}
        <div className="relative z-10 flex flex-col items-center text-center">
          <div className="relative flex h-16 w-16 items-center justify-center rounded-xl border border-slate-700 bg-slate-900">
            <IoShieldCheckmarkOutline className="h-8 w-8 text-emerald-400" />
            <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-emerald-400 border-2 border-slate-950" />
          </div>
          <div className="mt-3 font-semibold text-sm text-white">Basecamp Command HQ</div>
          <div className="text-xs text-emerald-400">Terminal: Rescue Dispatch</div>
          <div className="mt-1 font-mono text-[11px] text-slate-400">Offline PWA Live Map</div>
        </div>

        {/* Connecting SVG Beams */}
        <svg
          className="pointer-events-none absolute inset-0 hidden md:block h-full w-full"
          viewBox="0 0 900 160"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            d="M 180 80 L 410 80"
            stroke="rgba(100, 116, 139, 0.45)"
            strokeWidth="2"
            strokeDasharray="6 6"
          />
          <path
            d="M 490 80 L 720 80"
            stroke="rgba(100, 116, 139, 0.45)"
            strokeWidth="2"
            strokeDasharray="6 6"
          />
        </svg>
      </div>
    </div>
  );
}

/* =========================================================================
   6. 21ST.DEV INTERACTIVE BENTO GRID (WITH DYNAMIC SENSOR VISUALIZERS)
   ========================================================================= */
function InteractiveBentoGrid({ isDark = true }) {
  return (
    <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-5">
      {/* Featured Bento 1: Optical PPG Pulse Vitals */}
      <div className="md:col-span-2 rounded-3xl border border-slate-800 bg-[#0c0d14] p-6 sm:p-7 transition-all duration-300 hover:border-cyan-500/40">
        <div className="flex items-center justify-between font-mono text-xs text-emerald-400 border-b border-slate-800 pb-3">
          <span className="flex items-center gap-1.5">
            <IoPulseOutline className="h-4 w-4" />
            <span>MAX30100 Optical Biosensor</span>
          </span>
          <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5">
            Realtime 100Hz
          </span>
        </div>
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
          <div>
            <div className="text-xl font-semibold text-white tracking-tight">
              Cardiac Stress & Hypoxia Detection
            </div>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Continuously samples red (660nm) and infrared (880nm) photoplethysmogram waveforms to detect rapid tachycardia, bradycardia, and cold-induced hypothermia.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-black/60 p-4">
            <div className="flex items-center justify-between font-mono text-xs mb-2">
              <span className="text-slate-400">Optical Waveform</span>
              <span className="text-emerald-400 font-bold">74 BPM · 99% SpO2</span>
            </div>
            <div className="relative h-14 w-full overflow-hidden">
              <svg className="h-full w-full" viewBox="0 0 200 40" preserveAspectRatio="none">
                <path
                  d="M0,20 L30,20 L40,8 L50,32 L60,18 L70,20 L110,20 L120,5 L130,35 L140,15 L150,20 L200,20"
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="40"
                  stroke="#34d399"
                  strokeWidth="2"
                  className="animate-oscilloscope-beam"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Featured Bento 2: LoRa SX1278 Sub-GHz Radio */}
      <div className="rounded-3xl border border-slate-800 bg-[#0c0d14] p-6 sm:p-7 transition-all duration-300 hover:border-blue-500/40">
        <div className="flex items-center justify-between font-mono text-xs text-blue-400 border-b border-slate-800 pb-3">
          <span className="flex items-center gap-1.5">
            <IoRadioOutline className="h-4 w-4" />
            <span>SX1278 Transceiver</span>
          </span>
          <span className="rounded-full bg-blue-500/15 border border-blue-500/30 px-2.5 py-0.5">
            15 km LOS
          </span>
        </div>
        <div className="mt-4">
          <div className="text-lg font-semibold text-white tracking-tight">
            Sub-GHz Mesh Radio
          </div>
          <p className="mt-2 text-xs text-slate-400 leading-relaxed">
            Operates on license-free 868MHz frequencies with +20dBm power, reaching through alpine pine canopy without cellular towers.
          </p>
          <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-800 bg-[#131722] p-3 font-mono text-xs">
            <span className="text-slate-400">Sensitivity:</span>
            <span className="text-cyan-300 font-bold">-148 dBm</span>
          </div>
        </div>
      </div>

      {/* Bento 3: MPU6050 6-DoF Kinematics */}
      <div className="rounded-3xl border border-slate-800 bg-[#0c0d14] p-6 sm:p-7 transition-all duration-300 hover:border-cyan-500/40">
        <div className="flex items-center justify-between font-mono text-xs text-cyan-400 border-b border-slate-800 pb-3">
          <span className="flex items-center gap-1.5">
            <IoSpeedometerOutline className="h-4 w-4" />
            <span>MPU6050 Motion</span>
          </span>
          <span className="rounded-full bg-cyan-500/15 border border-cyan-500/30 px-2.5 py-0.5">
            ±16g Range
          </span>
        </div>
        <div className="mt-4">
          <div className="text-lg font-semibold text-white tracking-tight">
            Kinematic Fall Engine
          </div>
          <p className="mt-2 text-xs text-slate-400 leading-relaxed">
            Detects freefall deceleration (&lt;0.2g), impact shock (&gt;3.0g), and post-impact repose angle to dismiss false trips.
          </p>
          <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-800 bg-[#131722] p-3 font-mono text-xs">
            <span className="text-slate-400">Current Shock:</span>
            <span className="text-emerald-400 font-bold">0.98g Nominal</span>
          </div>
        </div>
      </div>

      {/* Bento 4: NEO-6M Multi-GNSS Satellite */}
      <div className="rounded-3xl border border-slate-800 bg-[#0c0d14] p-6 sm:p-7 transition-all duration-300 hover:border-amber-500/40">
        <div className="flex items-center justify-between font-mono text-xs text-amber-400 border-b border-slate-800 pb-3">
          <span className="flex items-center gap-1.5">
            <IoCompassOutline className="h-4 w-4" />
            <span>NEO-6M GNSS</span>
          </span>
          <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5">
            50 Channel
          </span>
        </div>
        <div className="mt-4">
          <div className="text-lg font-semibold text-white tracking-tight">
            High-Precision Satellite Lock
          </div>
          <p className="mt-2 text-xs text-slate-400 leading-relaxed">
            Maintains continuous 2.5m accuracy even when hiking through deep granite ravines and dense cloud cover.
          </p>
          <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-800 bg-[#131722] p-3 font-mono text-xs">
            <span className="text-slate-400">Satellites Tracked:</span>
            <span className="text-amber-300 font-bold">12 Locked</span>
          </div>
        </div>
      </div>

      {/* Bento 5: ESP32-S3 Compute & Cryptography */}
      <div className="rounded-3xl border border-slate-800 bg-[#0c0d14] p-6 sm:p-7 transition-all duration-300 hover:border-rose-500/40">
        <div className="flex items-center justify-between font-mono text-xs text-rose-400 border-b border-slate-800 pb-3">
          <span className="flex items-center gap-1.5">
            <IoLayersOutline className="h-4 w-4" />
            <span>ESP32-S3 Core</span>
          </span>
          <span className="rounded-full bg-rose-500/15 border border-rose-500/30 px-2.5 py-0.5">
            240MHz
          </span>
        </div>
        <div className="mt-4">
          <div className="text-lg font-semibold text-white tracking-tight">
            Hardware Flash Encryption
          </div>
          <p className="mt-2 text-xs text-slate-400 leading-relaxed">
            Executes Ed25519 asymmetric signing and local SQLite retention directly on silicon with zero cloud telemetry leakage.
          </p>
          <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-3 font-mono text-xs">
            <span className="text-slate-400">Crypto Engine:</span>
            <span className="text-rose-300 font-bold">AES-256-GCM</span>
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
    <div
      className={`rounded-3xl border p-6 sm:p-8 transition-all duration-300 ${
        isDark ? "border-slate-800 bg-[#0c0d14] shadow-2xl" : "border-slate-200 bg-white shadow-xl"
      }`}
    >
      {/* Simulation Stage Pills */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5 font-mono text-xs border-slate-800/60">
        <div className="flex items-center gap-2">
          <span className="text-slate-400 font-medium">Incident Stage:</span>
          <span
            className={`rounded-full px-3 py-1 font-semibold text-[11px] ${
              simMode === "normal"
                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                : simMode === "impact"
                ? "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                : "bg-rose-500/15 text-rose-400 border border-rose-500/30"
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
            className={`rounded-full px-3.5 py-1.5 font-medium transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-95 cursor-pointer text-xs ${
              simMode === "normal"
                ? "bg-emerald-600 text-white shadow-sm hover:shadow"
                : isDark
                ? "border border-slate-800 bg-slate-900/60 text-slate-300 hover:text-white hover:bg-slate-800"
                : "border border-slate-200 bg-slate-50 text-slate-700 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            Nominal
          </button>
          <button
            type="button"
            onClick={() => setSimMode("impact")}
            className={`rounded-full px-3.5 py-1.5 font-medium transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-95 cursor-pointer text-xs ${
              simMode === "impact"
                ? "bg-amber-600 text-white shadow-sm hover:shadow"
                : isDark
                ? "border border-slate-800 bg-slate-900/60 text-slate-300 hover:text-white hover:bg-slate-800"
                : "border border-slate-200 bg-slate-50 text-slate-700 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            Simulate Fall
          </button>
          <button
            type="button"
            onClick={() => setSimMode("sos")}
            className={`rounded-full px-3.5 py-1.5 font-medium transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-95 cursor-pointer text-xs ${
              simMode === "sos"
                ? "bg-rose-600 text-white shadow-sm hover:shadow"
                : isDark
                ? "border border-slate-800 bg-slate-900/60 text-slate-300 hover:text-white hover:bg-slate-800"
                : "border border-slate-200 bg-slate-50 text-slate-700 hover:text-slate-900 hover:bg-slate-100"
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
                <span className="font-mono text-xs font-semibold text-emerald-400">
                  All Sensors Nominal · Local Buffer Secure
                </span>
              </div>
              <p className={`mt-2.5 text-sm leading-relaxed ${isDark ? "text-slate-300" : "text-slate-600"}`}>
                Continuous biometric and spatial metrics are locked inside on-device SQLite. Background radio transmission is paused until an authorized emergency occurs.
              </p>

              <div className="mt-6 grid grid-cols-3 gap-3 font-mono text-xs">
                <div className={`rounded-xl border p-3.5 ${isDark ? "border-slate-800/80 bg-slate-950/40" : "border-slate-200 bg-slate-50"}`}>
                  <div className="text-[10px] text-slate-500">HEART RATE</div>
                  <div className="mt-1 text-xl font-bold text-emerald-400">74 BPM</div>
                  <div className="text-[9px] text-slate-400">Optical PPG</div>
                </div>

                <div className={`rounded-xl border p-3.5 ${isDark ? "border-slate-800/80 bg-slate-950/40" : "border-slate-200 bg-slate-50"}`}>
                  <div className="text-[10px] text-slate-500">BLOOD SPO2</div>
                  <div className="mt-1 text-xl font-bold text-cyan-400">99%</div>
                  <div className="text-[9px] text-slate-400">Steady</div>
                </div>

                <div className={`rounded-xl border p-3.5 ${isDark ? "border-slate-800/80 bg-slate-950/40" : "border-slate-200 bg-slate-50"}`}>
                  <div className="text-[10px] text-slate-500">KINEMATICS</div>
                  <div className="mt-1 text-xl font-bold text-blue-400">0.98g</div>
                  <div className="text-[9px] text-slate-400">Rest Posture</div>
                </div>
              </div>
            </div>
          )}

          {simMode === "impact" && (
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-2.5 w-2.5 rounded-full bg-amber-500" />
                <span className="font-mono text-xs font-semibold text-amber-400">
                  3.84g Impact Shock · 30-Second Cancel Window
                </span>
              </div>
              <p className={`mt-2.5 text-sm leading-relaxed ${isDark ? "text-slate-300" : "text-slate-600"}`}>
                Kinematic shock exceeded 3.0g followed by horizontal repose. Wrist haptic alert active to allow conscious cancellation.
              </p>

              <div className="mt-5 rounded-2xl border border-amber-500/30 bg-amber-950/15 p-4">
                <div className="flex items-center justify-between font-mono text-xs text-amber-300">
                  <span>Haptic Cancel Timer:</span>
                  <span className="text-lg font-bold text-amber-400">{simTimer}s</span>
                </div>
                <div className="mt-2.5 w-full bg-slate-800/60 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-amber-500 h-full transition-all duration-1000 ease-linear"
                    style={{ width: `${(simTimer / 30) * 100}%` }}
                  />
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2.5 font-mono text-xs">
                  <button
                    type="button"
                    onClick={() => setSimMode("normal")}
                    className="rounded-full bg-emerald-600 px-4 py-1.5 font-medium text-white hover:bg-emerald-500 hover:-translate-y-0.5 hover:shadow active:translate-y-0 active:scale-95 transition-all duration-200 cursor-pointer shadow-sm"
                  >
                    I&apos;m Okay (Cancel)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimMode("sos")}
                    className="rounded-full bg-rose-600 px-4 py-1.5 font-medium text-white hover:bg-rose-500 hover:-translate-y-0.5 hover:shadow active:translate-y-0 active:scale-95 transition-all duration-200 cursor-pointer shadow-sm"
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
                <span className="font-mono text-xs font-semibold text-rose-400">
                  Emergency Beacon Active · LoRa Mesh Broadcasting
                </span>
              </div>
              <p className={`mt-2.5 text-sm leading-relaxed ${isDark ? "text-slate-300" : "text-slate-600"}`}>
                Emergency package transmitted with Ed25519 signature, satellite coordinates, and preceding 6-hour vital summary.
              </p>

              <div className="mt-5 space-y-2 font-mono text-xs">
                <div className="flex items-center justify-between rounded-lg border border-rose-500/20 bg-rose-950/20 px-3 py-2 text-rose-300">
                  <span>Coordinates:</span>
                  <span className="font-medium">45.8326° N, 6.8652° E</span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-rose-500/20 bg-rose-950/20 px-3 py-2 text-rose-300">
                  <span>Authentication:</span>
                  <span className="font-medium">Ed25519 Signature Verified</span>
                </div>
              </div>

              <div className="mt-5">
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-lg bg-rose-600 hover:bg-rose-500 px-5 py-2 font-mono text-xs font-semibold text-white shadow-md transition"
                >
                  <span>Open Rescue Dashboard</span>
                  <IoArrowForwardOutline className="h-3.5 w-3.5" />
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
                ? "border-amber-500/50 bg-slate-950/90 shadow-[0_0_24px_rgba(245,158,11,0.2)]"
                : "border-rose-500/60 bg-slate-950/90 shadow-[0_0_28px_rgba(225,29,72,0.25)]"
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
              <span className="mt-1 font-mono text-[9px] text-white bg-slate-900/90 px-1.5 py-0.5 rounded border border-white/10">
                Hiker_01
              </span>
            </div>

            {/* Drone Relay Node */}
            <div className="absolute top-14 right-16 z-10 flex flex-col items-center font-mono text-[8px] text-cyan-300">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
              <span className="bg-slate-900/80 px-1 rounded mt-0.5">Ridge_Relay</span>
            </div>

            {/* SAR Basecamp Node */}
            <div className="absolute bottom-14 left-16 z-10 flex flex-col items-center font-mono text-[8px] text-blue-300">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
              <span className="bg-slate-900/80 px-1 rounded mt-0.5">Basecamp_HQ</span>
            </div>

            <span className="absolute top-2.5 font-mono text-[8px] text-emerald-500/50">15 km Range</span>
            <span className="absolute bottom-2.5 font-mono text-[8px] text-emerald-500/50">LoRa Mesh</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   8.5. SWAAS PROBLEM VS SOLUTION SECTION (MISSION-CRITICAL BREAKDOWN)
   ========================================================================= */
function SwaasProblemSolutionSection({ isDark = true }) {
  return (
    <section
      id="problem-solution"
      className={`relative z-10 border-b px-4 py-20 sm:px-6 sm:py-24 lg:px-8 transition-colors duration-500 ${
        isDark ? "border-white/[0.06] bg-[#070D1B]/80" : "border-slate-200/80 bg-slate-50/80"
      }`}
    >
      <div className="mx-auto max-w-7xl">
        <div className="max-w-2xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#00D4FF]/30 bg-[#00D4FF]/10 px-3.5 py-1 font-mono text-xs font-medium text-[#00D4FF]">
            <IoAlertCircleOutline className="h-4 w-4" />
            <span>THE WILDERNESS SAFETY PROBLEM VS SOLUTION</span>
          </div>
          <h2
            className={`mt-3.5 text-2xl sm:text-4xl font-extrabold tracking-tight ${
              isDark ? "text-white" : "text-slate-900"
            }`}
          >
            Why Traditional Distress Beacons Fail in the Field
          </h2>
          <p
            className={`mt-3 text-sm sm:text-base leading-relaxed ${
              isDark ? "text-slate-400" : "text-slate-600"
            }`}
          >
            Commercial smartwatches and satellite trackers require manual button pushes, recurring subscriptions, or clear cell signals. SWAAS solves this with autonomous edge detection.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* Left: The Critical Problem */}
          <div
            className={`rounded-3xl border p-6 sm:p-8 ${
              isDark
                ? "border-rose-900/60 bg-[#140a10] shadow-xl"
                : "border-rose-200 bg-rose-50"
            }`}
          >
            <div className="flex items-center gap-2 font-mono text-xs font-semibold text-rose-400">
              <span className="flex h-2 w-2 rounded-full bg-rose-500" />
              <span>THE PROBLEM · TRADITIONAL WEARABLES</span>
            </div>
            <h3
              className={`mt-3 text-lg sm:text-xl font-bold tracking-tight ${
                isDark ? "text-rose-100" : "text-rose-900"
              }`}
            >
              Minutes Lost in Cellular Dead Zones
            </h3>
            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-400">
              Standard smartwatches require cellular reception or manual button presses—failing during unconscious falls.
            </p>

            <div className="mt-5 space-y-3 font-mono text-xs">
              <div className="flex items-center gap-2.5 text-slate-300">
                <IoTimeOutline className="h-4 w-4 text-rose-400 shrink-0" />
                <span>Requires manual SOS button activation</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-300">
                <IoAlertCircleOutline className="h-4 w-4 text-rose-400 shrink-0" />
                <span>100% reliant on cellular network coverage</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-300">
                <IoAlertCircleOutline className="h-4 w-4 text-rose-400 shrink-0" />
                <span>Frequent false alarms with no haptic cancel</span>
              </div>
            </div>
          </div>

          {/* Right: The SWAAS Solution */}
          <div
            className={`rounded-3xl border p-6 sm:p-8 ${
              isDark
                ? "border-cyan-800/60 bg-[#061424] shadow-xl"
                : "border-cyan-200 bg-cyan-50"
            }`}
          >
            <div className="flex items-center gap-2 font-mono text-xs font-semibold text-[#00D4FF]">
              <span className="flex h-2 w-2 rounded-full bg-cyan-400" />
              <span>THE SOLUTION · TRAILGUARD SWAAS</span>
            </div>
            <h3
              className={`mt-3 text-lg sm:text-xl font-bold tracking-tight ${
                isDark ? "text-white" : "text-slate-900"
              }`}
            >
              Under 60-Second Autonomous Dispatch
            </h3>
            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-300">
              On-wrist kinematics paired with 15 km LoRa mesh radio directly alerts rescuers—no cell towers required.
            </p>

            <div className="mt-5 space-y-3 font-mono text-xs">
              <div className="flex items-center gap-2.5 text-slate-200">
                <IoCheckmarkCircleOutline className="h-4 w-4 text-[#00D4FF] shrink-0" />
                <span>Autonomous 3-stage fall confirmation (&gt;3.0g)</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-200">
                <IoCheckmarkCircleOutline className="h-4 w-4 text-[#00D4FF] shrink-0" />
                <span>15 km LoRa mesh network reach to basecamp</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-200">
                <IoCheckmarkCircleOutline className="h-4 w-4 text-[#00D4FF] shrink-0" />
                <span>30s vibrating wrist cancel to dismiss false trips</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* =========================================================================
   8.7. SAR MOUNTAIN EXTRACTION & AIRBORNE RAPID RESPONSE SECTION
   ========================================================================= */
function SarAirborneExtractionSection({ isDark = true }) {
  return (
    <section
      id="sar-extraction"
      className={`relative z-10 border-b px-4 py-20 sm:px-6 sm:py-24 lg:px-8 transition-colors duration-500 ${
        isDark ? "border-white/[0.06] bg-[#060810]/70" : "border-slate-200/80 bg-slate-50/70"
      }`}
    >
      <div className="mx-auto max-w-7xl">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 font-mono text-xs text-amber-400 font-medium">
            <IoShieldCheckmarkOutline className="h-4 w-4" />
            <span>Mountain Search & Rescue (SAR) Support</span>
          </div>
          <h2
            className={`mt-2.5 text-2xl sm:text-4xl font-extrabold tracking-tight ${
              isDark ? "text-white" : "text-slate-900"
            }`}
          >
            Direct Handshake with Mountain Rescue Teams
          </h2>
          <p
            className={`mt-2.5 text-sm sm:text-base leading-relaxed ${
              isDark ? "text-slate-400" : "text-slate-600"
            }`}
          >
            When an uncancelled fall occurs, TrailGuard dispatches cryptographic coordinates directly to regional emergency responders with zero reliance on consumer cellular towers.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Real Photograph with Taste-Skill Micro-Hover Zoom */}
          <div className="lg:col-span-7">
            <div
              className={`group relative overflow-hidden rounded-[var(--card-radius)] border transition-all duration-500 ${
                isDark
                  ? "border-slate-800 bg-[#0c0d16] shadow-[0_20px_60px_rgba(0,0,0,0.6)]"
                  : "border-slate-200 bg-white shadow-xl"
              }`}
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden">
                <img
                  src={sarHelicopterImg}
                  alt="Mountain Search and Rescue Helicopter"
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  loading="lazy"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060810] via-transparent to-transparent opacity-80" />

                {/* Telemetry Tag */}
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-slate-200">
                  <div className="flex items-center gap-2 rounded-lg bg-black/70 px-3 py-1.5 border border-white/10">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    <span className="font-medium">Airborne SAR Unit · Standby</span>
                  </div>
                  <div className="hidden sm:flex items-center gap-1.5 rounded-lg bg-black/70 px-3 py-1.5 border border-white/10 text-slate-300">
                    <span>Mountain Flight Coordination</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Tactical Specs List */}
          <div className="lg:col-span-5 space-y-4">
            <div
              className={`rounded-[var(--radius-xl)] border p-5 transition-all ${
                isDark ? "border-slate-800 bg-[#0c0d16]" : "border-slate-200 bg-white"
              }`}
            >
              <div className="flex items-center justify-between font-mono text-xs text-cyan-400 font-semibold">
                <span>01 · AUTONOMOUS DISPATCH</span>
                <span>&lt; 60 SECONDS</span>
              </div>
              <h3 className={`mt-2 text-base font-bold ${isDark ? "text-white" : "text-slate-900"}`}>
                Zero Cellular Latency
              </h3>
              <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                Emergency beacon routes over 868MHz LoRa mesh hops, bypassing downed mobile cell towers to notify SAR coordinators instantly.
              </p>
            </div>

            <div
              className={`rounded-[var(--radius-xl)] border p-5 transition-all ${
                isDark ? "border-slate-800 bg-[#0c0d16]" : "border-slate-200 bg-white"
              }`}
            >
              <div className="flex items-center justify-between font-mono text-xs text-emerald-400 font-semibold">
                <span>02 · BIOMETRIC TRIAGE</span>
                <span>FAIL-CLOSED AUDIT</span>
              </div>
              <h3 className={`mt-2 text-base font-bold ${isDark ? "text-white" : "text-slate-900"}`}>
                Pre-Arrival Vital Trends
              </h3>
              <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                Flight medics receive preceding 6-hour SpO2 and cardiac trends so triage preparation begins before the aircraft touches down.
              </p>
            </div>

            <div
              className={`rounded-[var(--radius-xl)] border p-5 transition-all ${
                isDark ? "border-slate-800 bg-[#0c0d16]" : "border-slate-200 bg-white"
              }`}
            >
              <div className="flex items-center justify-between font-mono text-xs text-amber-400 font-semibold">
                <span>03 · MULTI-CONSTELLATION GNSS</span>
                <span>2.5M RADIAL ACCURACY</span>
              </div>
              <h3 className={`mt-2 text-base font-bold ${isDark ? "text-white" : "text-slate-900"}`}>
                Granite Ravine Fix
              </h3>
              <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                NEO-6M satellite lock locks pin-point rescue coordinates even under heavy alpine tree cover and steep rock walls.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* =========================================================================
   8.8. CINEMATIC 3D SAR HELICOPTER FLYBY ENGINE (MOVIE / GAME CUTSCENE)
   ========================================================================= */
function CinematicHelicopterFlybyOverlay({ onComplete }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext ? canvas.getContext("2d") : null;
    if (!ctx) {
      const fallbackTimer = setTimeout(() => {
        if (onComplete) onComplete();
      }, 1200);
      return () => clearTimeout(fallbackTimer);
    }

    let animId;
    let width = (canvas.width = window.innerWidth || 1200);
    let height = (canvas.height = window.innerHeight || 800);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth || 1200;
      height = canvas.height = window.innerHeight || 800;
    };
    window.addEventListener("resize", handleResize);

    const startTime = performance.now();
    const duration = 1350; // 1.35 seconds cinematic flight sequence

    const render = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);

      ctx.clearRect(0, 0, width, height);

      // Deep cinematic night atmosphere with dynamic searchlight haze
      const bgGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.45,
        20,
        width * 0.5,
        height * 0.5,
        width * 0.85
      );
      bgGrad.addColorStop(0, "rgba(2, 6, 23, 0.94)");
      bgGrad.addColorStop(0.65, "rgba(2, 4, 10, 0.97)");
      bgGrad.addColorStop(1, "rgba(1, 2, 5, 1)");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // 3D Flight Trajectory Math (Movie / Game Engine Cutscene):
      // Swoops in dynamically from user's side (startX: 16% width, startY: 86% height),
      // banks smoothly toward center screen, then roars directly forward toward the camera!
      const startX = width * 0.16;
      const midX = width * 0.5;
      const curX = progress < 0.5 ? startX + (midX - startX) * (progress * 2) : midX;

      const startY = height * 0.86;
      const midY = height * 0.44;
      const curY =
        progress < 0.55
          ? startY - (startY - midY) * (progress / 0.55)
          : midY - (progress - 0.55) * 80;

      // 3D Perspective Scaling: accelerates into viewer's screen (0.4x -> 4.2x)
      const scale =
        progress < 0.65
          ? 0.42 + (progress / 0.65) * 0.78
          : 1.2 + Math.pow((progress - 0.65) / 0.35, 2.2) * 3.2;

      // 3D Banking Angles (Roll & Pitch)
      const rollAngle = progress < 0.5 ? -18 * (1 - progress / 0.5) : (progress - 0.5) * 8;

      // Draw Downwash Wind Shockwaves across the screen
      const downwashRings = 3;
      for (let i = 0; i < downwashRings; i++) {
        const ringProgress = (progress * 3.5 + i / downwashRings) % 1;
        const ringRadius = (50 + ringProgress * 320) * (scale * 0.7);
        const ringAlpha = (1 - ringProgress) * 0.25;
        ctx.beginPath();
        ctx.ellipse(curX, curY + 60 * scale, ringRadius, ringRadius * 0.32, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(56, 189, 248, ${ringAlpha})`;
        ctx.lineWidth = 2 * (1 - ringProgress);
        ctx.stroke();
      }

      // Volumetric Dual Searchlight Beams (Cutting through snowy alpine mist)
      const beamAngle = Math.PI * 0.48 + Math.sin(progress * Math.PI * 2) * 0.08;
      const beamLength = 480 * scale;
      const beamSpread = 140 * scale;

      const drawSearchlight = (offsetX) => {
        const originX = curX + offsetX * scale;
        const originY = curY + 25 * scale;
        const targetX1 = originX + Math.cos(beamAngle) * beamLength - beamSpread * 0.5;
        const targetY1 = originY + Math.sin(beamAngle) * beamLength;
        const targetX2 = originX + Math.cos(beamAngle) * beamLength + beamSpread * 0.5;
        const targetY2 = originY + Math.sin(beamAngle) * beamLength;

        const beamGrad = ctx.createLinearGradient(originX, originY, originX, originY + beamLength);
        beamGrad.addColorStop(0, "rgba(255, 255, 255, 0.85)");
        beamGrad.addColorStop(0.2, "rgba(224, 242, 254, 0.45)");
        beamGrad.addColorStop(0.65, "rgba(56, 189, 248, 0.15)");
        beamGrad.addColorStop(1, "rgba(2, 132, 199, 0)");

        ctx.beginPath();
        ctx.moveTo(originX, originY);
        ctx.lineTo(targetX1, targetY1);
        ctx.lineTo(targetX2, targetY2);
        ctx.closePath();
        ctx.fillStyle = beamGrad;
        ctx.fill();
      };

      drawSearchlight(-35);
      drawSearchlight(35);

      // Save Context for 3D Aircraft Rendering
      ctx.save();
      ctx.translate(curX, curY);
      ctx.rotate((rollAngle * Math.PI) / 180);
      ctx.scale(scale, scale);

      // High-Speed Spinning Rotor Blade Disc (Blur effect at 2800 RPM)
      const rotorAngle = elapsed * 0.09;
      const rotorRadius = 155;

      // Aerodynamic Rotor Wash Disc Blur
      ctx.beginPath();
      ctx.ellipse(0, -32, rotorRadius, 14, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(148, 163, 184, 0.2)";
      ctx.fill();
      ctx.strokeStyle = "rgba(203, 213, 225, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Individual Rotor Blades with Motion Blur
      for (let b = 0; b < 4; b++) {
        const bladeAng = rotorAngle + (b * Math.PI) / 2;
        const bx = Math.cos(bladeAng) * rotorRadius;
        const by = -32 + Math.sin(bladeAng) * 10;
        ctx.beginPath();
        ctx.moveTo(0, -32);
        ctx.lineTo(bx, by);
        ctx.strokeStyle = "rgba(226, 232, 240, 0.6)";
        ctx.lineWidth = 3.5;
        ctx.stroke();

        // High-vis safety orange blade tip markers
        ctx.beginPath();
        ctx.arc(bx, by, 4, 0, Math.PI * 2);
        ctx.fillStyle = "#F97316";
        ctx.fill();
      }

      // Rotor Mast, Hub & Swashplate
      ctx.fillStyle = "#334155";
      ctx.fillRect(-5, -34, 10, 14);
      ctx.beginPath();
      ctx.arc(0, -32, 7, 0, Math.PI * 2);
      ctx.fillStyle = "#475569";
      ctx.fill();

      // Tail Boom (Receding in 3D perspective)
      ctx.beginPath();
      ctx.moveTo(-16, -10);
      ctx.lineTo(-4, -65);
      ctx.lineTo(4, -65);
      ctx.lineTo(16, -10);
      ctx.closePath();
      ctx.fillStyle = "#0F172A";
      ctx.fill();
      ctx.strokeStyle = "#1E293B";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Vertical Tail Fin & Spinning Tail Rotor
      ctx.fillStyle = "#EA580C"; // Rescue Orange vertical fin
      ctx.fillRect(-2, -75, 4, 18);
      ctx.beginPath();
      ctx.ellipse(6, -72, 18, 5, rotorAngle * 1.5, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Fuselage Body (Authentic Front Profile - Airbus H145 SAR spec)
      const fuseGrad = ctx.createLinearGradient(-60, 0, 60, 0);
      fuseGrad.addColorStop(0, "#0F172A");
      fuseGrad.addColorStop(0.3, "#1E293B");
      fuseGrad.addColorStop(0.5, "#334155");
      fuseGrad.addColorStop(0.7, "#1E293B");
      fuseGrad.addColorStop(1, "#0F172A");

      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.bezierCurveTo(48, -22, 64, -2, 62, 28);
      ctx.bezierCurveTo(60, 52, 34, 64, 0, 64);
      ctx.bezierCurveTo(-34, 64, -60, 52, -62, 28);
      ctx.bezierCurveTo(-64, -2, -48, -22, 0, -22);
      ctx.closePath();
      ctx.fillStyle = fuseGrad;
      ctx.fill();
      ctx.strokeStyle = "#38BDF8";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // High-Visibility Emergency SAR Tactical Markings (International Rescue Orange)
      ctx.beginPath();
      ctx.moveTo(-45, 36);
      ctx.lineTo(0, 58);
      ctx.lineTo(45, 36);
      ctx.lineTo(38, 28);
      ctx.lineTo(0, 48);
      ctx.lineTo(-38, 28);
      ctx.closePath();
      ctx.fillStyle = "#F97316";
      ctx.fill();

      // Cockpit Windshield (Tinted Glass Canopy with Pilot HUD Glow)
      const glassGrad = ctx.createLinearGradient(0, -15, 0, 22);
      glassGrad.addColorStop(0, "rgba(56, 189, 248, 0.65)");
      glassGrad.addColorStop(0.6, "rgba(14, 116, 144, 0.4)");
      glassGrad.addColorStop(1, "rgba(15, 23, 42, 0.85)");

      // Port (Left) Windshield Pane
      ctx.beginPath();
      ctx.moveTo(-3, -14);
      ctx.lineTo(-44, -2);
      ctx.lineTo(-40, 20);
      ctx.lineTo(-3, 16);
      ctx.closePath();
      ctx.fillStyle = glassGrad;
      ctx.fill();
      ctx.strokeStyle = "#0284C7";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Starboard (Right) Windshield Pane
      ctx.beginPath();
      ctx.moveTo(3, -14);
      ctx.lineTo(44, -2);
      ctx.lineTo(40, 20);
      ctx.lineTo(3, 16);
      ctx.closePath();
      ctx.fillStyle = glassGrad;
      ctx.fill();
      ctx.strokeStyle = "#0284C7";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Pilot Cockpit Avionics Illumination (HUD green and cyber cyan)
      ctx.beginPath();
      ctx.arc(-22, 10, 5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(34, 197, 94, 0.75)";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(22, 10, 5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(56, 189, 248, 0.75)";
      ctx.fill();

      // Chin-Mounted FLIR / Electro-Optical Search Turret
      ctx.beginPath();
      ctx.arc(0, 46, 8, 0, Math.PI * 2);
      ctx.fillStyle = "#1E293B";
      ctx.fill();
      ctx.strokeStyle = "#64748B";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 46, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#0284C7";
      ctx.fill();

      // Heavy-Duty Tubular Landing Skids
      ctx.strokeStyle = "#94A3B8";
      ctx.lineWidth = 3.5;
      ctx.lineCap = "round";

      // Left Skid
      ctx.beginPath();
      ctx.moveTo(-52, 74);
      ctx.lineTo(-24, 74);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-38, 48);
      ctx.lineTo(-38, 74);
      ctx.stroke();

      // Right Skid
      ctx.beginPath();
      ctx.moveTo(24, 74);
      ctx.lineTo(52, 74);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(38, 48);
      ctx.lineTo(38, 74);
      ctx.stroke();

      // Aviation Navigation Strobe Lights
      // Port Red Beacon
      ctx.beginPath();
      ctx.arc(-58, 26, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#EF4444";
      ctx.fill();

      // Starboard Green Beacon
      ctx.beginPath();
      ctx.arc(58, 26, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#22C55E";
      ctx.fill();

      // Anti-Collision Pulsing White Strobe
      if (Math.floor(elapsed / 180) % 2 === 0) {
        ctx.beginPath();
        ctx.arc(0, -34, 5, 0, Math.PI * 2);
        ctx.fillStyle = "#FFFFFF";
        ctx.fill();
      }

      ctx.restore();

      // Flash/Bloom effect on apex transition
      if (progress > 0.82) {
        const flashAlpha = Math.min(1, (progress - 0.82) / 0.18);
        ctx.fillStyle = `rgba(0, 212, 255, ${flashAlpha * 0.45})`;
        ctx.fillRect(0, 0, width, height);
      }

      if (progress < 1) {
        animId = requestAnimationFrame(render);
      } else {
        if (onComplete) onComplete();
      }
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
    };
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-[150] pointer-events-none overflow-hidden flex items-center justify-center">
      <canvas ref={canvasRef} className="w-full h-full object-cover" />

      {/* SAR Dispatch Telemetry Overlay */}
      <div className="absolute top-6 left-6 text-xs text-cyan-400 font-semibold tracking-wider flex items-center gap-2.5 bg-black/80 px-4 py-2 rounded-lg border border-cyan-500/30">
        <span className="h-2 w-2 rounded-full bg-emerald-400" />
        <span>SAR Airborne Dispatch · Routing</span>
      </div>

      <div className="absolute bottom-8 font-mono text-xs text-slate-300 tracking-wider bg-black px-5 py-2 rounded-full border border-slate-700">
        TRANSFERRING TO SECURE ACCOUNT REGISTRATION...
      </div>
    </div>
  );
}

/* =========================================================================
   9. MAIN LANDING COMPONENT (FULL-PAGE LIVING ATMOSPHERE & SEAMLESS 60FPS)
   ========================================================================= */
export default function Landing() {
  const { theme, toggleTheme, isDark } = useTheme();
  const navigate = useNavigate();
  const [faqOpenIndex, setFaqOpenIndex] = useState(0);
  const [activeSection, setActiveSection] = useState("overview");
  const [isHelicopterLaunching, setIsHelicopterLaunching] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const handleStartTrial = (e) => {
    e?.preventDefault();
    if (isHelicopterLaunching) return;
    setIsHelicopterLaunching(true);
  };

  const handleHelicopterComplete = () => {
    navigate("/pilot");
  };

  useEffect(() => {
    const handleScroll = () => {
      const sectionIds = [
        "overview",
        "problem-solution",
        "how-it-works",
        "sensors",
        "mesh",
        "sar-extraction",
        "simulator",
        "privacy",
        "engineering",
        "faq",
      ];
      const scrollPos = window.scrollY + 140;
      for (const sectionId of sectionIds) {
        const el = document.getElementById(sectionId);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPos >= top && scrollPos < top + height) {
            setActiveSection(sectionId);
            break;
          }
        }
      }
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
    { id: "#overview", label: "Overview", key: "overview" },
    { id: "#problem-solution", label: "Problem/Solution", key: "problem-solution" },
    { id: "#how-it-works", label: "How It Works", key: "how-it-works" },
    { id: "#sensors", label: "Sensors", key: "sensors" },
    { id: "#mesh", label: "LoRa Mesh", key: "mesh" },
    { id: "#sar-extraction", label: "SAR Unit", key: "sar-extraction" },
    { id: "#simulator", label: "Simulator", key: "simulator" },
    { id: "#privacy", label: "Privacy", key: "privacy" },
    { id: "#engineering", label: "RFCs", key: "engineering" },
    { id: "#faq", label: "FAQ", key: "faq" },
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
    <div
      className={`relative min-h-screen transition-colors duration-500 ${
        isDark ? "bg-[#070D1B] text-slate-100" : "bg-[#F8FAFC] text-slate-900"
      }`}
    >
      {/* Floating Navigation Bar */}
      <header className="sticky top-4 z-50 px-4 sm:px-6 lg:px-8">
        <div
          className={`mx-auto max-w-5xl border px-5 py-2.5 transition-all duration-300 ${
            menuOpen ? "rounded-3xl" : "rounded-full"
          } ${
            isDark
              ? "border-slate-800 bg-[#0c0d16] text-slate-200 shadow-2xl"
              : "border-slate-200 bg-white text-slate-800 shadow-md"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <Link to="/" className="flex items-center gap-2.5 group" onClick={() => setMenuOpen(false)}>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-600 text-xs font-bold text-white shadow-sm">
                🛡
              </span>
              <div className="flex flex-col">
                <span className="text-sm font-bold tracking-tight font-sans">
                  TRAIL<span className="text-teal-400">GUARD</span>
                </span>
                <span className={`text-[8px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                  SWAAS · Autonomous Safety
                </span>
              </div>
            </Link>

            {/* Tactical Brand Telemetry Indicator (Navigation as Brand Identity) */}
            <div className="hidden lg:flex items-center gap-2 rounded-full border border-teal-500/30 bg-teal-500/10 px-3 py-1 font-mono text-[10px] text-teal-400 font-bold tracking-wider uppercase">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-400"></span>
              </span>
              <span>LoRa 868MHz Mesh Online</span>
            </div>

            <nav
              className={`hidden items-center gap-1 font-mono text-xs font-medium xl:flex ${
                isDark ? "text-slate-400" : "text-slate-600"
              }`}
              aria-label="Page sections"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.key;
                return (
                  <a
                    key={item.id}
                    href={item.id}
                    onClick={(e) => smoothScrollTo(e, item.id)}
                    className={`rounded-full px-3 py-1 transition-all duration-300 cursor-pointer ${
                      isActive
                        ? isDark
                          ? "bg-[#00D4FF]/15 text-[#00D4FF] font-semibold"
                          : "bg-cyan-100 text-cyan-900 font-semibold"
                        : isDark
                        ? "hover:text-white hover:bg-white/5"
                        : "hover:text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
            </nav>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-medium ${
                  isDark
                    ? "border-slate-800 bg-slate-900/70 text-slate-300"
                    : "border-slate-200 bg-white text-slate-700"
                }`}
              >
                {isDark ? <IoSunnyOutline className="h-3.5 w-3.5 text-amber-400" /> : <IoMoonOutline className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{isDark ? "LIGHT MODE" : "DARK MODE"}</span>
              </button>

              <Link
                to="/login"
                onMouseEnter={() => prefetchRoute("/login")}
                onFocus={() => prefetchRoute("/login")}
                className={`hidden rounded-full border px-3.5 py-1 font-mono text-xs font-medium sm:inline-block ${
                  isDark ? "border-slate-800 text-slate-300" : "border-slate-200 text-slate-700"
                }`}
              >
                Login
              </Link>

              <Link
                to="/dashboard"
                onMouseEnter={() => prefetchRoute("/dashboard")}
                onFocus={() => prefetchRoute("/dashboard")}
                className="hidden items-center gap-1.5 rounded-full bg-[#00D4FF] px-4 py-1.5 font-mono text-xs font-bold text-[#070D1B] sm:flex"
              >
                <span className="lg:hidden">Dashboard</span>
                <span className="hidden lg:inline">Access Web Dashboard</span>
              </Link>

              <button
                type="button"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-700 xl:hidden"
                aria-expanded={menuOpen}
                aria-controls="landing-menu"
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                onClick={() => setMenuOpen((open) => !open)}
              >
                {menuOpen ? <IoCloseOutline className="h-4 w-4" /> : <IoMenuOutline className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {menuOpen && (
            <nav id="landing-menu" className="mt-3 flex flex-col gap-1 border-t border-white/10 pt-3 xl:hidden" aria-label="Page sections">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.id}
                  href={item.id}
                  onClick={(e) => {
                    smoothScrollTo(e, item.id);
                    setMenuOpen(false);
                  }}
                  className="rounded-xl px-3 py-2 text-sm font-medium hover:bg-white/5"
                >
                  {item.label}
                </a>
              ))}
              <Link to="/login" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-2 text-sm sm:hidden">
                Operator login
              </Link>
              <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-2 text-sm sm:hidden">
                Access dashboard
              </Link>
            </nav>
          )}
        </div>
      </header>

      {/* Hero Section (Photo-Driven & Focused Hero Framework) */}
      <section
        id="overview"
        className="relative z-10 border-b px-4 pt-20 pb-24 sm:px-6 sm:pt-28 sm:pb-32 lg:px-8 overflow-hidden min-h-[620px] flex items-center"
      >
        {/* Subtle Physical Material Texture (Tactical Dot Grid Background) */}
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(#2dd4bf15_1px,transparent_1px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_20%,#000_70%,transparent_100%)] opacity-40 pointer-events-none" />

        <div className="relative z-10 mx-auto max-w-7xl w-full">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              {/* Tactical Eyebrow */}
              <div
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 font-mono text-xs font-semibold backdrop-blur-md ${
                  isDark
                    ? "border-teal-500/30 bg-teal-500/10 text-teal-300"
                    : "border-teal-200 bg-teal-50/80 text-teal-800"
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
                <span>Autonomous Fall Rescue · 15 km LoRa Mesh · Zero Cellular</span>
              </div>

              {/* Bold Headline in High-Contrast Negative Space */}
              <h1
                className={`mt-4 max-w-[680px] text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-black tracking-tight leading-[1.08] [text-wrap:balance] ${
                  isDark ? "text-white" : "text-slate-900"
                }`}
              >
                Off-Grid Telemetry and Fall Rescue for Wilderness Operations
              </h1>

              {/* Supporting Subheading Clarifying Purpose & Privacy */}
              <p className={`mt-4 max-w-[540px] text-base leading-relaxed sm:text-lg [text-wrap:pretty] ${
                isDark ? "text-slate-300" : "text-slate-600"
              }`}>
                Autonomous on-body kinematic fall detection and 15 km LoRa mesh telemetry for backcountry operators and lone hikers. 100% private on-device processing.
              </p>

              {/* Primary Call-to-Action + Secondary Live Simulator */}
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={handleStartTrial}
                  onMouseEnter={() => prefetchRoute("/register")}
                  onFocus={() => prefetchRoute("/register")}
                  className="group relative inline-flex items-center gap-3 rounded-xl bg-teal-400 px-7 py-3.5 text-sm sm:text-base font-bold text-[#070D1B] shadow-[0_0_30px_rgba(45,212,191,0.3)] transition-all duration-300 hover:bg-teal-300 hover:-translate-y-0.5 hover:shadow-[0_0_40px_rgba(45,212,191,0.45)] active:translate-y-0 active:scale-[0.98] cursor-pointer"
                >
                  <span>Create Operator Account</span>
                  <IoArrowForwardOutline className="text-lg transition-transform duration-300 group-hover:translate-x-1" />
                </button>

                <a
                  href="#simulator"
                  onClick={(e) => smoothScrollTo(e, "#simulator")}
                  className={`inline-flex items-center gap-2 rounded-xl border px-6 py-3.5 text-sm font-semibold transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-[0.98] cursor-pointer ${
                    isDark
                      ? "border-slate-800 bg-slate-900/60 text-slate-200 hover:bg-slate-800 hover:text-white hover:border-slate-700"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <IoRadioOutline className="h-4 w-4 text-teal-400" />
                  <span>Launch Live Simulator</span>
                </a>
              </div>

              {/* Risk Reversals & Operational Guarantees */}
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-mono text-slate-400">
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
                  Free account signup, no card
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
                  Hardware pairing via Web Bluetooth
                </span>
                <Link to="/compliance" className="underline decoration-slate-600 underline-offset-2 hover:text-teal-400">
                  Certification status
                </Link>
              </div>

              {/* Floating Indicators */}
              <div className={`mt-10 grid grid-cols-2 gap-4 border-t pt-7 sm:grid-cols-4 font-mono ${
                isDark ? "border-white/10" : "border-slate-200/80"
              }`}>
                <div>
                  <div className="text-xl font-bold text-[#00D4FF]">15 km</div>
                  <div className={`text-[11px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>LoRa Mesh</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-emerald-400">&lt; 3.0g</div>
                  <div className={`text-[11px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>Kinematic Threshold</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-blue-400">100%</div>
                  <div className={`text-[11px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>Local Privacy</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-amber-400">Zero</div>
                  <div className={`text-[11px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>Cellular Dependent</div>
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

      {/* Telemetry Ticker Strip */}
      <TelemetryMarqueeStrip isDark={isDark} />

      {/* SWAAS Problem vs Solution Section */}
      <SwaasProblemSolutionSection isDark={isDark} />

      {/* How It Works 3-Step Timeline */}
      <HowItWorksSection isDark={isDark} />

      {/* Interactive Bento Grid (Sensor Specifications) */}
      <section
        id="sensors"
        className={`relative z-10 border-b px-4 py-20 sm:px-6 sm:py-24 lg:px-8 transition-colors duration-500 ${
          isDark ? "border-white/[0.06]" : "border-slate-200/80"
        }`}
      >
        <div className="mx-auto max-w-7xl">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 font-mono text-xs text-cyan-400 font-medium">
              <IoHardwareChipOutline className="h-4 w-4" />
              <span>Hardware Specification</span>
            </div>
            <h2 className={`mt-2.5 text-2xl sm:text-3xl font-semibold tracking-tight ${
              isDark ? "text-white" : "text-slate-900"
            }`}>
              Embedded Wearable Sensor & Edge Architecture
            </h2>
            <p className={`mt-2 text-sm leading-relaxed ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              Modular hardware architecture optimized for extreme battery life, long-range sub-GHz RF propagation, and zero-cloud dependence.
            </p>
          </div>

          <InteractiveBentoGrid isDark={isDark} />
        </div>
      </section>

      {/* Animated Beam Multi-Node Mesh Integration */}
      <section
        id="mesh"
        className={`relative z-10 border-b px-4 py-20 sm:px-6 sm:py-24 lg:px-8 transition-colors duration-500 ${
          isDark ? "border-white/[0.06] bg-[#07080c]/60" : "border-slate-200/80 bg-slate-50/70"
        }`}
      >
        <div className="mx-auto max-w-7xl">
          <AnimatedBeamMeshDiagram isDark={isDark} />
        </div>
      </section>

      {/* Mountain SAR Airborne Rapid Response Section */}
      <SarAirborneExtractionSection isDark={isDark} />

      {/* Simulator Section with 360° Rotating Radar */}
      <section
        id="simulator"
        className={`relative z-10 border-b px-4 py-20 sm:px-6 sm:py-24 lg:px-8 transition-colors duration-500 ${
          isDark ? "border-white/[0.06]" : "border-slate-200/80"
        }`}
      >
        <div className="mx-auto max-w-7xl">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 font-mono text-xs text-cyan-400 font-medium">
              <IoRadioOutline className="h-4 w-4" />
              <span>Interactive Incident Simulator</span>
            </div>
            <h2 className={`mt-2.5 text-2xl sm:text-3xl font-semibold tracking-tight ${
              isDark ? "text-white" : "text-slate-900"
            }`}>
              Autonomous Fall Detection & Dispatch
            </h2>
            <p className={`mt-2 text-sm leading-relaxed ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              Test the real-time kinematic fallback engine and 360° LoRa mesh radar terminal that triggers during emergency falls.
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
        className={`relative z-10 border-b px-4 py-20 sm:px-6 sm:py-24 lg:px-8 transition-colors duration-500 ${
          isDark ? "border-white/[0.06] bg-[#07080c]/60" : "border-slate-200/80 bg-slate-50/70"
        }`}
      >
        <div className="mx-auto max-w-7xl">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 font-mono text-xs text-cyan-400 font-medium">
              <IoLockClosedOutline className="h-4 w-4" />
              <span>Complete Biometric Privacy</span>
            </div>
            <h2 className={`mt-2.5 text-2xl sm:text-3xl font-semibold tracking-tight ${
              isDark ? "text-white" : "text-slate-900"
            }`}>
              Zero-Surveillance Privacy
            </h2>
            <p className={`mt-2 text-sm leading-relaxed ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              TrailGuard is an emergency coordinator, never a commercial tracker. Your biometric privacy is absolute.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              {
                title: "Local-First 7-Day Buffer",
                tag: "Invariant 01",
                desc: "Continuous vitals and motion stay on-device in encrypted SQLite. Auto-purges after 7 days with zero cloud streaming.",
              },
              {
                title: "Emergency 6-Hour Window",
                tag: "Invariant 02",
                desc: "Cloud sync activates only during an authorized emergency, strictly capped to the incident plus preceding 6 hours.",
              },
              {
                title: "Fail-Closed Security Audit",
                tag: "Invariant 03",
                desc: "Responder data access writes an immutable audit log before reading. If the log fails, data access halts immediately.",
              },
            ].map((pillar) => (
              <div
                key={pillar.title}
                className={`rounded-2xl border p-5 ${
                  isDark ? "border-slate-800 bg-[#0c0d14]" : "border-slate-200 bg-white shadow-xs"
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px] text-cyan-400 font-medium">
                  <span>{pillar.tag}</span>
                  <IoLockClosedOutline className="h-3.5 w-3.5" />
                </div>
                <h3 className={`mt-3 text-sm font-semibold tracking-tight ${
                  isDark ? "text-white" : "text-slate-900"
                }`}>
                  {pillar.title}
                </h3>
                <p className={`mt-2 text-xs leading-relaxed ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                  {pillar.desc}
                </p>
                {pillar.tag === "Invariant 01" && (
                  <Link to="/privacy" className="mt-3 inline-block text-xs font-medium text-cyan-400 hover:underline">
                    Read the privacy policy →
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Engineering RFCs & Architecture Decision Records */}
      <EngineeringRfcSection isDark={isDark} />

      {/* FAQ */}
      <section
        id="faq"
        className={`relative z-10 border-b px-4 py-20 sm:px-6 sm:py-24 lg:px-8 transition-colors duration-500 ${
          isDark ? "border-white/[0.06]" : "border-slate-200/80"
        }`}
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
            <div className="inline-flex items-center gap-2 font-mono text-xs text-cyan-400 font-medium mb-1.5">
              <IoShieldCheckmarkOutline className="h-4 w-4" />
              <span>Field Operations FAQ</span>
            </div>
            <h2 className={`text-2xl sm:text-3xl font-semibold tracking-tight ${
              isDark ? "text-white" : "text-slate-900"
            }`}>
              Operational & Technical Clarifications
            </h2>
          </div>

          <div className="mt-10 space-y-3">
            {faqs.map((faq, index) => {
              const isOpen = faqOpenIndex === index;
              return (
                <div
                  key={faq.q}
                  className={`rounded-2xl border transition-all duration-200 ${
                    isDark ? "border-white/[0.07] bg-[#0c0d14]/80" : "border-slate-200 bg-white shadow-xs"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setFaqOpenIndex(isOpen ? -1 : index)}
                    className="flex w-full items-center justify-between p-4.5 text-left font-sans text-sm font-medium tracking-tight cursor-pointer"
                  >
                    <span className={isDark ? "text-slate-200" : "text-slate-900"}>{faq.q}</span>
                    <IoChevronDownOutline
                      className={`h-4 w-4 text-cyan-400 transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className={`border-t px-4.5 pb-4.5 pt-2.5 text-xs leading-relaxed ${
                      isDark ? "border-slate-800/50 text-slate-400" : "border-slate-100 text-slate-600"
                    }`}>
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
      <footer className={`relative z-10 px-4 py-10 sm:px-6 lg:px-8 border-t font-mono text-xs ${
        isDark ? "border-white/[0.06] bg-[#06070a] text-slate-500" : "border-slate-200 bg-slate-100 text-slate-600"
      }`}>
        <div className="mx-auto max-w-7xl flex flex-col items-center justify-between gap-5 sm:flex-row">
          <div className="flex items-center gap-2.5">
            <span className="flex h-5 w-5 items-center justify-center rounded bg-cyan-600 text-[10px] font-bold text-white">
              🛡
            </span>
            <span className="font-medium text-slate-400">
              TRAILGUARD / SWAAS · Autonomous Wilderness Safety
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 text-[11px]">
            <Link to="/dashboard" className="hover:text-cyan-400 transition">
              Dashboard
            </Link>
            <Link to="/login" className="hover:text-cyan-400 transition">
              Login
            </Link>
            <Link to="/privacy" className="hover:text-cyan-400 transition">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-cyan-400 transition">
              Terms
            </Link>
            <Link to="/contact" className="hover:text-cyan-400 transition">
              Contact
            </Link>
            <Link to="/pricing" className="hover:text-cyan-400 transition">
              Pricing
            </Link>
            <Link to="/docs" className="hover:text-cyan-400 transition">
              Docs
            </Link>
            <Link to="/compliance" className="hover:text-cyan-400 transition">
              Compliance
            </Link>
            <a href="#overview" className="hover:text-cyan-400 transition">
              Back to Top
            </a>
          </div>

          <div className="text-[10px] text-slate-500">
            ESP32-S3 · LoRa SX1278 · MAX30100 · MPU6050 · MIT Licensed
          </div>
        </div>
      </footer>

      {/* Cinematic 3D SAR Rescue Helicopter Flyby (Movie/Game Engine Flight Arc) */}
      {isHelicopterLaunching && (
        <CinematicHelicopterFlybyOverlay onComplete={handleHelicopterComplete} />
      )}
    </div>
  );
}
