import json
import logging
import os
import time
from datetime import datetime, timezone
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
    device_id = payload.get("deviceId") or payload.get("device_id")

    # Invariant 2: Non-emergency telemetry is only processed during a verified active emergency session
    if not is_emergency and (
        not session_id
        or not device_id
        or session_validator is None
        or not session_validator(session_id, device_id)
    ):
        return None

    analysis = (engine or AnomalyEngine()).process_telemetry(_normalize_telemetry(payload))
    return {
        "event_type": "telemetry_analysis",
        "session_id": session_id,
        "analysis": analysis,
    }


try:
    from pymongo.errors import PyMongoError
except ImportError:
    class PyMongoError(Exception):
        pass


def make_mongo_session_validator(sessions: Any) -> Callable[[str, str], bool]:
    def validator(session_id: str, device_id: str) -> bool:
        if not isinstance(session_id, str) or not session_id:
            return False
        if not isinstance(device_id, str) or not device_id:
            return False
        try:
            # Match the backend's active statuses and reject expired records
            # even before MongoDB's TTL sweep deletes them.
            return sessions.find_one(
                {
                    "sessionId": session_id,
                    "deviceId": device_id,
                    "status": {"$in": ["active", "escalated"]},
                    "expiresAt": {"$gt": datetime.now(timezone.utc)},
                },
                {"_id": 1},
            ) is not None
        except PyMongoError as error:
            _log_event(logging.WARNING, "session_verification_failed", error_type=type(error).__name__)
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
    from pymongo import MongoClient, ReadPreference
    from pymongo.errors import PyMongoError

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

    mongo = None
    session_validator = None
    try:
        mongo_uri = os.getenv("ANALYTICS_MONGODB_URI")
        if mongo_uri:
            try:
                mongo = MongoClient(mongo_uri, timeoutMS=2000, connect=False)
                sessions = mongo.get_default_database().get_collection(
                    "emergencysessions", read_preference=ReadPreference.PRIMARY
                )
                session_validator = make_mongo_session_validator(sessions)
            except (PyMongoError, ValueError) as error:
                _log_event(
                    logging.WARNING,
                    "session_verification_configuration_failed",
                    error_type=type(error).__name__,
                )
        else:
            _log_event(logging.WARNING, "session_verification_unconfigured")

        client.ping()
        pubsub.subscribe(RAW_CHANNEL)
        _log_event(logging.INFO, "analytics_worker_started", channel=RAW_CHANNEL)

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
        if mongo is not None:
            mongo.close()


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    main()
