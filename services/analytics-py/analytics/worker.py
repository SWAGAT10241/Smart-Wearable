import json
import logging
import os
from typing import Any, Dict, Optional

from .engine import AnomalyEngine

RAW_CHANNEL = "telemetry:raw"
VERIFIED_CHANNEL = "telemetry:verified"
EMERGENCY_CHANNEL = "emergency:alerts"


def _normalize_telemetry(payload: Dict[str, Any]) -> Dict[str, Any]:
    vitals = payload.get("vitals") or {}
    location = payload.get("location") or {}
    return {
        "device_id": payload.get("deviceId") or payload.get("device_id", "UNKNOWN"),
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
    payload: Dict[str, Any], engine: Optional[AnomalyEngine] = None
) -> Optional[Dict[str, Any]]:
    session_id = payload.get("sessionId") or payload.get("session_id")
    if not payload.get("emergency") and not session_id:
        return None

    analysis = (engine or AnomalyEngine()).process_telemetry(_normalize_telemetry(payload))
    return {
        "event_type": "telemetry_analysis",
        "session_id": session_id,
        "analysis": analysis,
    }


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

        for message in pubsub.listen():
            if message.get("type") != "message":
                continue
            try:
                payload = json.loads(message["data"])
                if not isinstance(payload, dict):
                    raise ValueError("telemetry event must be an object")
                result = analyze_emergency_payload(payload, engine)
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
