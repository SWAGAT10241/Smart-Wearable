import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import AppLayout from "../components/app/AppLayout";
import { useDevices } from "../context/DeviceContext";
import { maskDeviceId } from "../utils/masking";
import {
  IoShieldCheckmarkOutline,
  IoHardwareChipOutline,
  IoPhonePortraitOutline,
  IoRadioOutline,
  IoPulseOutline,
  IoCompassOutline,
  IoThermometerOutline,
  IoLockClosedOutline,
  IoLayersOutline,
  IoFlashOutline,
  IoCheckmarkCircleOutline,
  IoHeartOutline,
  IoLocationOutline,
  IoHelpBuoyOutline,
  IoRibbonOutline,
  IoCodeSlashOutline,
} from "react-icons/io5";

const SECTIONS = [
  { id: "overview", label: "Mission & Purpose", icon: IoShieldCheckmarkOutline },
  { id: "how-it-works", label: "How It Works", icon: IoLayersOutline },
  { id: "hardware", label: "Wearable Hardware", icon: IoHardwareChipOutline },
  { id: "privacy", label: "Privacy & Protection", icon: IoLockClosedOutline },
  { id: "credits", label: "Credits & Sources", icon: IoRibbonOutline },
];

export default function About() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const activeTab = SECTIONS.some((s) => s.id === tabParam) ? tabParam : "overview";

  const handleTabChange = (newTab) => {
    setSearchParams({ tab: newTab }, { replace: true });
  };

  const { selectedDevice } = useDevices();

  return (
    <AppLayout>
      <div className="mx-auto w-full max-w-5xl space-y-8 pb-12">
        {/* =========================================================================
            1. HERO BANNER: PHOTO-DRIVEN NEGATIVE SPACE & TACTICAL BACKDROP
            ========================================================================= */}
        <div className="relative overflow-hidden rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-10 shadow-[var(--shadow-card)] transition-all">
          {/* Subtle Tactical Grid Backdrop Texture */}
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(#2dd4bf15_1px,transparent_1px)] [background-size:20px_20px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,#000_70%,transparent_100%)] opacity-50 pointer-events-none" />

          <div className="relative z-10 flex flex-col gap-5">
            {/* Domain Telemetry Eyebrow */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-500/30 bg-teal-500/10 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-teal-400">
                <IoShieldCheckmarkOutline className="h-3.5 w-3.5" />
                SWAAS / TrailGuard Ecosystem
              </span>
              <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-surface-alt)] px-3 py-1 font-mono text-[11px] font-semibold text-[var(--color-text-secondary)]">
                Autonomous Wilderness Safety
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Off-Grid Ready · 15km LoRa
              </span>
            </div>

            {/* Editorial Headline */}
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-[var(--color-text)] [text-wrap:balance]">
                Protection That Goes Where Cell Towers Can't
              </h1>
              <p className="mt-3 max-w-3xl text-xs sm:text-sm lg:text-base leading-relaxed text-[var(--color-text-secondary)] [text-wrap:pretty]">
                TrailGuard (SWAAS) is an autonomous safety companion designed for lone hikers, mountaineers,
                and search-and-rescue teams. Combining real-time on-wrist biometrics, edge kinematic fall
                detection, and long-range sub-GHz mesh telemetry, TrailGuard ensures you never explore alone.
              </p>
            </div>

            {/* Quick Tactical Specs Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-[var(--color-border)] font-mono text-xs">
              <div className="flex items-center gap-2 text-[var(--color-text-secondary)]">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
                <span>868MHz LoRa Mesh</span>
              </div>
              <div className="flex items-center gap-2 text-[var(--color-text-secondary)]">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
                <span>Ed25519 Device Auth</span>
              </div>
              <div className="flex items-center gap-2 text-[var(--color-text-secondary)]">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
                <span>200Hz Edge IMU</span>
              </div>
              <div className="flex items-center gap-2 text-[var(--color-text-secondary)]">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
                <span>7-Day Local Buffer</span>
              </div>
            </div>
          </div>
        </div>

        {/* =========================================================================
            2. SEGMENTED TACTICAL TAB NAVIGATION
            ========================================================================= */}
        <nav
          className="flex items-center gap-2 border-b border-[var(--color-border)] pb-2 overflow-x-auto"
          aria-label="About sections"
        >
          {SECTIONS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleTabChange(id)}
                className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-teal-500/15 text-teal-400 border border-teal-500/30 shadow-xs"
                    : "text-[var(--color-text-secondary)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-alt)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* =========================================================================
            3. TAB CONTENTS
            ========================================================================= */}
        <div className="animate-in fade-in duration-200">
          {activeTab === "overview" && <OverviewTab />}
          {activeTab === "how-it-works" && <HowItWorksTab />}
          {activeTab === "hardware" && <HardwareTab selectedDevice={selectedDevice} />}
          {activeTab === "privacy" && <PrivacyTab />}
          {activeTab === "credits" && <CreditsTab />}
        </div>
      </div>
    </AppLayout>
  );
}

