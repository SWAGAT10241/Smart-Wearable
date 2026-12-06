import {
  TbActivityHeartbeat,
  TbDeviceWatch,
  TbDroplet,
  TbGauge,
  TbLungs,
  TbMapPin,
  TbTemperature,
} from "react-icons/tb";

export function HeartIcon({ size = 20, color = "currentColor" }) {
  return <TbActivityHeartbeat size={size} strokeWidth={1.85} style={{ color }} />;
}

export function DropletIcon({ size = 20, color = "currentColor" }) {
  return <TbLungs size={size} strokeWidth={1.85} style={{ color }} />;
}

export function ThermometerIcon({ size = 20, color = "currentColor" }) {
  return <TbTemperature size={size} strokeWidth={1.85} style={{ color }} />;
}

export function HumidityIcon({ size = 21, color = "currentColor" }) {
  return <TbDroplet size={size} strokeWidth={1.85} style={{ color }} />;
}

export function PressureIcon({ size = 20, color = "currentColor" }) {
  return <TbGauge size={size} strokeWidth={1.85} style={{ color }} />;
}

export function WatchIcon({ size = 20, color = "var(--action-primary)" }) {
  return <TbDeviceWatch size={size} strokeWidth={1.85} style={{ color }} />;
}

export function LocationPulseIcon({ color = "var(--action-primary)", size = 10 }) {
  return (
    <span
      className="inline-block rounded-full"
      style={{
        width: size,
        height: size,
        background: color,
      }}
    />
  );
}

export function GPSIcon({ size = 18, color = "var(--status-optimal)" }) {
  return <TbMapPin size={size} strokeWidth={1.85} style={{ color }} />;
}
