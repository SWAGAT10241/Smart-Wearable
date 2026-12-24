import { useId } from "react";

export default function BrandMark({ size = 36, className = "" }) {
  const gradientId = `brand-mark-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="20"
          y1="1"
          x2="20"
          y2="39"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#0F766E" />
          <stop offset="1" stopColor="#064E3B" />
        </linearGradient>
      </defs>

      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="11"
        fill={`url(#${gradientId})`}
      />

      <path
        d="M20 6.8 30.5 10.6v7.9c0 6-4.1 10.7-10.5 13-6.4-2.3-10.5-7-10.5-13v-7.9L20 6.8Z"
        stroke="#5EEAD4"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />

      <path
        d="m13.4 23.2 4.4-7.9 3.2 5.1 2.1-2.9 3.5 5.7"
        stroke="#ECFDF5"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <path
        d="M15 27.2c1.5-1 3-1.5 5-1.5s3.5.5 5 1.5"
        stroke="#5EEAD4"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BrandLogo({ size = 36, onDark = false, className = "" }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandMark size={size} className="shrink-0 drop-shadow-sm" />
      <span
        className={`text-[21px] font-bold leading-none tracking-[-0.02em] ${
          onDark ? "text-white" : "text-[var(--text-primary)]"
        }`}
      >
        Trail
        <span className={onDark ? "text-[#5EEAD4]" : "text-[var(--text-accent)]"}>
          Guard
        </span>
      </span>
    </span>
  );
}
