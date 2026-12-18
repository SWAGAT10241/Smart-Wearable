import { useState, useRef, useEffect } from "react";

/**
 * High-performance 3D Perspective Motion & Tilt Container
 * Hardware-accelerated with CSS 3D Matrix & preserve-3d depth layers.
 */
export default function Motion3DCard({
  children,
  className = "",
  maxTilt = 10,
  glare = true,
  scale = 1.02,
  ...props
}) {
  const cardRef = useRef(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [coords, setCoords] = useState({
    rotateX: 0,
    rotateY: 0,
    glareX: 50,
    glareY: 50,
    active: false,
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotionPreference = () => setPrefersReducedMotion(media.matches);
    syncMotionPreference();
    media.addEventListener?.("change", syncMotionPreference);
    return () => media.removeEventListener?.("change", syncMotionPreference);
  }, []);

  useEffect(() => {
    const node = cardRef.current;
    if (!node || prefersReducedMotion) return undefined;

    const onMove = (e) => {
      const rect = node.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      const rotateX = ((y - centerY) / centerY) * -maxTilt;
      const rotateY = ((x - centerX) / centerX) * maxTilt;

      setCoords({
        rotateX: Number(rotateX.toFixed(2)),
        rotateY: Number(rotateY.toFixed(2)),
        glareX: Number(((x / rect.width) * 100).toFixed(1)),
        glareY: Number(((y / rect.height) * 100).toFixed(1)),
        active: true,
      });
    };

    const onLeave = () => {
      setCoords({
        rotateX: 0,
        rotateY: 0,
        glareX: 50,
        glareY: 50,
        active: false,
      });
    };

    node.addEventListener("mousemove", onMove);
    node.addEventListener("mouseleave", onLeave);
    return () => {
      node.removeEventListener("mousemove", onMove);
      node.removeEventListener("mouseleave", onLeave);
    };
  }, [prefersReducedMotion, maxTilt]);

  return (
    <div
      ref={cardRef}
      style={{
        perspective: "1200px",
      }}
      className={`relative ${className}`}
      {...props}
    >
      <div
        style={{
          transform:
            !prefersReducedMotion && coords.active
              ? `rotateX(${coords.rotateX}deg) rotateY(${coords.rotateY}deg) scale(${scale})`
              : "rotateX(0deg) rotateY(0deg) scale(1)",
          transformStyle: "preserve-3d",
          transition: prefersReducedMotion
            ? "none"
            : coords.active
              ? "transform 0.08s cubic-bezier(0.2, 0.4, 0.3, 1)"
              : "transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1)",
        }}
        className="relative h-full w-full rounded-2xl will-change-transform"
      >
        {children}

        {/* Dynamic 3D Glare Light */}
        {glare && !prefersReducedMotion && coords.active && (
          <div
            className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-300"
            style={{
              background: `radial-gradient(circle 350px at ${coords.glareX}% ${coords.glareY}%, oklch(0.78 0.14 175 / 0.14), transparent 80%)`,
              mixBlendMode: "screen",
            }}
          />
        )}
      </div>
    </div>
  );
}
