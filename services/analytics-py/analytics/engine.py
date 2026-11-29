import time
from typing import Dict, Any, Optional, Tuple
from .kinematics import KinematicFallDetector
from .biometrics import BiometricAnalyzer
from .kalman import GPSKalmanFilter

FilterKey = Tuple[str, Optional[str]]


class AnomalyEngine:
    """
    Unified AI & Biometric Anomaly Detection Engine for SWAAS.
    Coordinates kinematics, biometrics, and GPS Kalman filtering.
    """

    def __init__(self, filter_ttl_seconds: float = 3600.0):
        self.fall_detector = KinematicFallDetector()
        self.biometrics = BiometricAnalyzer()
        self.gps_filters: Dict[FilterKey, GPSKalmanFilter] = {}
        self.gps_filter_timestamps: Dict[FilterKey, float] = {}
        self.filter_ttl_seconds = filter_ttl_seconds

    def cleanup_expired_filters(self, now: Optional[float] = None) -> int:
        """Removes GPS filters that have been idle longer than filter_ttl_seconds (Invariant 5)."""
        current_time = now if now is not None else time.time()
        expired_keys = [
            key
            for key, last_seen in self.gps_filter_timestamps.items()
            if (current_time - last_seen) > self.filter_ttl_seconds
        ]
        for key in expired_keys:
            self.gps_filters.pop(key, None)
            self.gps_filter_timestamps.pop(key, None)
        return len(expired_keys)

    def process_telemetry(self, data: Dict[str, Any]) -> Dict[str, Any]:
        device_id = data.get("device_id", "UNKNOWN")
        session_id = data.get("session_id")
        if not isinstance(device_id, str) or (
            session_id is not None and not isinstance(session_id, str)
        ):
            raise ValueError("telemetry identifiers must be strings")
        vitals = self.biometrics.analyze_vitals(
            heart_rate=int(data.get("heart_rate", 0)),
            spo2=int(data.get("spo2", 0)),
            temperature_c=float(data.get("temperature_c", 0.0)),
        )

        # GPS Kalman filtering scoped to session to prevent cross-incident state bleed
        lat = float(data.get("latitude", 0.0))
        lon = float(data.get("longitude", 0.0))
        alt = float(data.get("altitude_m", 0.0))

        filter_key = (device_id, session_id or None)
        if filter_key not in self.gps_filters:
            self.gps_filters[filter_key] = GPSKalmanFilter()
        self.gps_filter_timestamps[filter_key] = time.time()
        smooth_lat, smooth_lon, smooth_alt = self.gps_filters[filter_key].update(lat, lon, alt)

        # Kinematic status
        fall_detected = bool(data.get("fall_detected", False))
        sos_active = bool(data.get("sos_active", False))

        # Overall incident risk level
        overall_risk = vitals["risk_score"]
        if fall_detected:
            overall_risk = min(1.0, overall_risk + 0.45)
        if sos_active:
            overall_risk = 1.0

        emergency_escalation_required = (overall_risk >= 0.70) or sos_active

        return {
            "device_id": device_id,
            "overall_risk_score": round(overall_risk, 2),
            "emergency_escalation_required": emergency_escalation_required,
            "vitals_assessment": vitals,
            "smoothed_location": {
                "latitude": smooth_lat,
                "longitude": smooth_lon,
                "altitude_m": smooth_alt,
            },
            "status_flags": {
                "fall_detected": fall_detected,
                "sos_active": sos_active,
            },
        }
