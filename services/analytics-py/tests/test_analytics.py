import time
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import Mock
from analytics.kinematics import KinematicFallDetector
from analytics.biometrics import BiometricAnalyzer
from analytics.kalman import GPSKalmanFilter
from analytics.engine import AnomalyEngine
from analytics.worker import analyze_emergency_payload, make_mongo_session_validator

class TestAnalytics(unittest.TestCase):
    def setUp(self):
        self.fall_detector = KinematicFallDetector()
        self.biometrics = BiometricAnalyzer()
        self.engine = AnomalyEngine()

    def test_kinematic_fall_verification(self):
        # 1. Normal walking (no fall)
        pre = [(0.1, 0.2, 0.98), (0.12, 0.18, 1.02)]
        impact = (0.3, 0.4, 1.1)
        post = [(0.1, 0.2, 1.0), (0.15, 0.22, 0.95)]
        res = self.fall_detector.verify_fall_sequence(pre, impact, post)
        self.assertFalse(res["verified_fall"])

        # 2. Freefall dip + violent shock (>2.5g) + immobility
        pre_fall = [(0.05, 0.05, 0.2)]  # Freefall (<0.6g)
        impact_shock = (1.8, 1.2, 2.6)  # High impact (>3g magnitude)
        post_immobile = [(0.01, 0.02, 0.98), (0.01, 0.02, 0.98), (0.01, 0.02, 0.98)]
        fall_res = self.fall_detector.verify_fall_sequence(pre_fall, impact_shock, post_immobile)
        self.assertTrue(fall_res["verified_fall"])
        self.assertGreaterEqual(fall_res["confidence"], 0.75)

    def test_biometric_anomaly_detection(self):
        # Normal
        normal = self.biometrics.analyze_vitals(heart_rate=72, spo2=98, temperature_c=36.6)
        self.assertEqual(normal["severity"], "NORMAL")
        self.assertEqual(normal["alerts"], [])

        # Critical Hypoxia + Extreme Tachycardia
        critical = self.biometrics.analyze_vitals(heart_rate=175, spo2=82, temperature_c=39.8)
        self.assertEqual(critical["severity"], "CRITICAL")
        self.assertIn("CRITICAL_HYPOXIA", critical["alerts"])
        self.assertIn("EXTREME_TACHYCARDIA", critical["alerts"])
        self.assertIn("HYPERTHERMIA_HEATSTROKE", critical["alerts"])
        self.assertGreaterEqual(critical["risk_score"], 0.8)

    def test_kalman_filter_convergence(self):
        kf = GPSKalmanFilter()
        # Feed noisy measurements around (45.0, 12.0, 1000)
        measurements = [
            (45.0005, 12.0004, 1005.0),
            (45.0002, 12.0001, 998.0),
            (44.9998, 11.9997, 1002.0),
            (45.0001, 12.0000, 1000.0),
        ]
        smoothed = []
        for lat, lon, alt in measurements:
            smoothed.append(kf.update(lat, lon, alt))
        
        last_lat, last_lon, last_alt = smoothed[-1]
        self.assertAlmostEqual(last_lat, 45.0, delta=0.001)
        self.assertAlmostEqual(last_lon, 12.0, delta=0.001)
        self.assertAlmostEqual(last_alt, 1000.0, delta=5.0)

    def test_unified_engine_pipeline(self):
        telemetry = {
            "device_id": "TRAILGUARD-TEST-001",
            "heart_rate": 150,
            "spo2": 88,
            "temperature_c": 37.0,
            "latitude": 45.1234,
            "longitude": 6.8901,
            "altitude_m": 2400,
            "fall_detected": True,
            "sos_active": False,
        }
        result = self.engine.process_telemetry(telemetry)
        self.assertEqual(result["device_id"], "TRAILGUARD-TEST-001")
        self.assertTrue(result["emergency_escalation_required"])
        self.assertGreaterEqual(result["overall_risk_score"], 0.70)

    def test_worker_ignores_telemetry_outside_an_emergency_session(self):
        result = analyze_emergency_payload(
            {
                "deviceId": "TRAILGUARD-TEST-001",
                "vitals": {"heartRate": 160, "spo2": 82},
                "location": {"latitude": 45.0, "longitude": 6.0},
            },
            self.engine,
        )

        self.assertIsNone(result)

    def test_worker_rejects_unverified_non_emergency_session_telemetry(self):
        # Even with sessionId present, non-emergency frame must fail closed if unverified
        result = analyze_emergency_payload(
            {
                "deviceId": "TRAILGUARD-TEST-001",
                "sessionId": "expired-session-999",
                "vitals": {"heartRate": 75, "spo2": 98},
                "location": {"latitude": 45.0, "longitude": 6.0},
                "emergency": False,
            },
            self.engine,
        )
        self.assertIsNone(result)

    def test_worker_accepts_verified_active_session_non_emergency_telemetry(self):
        # If trusted validator confirms session is active and owned by device, process it
        validator = lambda sid, did: sid == "active-session-123" and did == "TRAILGUARD-TEST-001"
        result = analyze_emergency_payload(
            {
                "deviceId": "TRAILGUARD-TEST-001",
                "sessionId": "active-session-123",
                "vitals": {"heartRate": 80, "spo2": 97},
                "location": {"latitude": 45.0, "longitude": 6.0},
                "emergency": False,
            },
            self.engine,
            session_validator=validator,
        )
        self.assertIsNotNone(result)
        self.assertEqual(result["session_id"], "active-session-123")

    def test_worker_verifies_session_state_and_device_against_mongo(self):
        try:
            from pymongo.errors import ConnectionFailure
        except ImportError:
            from analytics.worker import PyMongoError

            class ConnectionFailure(PyMongoError):
                pass

        now = datetime.now(timezone.utc)
        record = {
            "sessionId": "incident",
            "deviceId": "DEVICE",
            "status": "active",
            "expiresAt": now + timedelta(minutes=5),
        }
        sessions = Mock()

        def find_one(query, projection):
            self.assertEqual(projection, {"_id": 1})
            if (
                record["sessionId"] == query["sessionId"]
                and record["deviceId"] == query["deviceId"]
                and record["status"] in query["status"]["$in"]
                and record["expiresAt"] > query["expiresAt"]["$gt"]
            ):
                return {"_id": "id"}
            return None

        sessions.find_one.side_effect = find_one
        validator = make_mongo_session_validator(sessions)
        frame = {"deviceId": "DEVICE", "sessionId": "incident"}

        def analyze(**overrides):
            return analyze_emergency_payload(
                {**frame, **overrides}, self.engine, session_validator=validator
            )

        self.assertIsNotNone(analyze())
        self.assertIsNone(analyze(deviceId="other"))
        self.assertIsNone(analyze(deviceId={"$ne": ""}))
        self.assertIsNone(analyze(deviceId=None))
        self.assertIsNone(analyze(sessionId="missing"))
        record["status"] = "escalated"
        self.assertIsNotNone(analyze())
        record["status"] = "resolved"
        self.assertIsNone(analyze())
        record["status"] = "active"
        record["expiresAt"] = now - timedelta(seconds=1)
        self.assertIsNone(analyze())
        sessions.find_one.side_effect = ConnectionFailure("private connection details")
        with self.assertLogs(level="WARNING") as logs:
            self.assertIsNone(analyze())
        self.assertNotIn("private connection details", logs.output[0])
        self.assertIsNotNone(analyze(emergency=True))

    def test_gps_kalman_filter_session_isolation(self):
        # Session A: GPS around (45.0, 10.0)
        res_a = self.engine.process_telemetry({
            "device_id": "DEVICE-01",
            "session_id": "session-A",
            "latitude": 45.0,
            "longitude": 10.0,
            "altitude_m": 500,
        })
        self.assertEqual(res_a["smoothed_location"]["latitude"], 45.0)

        # Session B: Same device, new incident at completely different coordinates (10.0, 20.0)
        # Without session isolation, Kalman filter would blend 45.0 and 10.0.
        # With session isolation, it starts fresh at 10.0!
        res_b = self.engine.process_telemetry({
            "device_id": "DEVICE-01",
            "session_id": "session-B",
            "latitude": 10.0,
            "longitude": 20.0,
            "altitude_m": 100,
        })
        self.assertEqual(res_b["device_id"], "DEVICE-01")
        self.assertEqual(res_b["smoothed_location"]["latitude"], 10.0)
        self.assertEqual(res_b["smoothed_location"]["longitude"], 20.0)

    def test_worker_filter_state_uses_an_unambiguous_device_session_pair(self):
        def analyze(device, session, latitude):
            return analyze_emergency_payload(
                {"deviceId": device, "sessionId": session, "emergency": True,
                 "location": {"latitude": latitude}},
                self.engine,
            )["analysis"]

        analyze("A:B", "C", 10)
        same_session = analyze("A:B", "C", 11)
        self.assertTrue(10 < same_session["smoothed_location"]["latitude"] < 11)
        other_session = analyze("A", "B:C", 45)
        self.assertEqual(other_session["smoothed_location"]["latitude"], 45)
        self.assertEqual(other_session["device_id"], "A")

    def test_gps_filter_memory_expiry_cleanup(self):
        engine = AnomalyEngine(filter_ttl_seconds=10.0)
        engine.process_telemetry({
            "device_id": "DEVICE-EXPIRE",
            "session_id": "session-old",
            "latitude": 30.0,
            "longitude": 30.0,
            "altitude_m": 0,
        })
        self.assertIn(("DEVICE-EXPIRE", "session-old"), engine.gps_filters)

        # Cleanup before TTL expires -> 0 removed
        removed = engine.cleanup_expired_filters(now=time.time())
        self.assertEqual(removed, 0)
        self.assertIn(("DEVICE-EXPIRE", "session-old"), engine.gps_filters)

        # Cleanup after TTL expires (e.g. 15 seconds later) -> 1 removed
        removed_after = engine.cleanup_expired_filters(now=time.time() + 15.0)
        self.assertEqual(removed_after, 1)
        self.assertNotIn(("DEVICE-EXPIRE", "session-old"), engine.gps_filters)

    def test_worker_publishes_analysis_only_for_emergency_scoped_telemetry(self):
        result = analyze_emergency_payload(
            {
                "deviceId": "TRAILGUARD-TEST-001",
                "sessionId": "session-123",
                "vitals": {"heartRate": 160, "spo2": 82},
                "location": {"latitude": 45.0, "longitude": 6.0},
                "emergency": True,
            },
            self.engine,
        )

        self.assertEqual(result["event_type"], "telemetry_analysis")
        self.assertEqual(result["session_id"], "session-123")
        self.assertTrue(result["analysis"]["emergency_escalation_required"])

if __name__ == "__main__":
    unittest.main()