/* =========================================================
 * 1. OVERVIEW TAB: SYSTEM PILLARS & EXPEDITION SPECS
 * ======================================================= */

function OverviewTab() {
  const pillars = [
    {
      icon: IoRadioOutline,
      title: "Zero-Cellular Autonomy",
      spec: "15 km Sub-GHz Mesh",
      description:
        "Standard smartwatches stop working when cell signal drops. TrailGuard features an integrated long-range radio (LoRa) capable of beaconing distress signals directly to basecamps and rangers up to 15 kilometers away.",
    },
    {
      icon: IoPulseOutline,
      title: "Autonomous Fall Detection",
      spec: "200Hz Dynamic IMU",
      description:
        "High-rate motion tracking analyzes sudden impact g-forces (>3.0g), body orientation, and post-fall stillness to distinguish real emergencies from dropped backpacks, minimizing false alarms.",
    },
    {
      icon: IoHeartOutline,
      title: "Continuous Vitals Monitoring",
      spec: "PPG Infrared + Red",
      description:
        "Tracks your heart rate and blood oxygen levels (SpO₂) in real time. If fatigue, hypoxia, or abnormal vitals are detected at altitude, the system issues early advisory alerts.",
    },
    {
      icon: IoHelpBuoyOutline,
      title: "One-Touch Emergency SOS",
      spec: "Instant GNSS Dispatch",
      description:
        "A dedicated physical SOS button triggers an immediate emergency packet broadcasting your exact satellite coordinates, elevation, and latest vital signs to emergency contacts.",
    },
  ];

  return (
    <div className="space-y-6">
      {/* 4 System Pillars Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {pillars.map(({ icon: Icon, title, spec, description }) => (
          <div
            key={title}
            className="group relative flex flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-card)] transition-all hover:border-teal-500/40 hover:-translate-y-0.5"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-teal-500/30 bg-teal-500/15 text-teal-400 group-hover:scale-105 transition-transform">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface-alt)] px-2 py-0.5 font-mono text-[10px] font-bold text-teal-400 uppercase tracking-wider">
                  {spec}
                </span>
              </div>
              <h3 className="mt-4 text-base font-bold text-[var(--color-text)]">
                {title}
              </h3>
              <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[var(--color-text-secondary)]">
                {description}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Extreme Wilderness Metric Cards */}
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-card)]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-5">
          <h2 className="text-base sm:text-lg font-bold text-[var(--color-text)]">
            Built for Extreme Wilderness
          </h2>
          <span className="font-mono text-xs text-[var(--color-text-muted)]">
            Expedition-Grade Environmental Standard
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-alt)] p-4 text-center">
            <span className="font-mono text-2xl font-black text-teal-400">
              15 km
            </span>
            <p className="mt-1 font-mono text-[11px] font-medium text-[var(--color-text-secondary)]">
              Off-Grid Radio Range
            </p>
          </div>
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-alt)] p-4 text-center">
            <span className="font-mono text-2xl font-black text-emerald-400">
              IP67
            </span>
            <p className="mt-1 font-mono text-[11px] font-medium text-[var(--color-text-secondary)]">
              Water & Dust Sealed
            </p>
          </div>
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-alt)] p-4 text-center">
            <span className="font-mono text-2xl font-black text-amber-400">
              48 hrs
            </span>
            <p className="mt-1 font-mono text-[11px] font-medium text-[var(--color-text-secondary)]">
              Expedition Battery Life
            </p>
          </div>
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-alt)] p-4 text-center">
            <span className="font-mono text-2xl font-black text-teal-300">
              ±2.5 m
            </span>
            <p className="mt-1 font-mono text-[11px] font-medium text-[var(--color-text-secondary)]">
              GPS Position Accuracy
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
 * 2. HOW IT WORKS TAB: 4-STEP TACTICAL LIFECYCLE
 * ======================================================= */

