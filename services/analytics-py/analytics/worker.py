import json
import logging
import os
import time
from typing import Any, Callable, Dict, Optional

from .engine import AnomalyEngine

RAW_CHANNEL = "telemetry:raw"
VERIFIED_CHANNEL = "telemetry:verified"
EMERGENCY_CHANNEL = "emergency:alerts"


def _normalize_telemetry(payload: Dict[str, Any]) -> Dict[str, Any]:
    vitals = payload.get("vitals") or {}
    location = payload.get("location") or {}
    session_id = payload.get("sessionId") or payload.get("session_id")
    return {
        "device_id": payload.get("deviceId") or payload.get("device_id", "UNKNOWN"),
        "session_id": session_id,
        "heart_rate": vitals.get("heartRate", payload.get("heart_rate", 0)),
        "spo2": vitals.get("spo2", payload.get("spo2", 0)),
        "temperature_c": vitals.get("skinTemp", payload.get("temperature_c", 0.0)),
        "latitude": location.get("latitude", payload.get("latitude", 0.0)),
        "longitude": location.get("longitude", payload.get("longitude", 0.0)),
        "altitude_m": location.get("altitude", payload.get("altitude_m", 0.0)),
        "fall_detected": payload.get("fallDetected", payload.get("fall_detected", False)),
        "sos_active": payload.get("emergency", payload.get("sos_active", False)),
    }


def analyze_emergency_payload(
    payload: Dict[str, Any],
    engine: Optional[AnomalyEngine] = None,
    session_validator: Optional[Callable[[str, str], bool]] = None,
) -> Optional[Dict[str, Any]]:
    is_emergency = bool(payload.get("emergency") or payload.get("sos_active"))
    session_id = payload.get("sessionId") or payload.get("session_id")
    device_id = payload.get("deviceId") or payload.get("device_id", "UNKNOWN")

    # Invariant 2: Non-emergency telemetry is only processed during a verified active emergency session
    if not is_emergency:
        if not session_id:
            return None
        # Verify active status and device association with trusted authority
        if session_validator is not None:
            if not session_validator(session_id, device_id):
                return None
        else:
            return None

    analysis = (engine or AnomalyEngine()).process_telemetry(_normalize_telemetry(payload))
    return {
        "event_type": "telemetry_analysis",
        "session_id": session_id,
        "analysis": analysis,
    }


def make_redis_session_validator(client: Any) -> Callable[[str, str], bool]:
    def validator(session_id: str, device_id: str) -> bool:
        if not session_id or not device_id:
            return False
        try:
            val = client.get(f"session:{session_id}:active")
            if val is not None:
                return str(val).lower() in ("true", "1", "active")
            stored_device = client.get(f"session:{session_id}:device")
            if stored_device is not None:
                return stored_device == device_id
            return False
        except Exception:
            return False

    return validator


def _log_event(level: int, event: str, **safe_fields: str) -> None:
    logging.log(
        level,
        json.dumps(
            {"event": event, **safe_fields},
            separators=(",", ":"),
            sort_keys=True,
        ),
    )


def main() -> None:
    import redis

    client = redis.Redis(
        host=os.getenv("REDIS_HOST", "redis"),
        port=int(os.getenv("REDIS_PORT", "6379")),
        password=os.getenv("REDIS_PASSWORD") or None,
        decode_responses=True,
        socket_connect_timeout=5,
        health_check_interval=30,
    )
    pubsub = client.pubsub(ignore_subscribe_messages=True)
    engine = AnomalyEngine()

    try:
        client.ping()
        pubsub.subscribe(RAW_CHANNEL)
        _log_event(logging.INFO, "analytics_worker_started", channel=RAW_CHANNEL)
        session_validator = make_redis_session_validator(client)

        last_cleanup = time.time()
        CLEANUP_INTERVAL_SECONDS = 30.0

        while True:
            # Wake up every second during idle periods to run TTL cleanup (Invariant 5)
            message = pubsub.get_message(ignore_subscribe_messages=True, timeout=1.0)
            now = time.time()
            if now - last_cleanup >= CLEANUP_INTERVAL_SECONDS:
                engine.cleanup_expired_filters(now)
                last_cleanup = now

            if not message or message.get("type") != "message":
                continue

            try:
                payload = json.loads(message["data"])
                if not isinstance(payload, dict):
                    raise ValueError("telemetry event must be an object")
                result = analyze_emergency_payload(
                    payload, engine, session_validator=session_validator
                )
            except (json.JSONDecodeError, TypeError, ValueError) as error:
                _log_event(
                    logging.WARNING,
                    "telemetry_event_rejected",
                    error_type=type(error).__name__,
                )
                continue

            if result is None:
                continue

            serialized = json.dumps(result, separators=(",", ":"), sort_keys=True)
            client.publish(VERIFIED_CHANNEL, serialized)
            if result["analysis"]["emergency_escalation_required"]:
                client.publish(EMERGENCY_CHANNEL, serialized)
    except redis.RedisError as error:
        _log_event(
            logging.ERROR,
            "redis_connection_failed",
            error_type=type(error).__name__,
        )
        raise SystemExit(1) from None
    finally:
        pubsub.close()
        client.close()


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    main()