function HowItWorksTab() {
  const steps = [
    {
      step: "01",
      title: "On-Wrist Sensing",
      desc: "The ESP32-S3 wearable continuously samples pulse, blood oxygen, altitude, motion, and barometric pressure directly on your wrist.",
      tag: "Sensors & Sampling",
      icon: IoHardwareChipOutline,
    },
    {
      step: "02",
      title: "Local Edge Processing",
      desc: "Data is analyzed directly on the companion device. If you're safe, telemetry stays strictly stored in your private local archive.",
      tag: "Zero-Cloud Normal",
      icon: IoPhonePortraitOutline,
    },
    {
      step: "03",
      title: "Distress Detection",
      desc: "If a severe fall occurs or the SOS trigger is pushed, the device alerts you with a 30-second haptic countdown before calling for rescue.",
      tag: "30s Cancel Window",
      icon: IoFlashOutline,
    },
    {
      step: "04",
      title: "Rescue Coordination",
      desc: "Emergency responders receive your exact GPS coordinates, altitude profile, and recent vitals to dispatch immediate search and medical aid.",
      tag: "SAR Dispatch",
      icon: IoLocationOutline,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {steps.map(({ step, title, desc, tag, icon: Icon }) => (
          <div
            key={step}
            className="group relative flex flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-card)] transition-all hover:border-teal-500/40 hover:-translate-y-0.5"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xl font-black text-teal-400">
                  {step}
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-alt)] text-[var(--color-text-secondary)] group-hover:text-teal-400 transition-colors">
                  <Icon className="h-4 w-4" />
                </div>
              </div>

              <h3 className="mt-4 text-base font-bold text-[var(--color-text)]">
                {title}
              </h3>
              <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[var(--color-text-secondary)]">
                {desc}
              </p>
            </div>

            <div className="mt-5 border-t border-[var(--color-border)] pt-3 font-mono text-[10px] text-teal-400 font-bold uppercase tracking-wider">
              {tag}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* =========================================================
 * 3. HARDWARE TAB: ESP32-S3 ARCHITECTURE & SENSORS
 * ======================================================= */

function HardwareTab({ selectedDevice }) {
  const sensors = [
    {
      name: "Pulse Oximeter",
      model: "MAX30100",
      role: "Measures blood pulse rate and oxygen saturation (SpO₂) via infrared photoplethysmography.",
      metric: "60-120 bpm · 70-100% SpO₂",
      icon: IoHeartOutline,
    },
    {
      name: "6-Axis Motion IMU",
      model: "MPU-6050",
      role: "Tracks tri-axial acceleration and gyroscopic rotation to identify abrupt falls, impacts, and body tilt.",
      metric: "±16g · 200Hz Sample Rate",
      icon: IoFlashOutline,
    },
    {
      name: "Satellite GPS Receiver",
      model: "NEO-6M",
      role: "Acquires high-precision geodetic latitude, longitude, and elevation from global satellite constellations.",
      metric: "50 Channels · ±2.5m Fix",
      icon: IoCompassOutline,
    },
    {
      name: "Barometric Weather Sensor",
      model: "BME280",
      role: "Monitors ambient temperature, relative humidity, and barometric air pressure for sudden mountain weather shifts.",
      metric: "300-1100 hPa · ±1m Altitude",
      icon: IoThermometerOutline,
    },
    {
      name: "Long-Range Radio Module",
      model: "LoRa SX1278",
      role: "Provides emergency transmission over long distances through dense forest and mountain valleys without cell signal.",
      metric: "868 MHz · +20 dBm (100mW)",
      icon: IoRadioOutline,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Paired Hardware Status Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-card)]">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
            Paired Hardware Station
          </span>
          <h3 className="mt-1 text-lg font-bold text-[var(--color-text)]">
            {selectedDevice?.deviceName || selectedDevice?.name || "TrailGuard Wearable"}
          </h3>
          <p className="mt-0.5 font-mono text-xs text-[var(--color-text-secondary)]">
            ID: {selectedDevice ? maskDeviceId(selectedDevice.deviceId) : "Hardware Key Active"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-500/30 bg-teal-500/10 px-3.5 py-1 font-mono text-xs font-semibold text-teal-400">
            <span className="h-2 w-2 rounded-full bg-teal-400 animate-pulse" />
            Hardware Link Ready
          </span>
        </div>
      </div>

      {/* Sensor Architecture Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {sensors.map(({ name, model, role, metric, icon: Icon }) => (
          <div
            key={name}
            className="flex flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)] transition-all hover:border-teal-500/40"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-teal-500/30 bg-teal-500/15 text-teal-400">
                  <Icon className="h-4 w-4" />
                </div>
                <span className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface-alt)] px-2.5 py-0.5 font-mono text-xs font-bold text-[var(--color-text)]">
                  {model}
                </span>
              </div>
              <h4 className="mt-3.5 text-sm font-bold text-[var(--color-text)]">
                {name}
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                {role}
              </p>
            </div>

            <div className="mt-4 border-t border-[var(--color-border)] pt-2.5 font-mono text-[10px] text-teal-400">
              {metric}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* =========================================================
 * 4. PRIVACY & PROTECTION TAB: ZERO-COMPROMISE INVARIANTS
 * ======================================================= */

function PrivacyTab() {
  const commitments = [
    {
      title: "Local-First Storage",
      desc: "Your continuous everyday health data (heart rate, step counts, routine coordinates) stays strictly stored on your phone. It is never automatically uploaded to any cloud server during normal safe conditions.",
      badge: "Zero-Cloud Normal",
    },
    {
      title: "Emergency-Only Cloud Sharing",
      desc: "Cloud transmission only activates when an SOS button is triggered or a verified fall countdown expires without cancellation. Cloud sharing is strictly bounded to the active emergency.",
      badge: "Incident Bounded",
    },
    {
      title: "Hardware Device Authentication",
      desc: "Every TrailGuard wearable contains a dedicated hardware digital key. Unauthorized devices cannot spoof your identity or inject counterfeit readings.",
      badge: "Ed25519 Verified",
    },
    {
      title: "Automated Data Expiration",
      desc: "Once an emergency incident is fully resolved, all transient real-time emergency records expire and are automatically purged, ensuring your location history is never retained indefinitely.",
      badge: "48-Hour TTL Purge",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {commitments.map(({ title, desc, badge }) => (
          <div
            key={title}
            className="flex flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-card)] transition-all hover:border-teal-500/40"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <IoCheckmarkCircleOutline className="h-5 w-5 text-teal-400" />
                  <h3 className="text-base font-bold text-[var(--color-text)]">
                    {title}
                  </h3>
                </div>
              </div>
              <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-[var(--color-text-secondary)]">
                {desc}
              </p>
            </div>

            <div className="mt-4 border-t border-[var(--color-border)] pt-2.5">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-teal-400">
                {badge}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* =========================================================
 * 5. CREDITS & ACKNOWLEDGMENTS TAB
 * ======================================================= */

function CreditsTab() {
  const creditCategories = [
    {
      category: "Interface Design & Visual Ergonomics",
      icon: IoRibbonOutline,
      items: [
        {
          name: "Minimalist Field Interface System",
          source: "Tactical Safety Ergonomics",
          description: "High-contrast visual hierarchy and low cognitive load layouts engineered for rapid reading in extreme outdoor conditions.",
        },
        {
          name: "Tactical OKLCH Color Standards",
          source: "WCAG 2.1 AAA Accessibility",
          description: "Perceptually uniform contrast calibration designed for direct sunlight legibility and OLED night operations.",
        },
        {
          name: "Wilderness Cartography & Elevation",
          source: "OpenStreetMap & Alpine Topography",
          description: "Offline-capable elevation contours, sector boundaries, and geodetic waypoint rendering.",
        },
      ],
    },
    {
      category: "Firmware, Sensors & Hardware Drivers",
      icon: IoHardwareChipOutline,
      items: [
        {
          name: "ESP-IDF v5.3+ & FreeRTOS",
          source: "Espressif Systems",
          description: "Dual-core Xtensa real-time operating system driving on-wrist telemetry acquisition.",
        },
        {
          name: "RadioLib (SX1278 Sub-GHz LoRa Mesh)",
          source: "Jan Gromes & Contributors",
          description: "Universal wireless communication library powering our 15 km zero-cellular mesh packet engine.",
        },
        {
          name: "MAX30100 PPG & MPU-6050 Motion Drivers",
          source: "Electronic Cats & I2Cdevlib (Jeff Rowberg)",
          description: "High-rate 200Hz inertial motion sampling and infrared photoplethysmography algorithms.",
        },
      ],
    },
    {
      category: "Software Architecture & Cryptography",
      icon: IoCodeSlashOutline,
      items: [
        {
          name: "Ed25519 Asymmetric Cryptography",
          source: "Noble Ed25519 & TweetNaCl",
          description: "Hardware-level signature verification protecting all telemetry frames against replay attacks.",
        },
        {
          name: "MapLibre GL & OpenStreetMap",
          source: "MapLibre Community",
          description: "GPU-accelerated vector mapping engine rendering high-detail mountain topographic routes.",
        },
        {
          name: "React 19 & Vite",
          source: "Meta Open Source & Vite Core Team",
          description: "Modern component model, zero-runtime CSS, and sub-second production bundling.",
        },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-card)]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-2">
          <h2 className="text-base sm:text-lg font-bold text-[var(--color-text)]">
            Open-Source Acknowledgments & Design Credits
          </h2>
          <span className="font-mono text-xs text-teal-400 font-bold uppercase tracking-wider">
            Open Architecture
          </span>
        </div>
        <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-relaxed">
          TrailGuard is engineered upon foundational open-source hardware libraries, decentralized cryptographic protocols, and community design thinking. We gratefully acknowledge these creators.
        </p>
      </div>

      <div className="space-y-6">
        {creditCategories.map(({ category, icon: Icon, items }) => (
          <div key={category} className="space-y-3">
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-teal-400">
              <Icon className="h-4 w-4" />
              <span>{category}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {items.map((item) => (
                <div
                  key={item.name}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)] transition-all hover:border-teal-500/40"
                >
                  <div>
                    <h3 className="text-sm font-bold text-[var(--color-text)] leading-snug">
                      {item.name}
                    </h3>
                    <p className="mt-1 font-mono text-[11px] font-semibold text-teal-400">
                      {item.source}
                    </p>
                    <p className="mt-2 text-xs text-[var(--color-text-secondary)] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
