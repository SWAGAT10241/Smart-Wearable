process.env.NODE_ENV = "test";

const mongoose = require("mongoose");
const request = require("supertest");
const crypto = require("crypto");
const config = require("../config/env");

const mockEmergencySessionCreate = jest.fn();
const mockEmergencySessionFind = jest.fn();
const mockEmergencySessionFindOne = jest.fn();

const mockRiskAssessmentCreate = jest.fn();
const mockAuditLogCreate = jest.fn();
const mockAuditLogFind = jest.fn();

const mockDeviceFindOne = jest.fn();
const mockUserFindById = jest.fn();
const mockVitalsFind = jest.fn();
const mockEnvironmentFind = jest.fn();
const mockLocationFind = jest.fn();
const mockFallFind = jest.fn();

const mockBroadcastEmergencyEvent = jest.fn();

jest.mock("../models/EmergencySession", () => ({
  create: mockEmergencySessionCreate,
  find: mockEmergencySessionFind,
  findOne: mockEmergencySessionFindOne,
}));

jest.mock("../models/RiskAssessment", () => ({
  create: mockRiskAssessmentCreate,
}));

jest.mock("../models/AuditLog", () => ({
  create: mockAuditLogCreate,
  find: mockAuditLogFind,
}));

jest.mock("../models/Device", () => ({
  findOne: mockDeviceFindOne,
}));

jest.mock("../models/User", () => ({
  findById: mockUserFindById,
}));

jest.mock("../models/VitalsReading", () => ({
  find: mockVitalsFind,
}));

jest.mock("../models/EnvironmentReading", () => ({
  find: mockEnvironmentFind,
}));

jest.mock("../models/LocationReading", () => ({
  find: mockLocationFind,
}));

jest.mock("../models/FallEvent", () => ({
  find: mockFallFind,
}));

jest.mock("../realtime/socketManager", () => {
  const actual = jest.requireActual("../realtime/socketManager");
  return {
    ...actual,
    broadcastEmergencyEvent: mockBroadcastEmergencyEvent,
  };
});

const mockWebSocketTicketCreate = jest.fn();

jest.mock("../models/WebSocketTicket", () => ({
  create: mockWebSocketTicketCreate,
  findOneAndDelete: jest.fn(),
}));

let mockCurrentUser = {
  _id: "507f1f77bcf86cd799439011",
  role: "citizen",
  username: "Test Citizen",
};

jest.mock("../middleware/authMiddleware", () => {
  return (req, res, next) => {
    req.userId = mockCurrentUser._id;
    req.user = mockCurrentUser;
    next();
  };
});

const { app } = require("../app");
const makeTelemetryQuery = (rows = []) => {
  const query = {
    select: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue(rows),
  };
  return query;
};

describe("Emergency Session API & Real-time Integration", () => {
  const testSessionId = "44444444-4444-4444-4444-444444444444";
  const testDeviceId = "TG-WEARABLE-001";

  beforeEach(() => {
    jest.clearAllMocks();
    config.emergencyDossierPrivateKey = "";
    mockCurrentUser = {
      _id: "507f1f77bcf86cd799439011",
      role: "citizen",
      username: "Test Citizen",
    };

    mockUserFindById.mockReturnValue({
      select: jest.fn().mockResolvedValue(mockCurrentUser),
    });

    mockWebSocketTicketCreate.mockResolvedValue({
      ticket: "test-ticket-mock-12345",
      expiresIn: 60,
    });
    mockAuditLogCreate.mockResolvedValue({});
  });

  describe("POST /api/emergency/sessions", () => {
    test("creates emergency session with TTL expiration and broadcasts event", async () => {
      mockDeviceFindOne.mockResolvedValue({
        deviceId: testDeviceId,
        userId: mockCurrentUser._id,
        status: "active",
      });

      const mockSession = {
        sessionId: testSessionId,
        userId: mockCurrentUser._id,
        deviceId: testDeviceId,
        triggerType: "manual_sos",
        status: "active",
        location: { latitude: 20.2961, longitude: 85.8245 },
        vitalsSummary: { heartRate: 110, spo2: 96 },
        expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
      };

      mockEmergencySessionCreate.mockResolvedValue(mockSession);
      mockAuditLogCreate.mockResolvedValue({});

      const response = await request(app)
        .post("/api/emergency/sessions")
        .send({
          deviceId: testDeviceId,
          triggerType: "manual_sos",
          location: { latitude: 20.2961, longitude: 85.8245 },
          vitalsSummary: { heartRate: 110, spo2: 96 },
        });

      expect(response.statusCode).toBe(201);
      expect(response.body.session.sessionId).toBe(testSessionId);

      expect(mockEmergencySessionCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: mockCurrentUser._id,
          deviceId: testDeviceId,
          triggerType: "manual_sos",
          status: "active",
          expiresAt: expect.any(Date),
        }),
      );

      expect(mockAuditLogCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: mockCurrentUser._id,
          action: "EMERGENCY_SESSION_CREATED",
          targetResource: expect.stringMatching(/^EmergencySession:[a-f0-9-]+$/),
        }),
      );

      expect(mockBroadcastEmergencyEvent).toHaveBeenCalledWith(
        expect.any(String),
        "emergency_session_created",
        mockSession,
      );
    });

    test("rejects invalid trigger type", async () => {
      const response = await request(app)
        .post("/api/emergency/sessions")
        .send({
          deviceId: testDeviceId,
          triggerType: "unsupported_trigger",
          location: { latitude: 20.2961, longitude: 85.8245 },
        });

      expect(response.statusCode).toBe(400);
      expect(mockEmergencySessionCreate).not.toHaveBeenCalled();
    });

    test("stores a validated encrypted dossier without returning it in the API response or broadcast", async () => {
      const { privateKey } = crypto.generateKeyPairSync("rsa", {
        modulusLength: 2048,
      });
      config.emergencyDossierPrivateKey = privateKey.export({
        type: "pkcs8",
        format: "pem",
      });
      mockDeviceFindOne.mockResolvedValue({
        deviceId: testDeviceId,
        userId: mockCurrentUser._id,
        status: "active",
      });
      const keyResponse = await request(app).get(
        "/api/emergency/sessions/dossier-key",
      );
      const encryptedDossier = {
        version: 1,
        algorithm: "RSA-OAEP-256+A256GCM",
        keyId: keyResponse.body.keyId,
        wrappedKey: Buffer.alloc(256, 1).toString("base64"),
        ciphertext: Buffer.alloc(28, 2).toString("base64"),
      };
      mockEmergencySessionCreate.mockResolvedValue({
        sessionId: testSessionId,
        userId: mockCurrentUser._id,
        deviceId: testDeviceId,
        triggerType: "fall_confirmed",
        encryptedDossier,
        toObject() {
          return { ...this };
        },
      });

      const response = await request(app)
        .post("/api/emergency/sessions")
        .send({
          deviceId: testDeviceId,
          triggerType: "fall_confirmed",
          location: { latitude: 20.2961, longitude: 85.8245 },
          encryptedDossier,
        });

      expect(response.statusCode).toBe(201);
      expect(mockEmergencySessionCreate).toHaveBeenCalledWith(
        expect.objectContaining({ encryptedDossier }),
      );
      expect(response.body.session.encryptedDossier).toBeUndefined();
      expect(mockBroadcastEmergencyEvent).toHaveBeenCalledWith(
        expect.any(String),
        "emergency_session_created",
        expect.not.objectContaining({ encryptedDossier: expect.anything() }),
      );
    });

    test("rejects malformed encrypted dossier data", async () => {
      const response = await request(app)
        .post("/api/emergency/sessions")
        .send({
          deviceId: testDeviceId,
          triggerType: "fall_confirmed",
          location: { latitude: 20.2961, longitude: 85.8245 },
          encryptedDossier: { version: 1, ciphertext: "not-an-envelope" },
        });

      expect(response.statusCode).toBe(400);
      expect(mockEmergencySessionCreate).not.toHaveBeenCalled();
    });
  });

  describe("GET /api/emergency/sessions/dossier-key", () => {
    test("returns the public key derived from the configured server private key", async () => {
      const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", {
        modulusLength: 2048,
      });
      config.emergencyDossierPrivateKey = privateKey.export({
        type: "pkcs8",
        format: "pem",
      });

      const response = await request(app).get(
        "/api/emergency/sessions/dossier-key",
      );

      expect(response.statusCode).toBe(200);
      expect(response.body.publicKey).toBe(
        publicKey.export({ type: "spki", format: "pem" }),
      );
      expect(response.body.keyId).toMatch(/^[a-f0-9]{16}$/);
      expect(response.body.algorithm).toBe("RSA-OAEP-256+A256GCM");
    });

    test("fails explicitly when the server key is not configured", async () => {
      const response = await request(app).get(
        "/api/emergency/sessions/dossier-key",
      );

      expect(response.statusCode).toBe(503);
      expect(response.body.code).toBe("DOSSIER_KEY_UNAVAILABLE");
    });
  });

  describe("GET /api/emergency/sessions/:sessionId/historical", () => {
    test("returns the decrypted dossier only after authorized, fail-closed history auditing", async () => {
      const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", {
        modulusLength: 2048,
      });
      config.emergencyDossierPrivateKey = privateKey.export({
        type: "pkcs8",
        format: "pem",
      });
      mockCurrentUser = { _id: "responder-id", role: "responder" };

      const keyResponse = await request(app).get(
        "/api/emergency/sessions/dossier-key",
      );
      const aesKey = crypto.randomBytes(32);
      const iv = crypto.randomBytes(12);
      const expectedDossier = {
        version: 1,
        samples: [[Date.now(), 1, 3.2, 60, 80, 98, 36.5, 90, 28.6, 77.2, 10, 40]],
      };
      const cipher = crypto.createCipheriv("aes-256-gcm", aesKey, iv);
      const ciphertext = Buffer.concat([
        cipher.update(JSON.stringify(expectedDossier), "utf8"),
        cipher.final(),
      ]);
      const envelope = {
        version: 1,
        algorithm: "RSA-OAEP-256+A256GCM",
        keyId: keyResponse.body.keyId,
        wrappedKey: crypto
          .publicEncrypt(
            {
              key: publicKey,
              padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
              oaepHash: "sha256",
            },
            aesKey,
          )
          .toString("base64"),
        ciphertext: Buffer.concat([iv, ciphertext, cipher.getAuthTag()]).toString(
          "base64",
        ),
      };
      const session = {
        sessionId: testSessionId,
        userId: "owner-id",
        deviceId: testDeviceId,
        status: "active",
        historicalWindowStart: new Date(Date.now() - 6 * 60 * 60 * 1000),
        activeResponders: [
          {
            responderId: "responder-id",
            accessExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
          },
        ],
      };
      mockEmergencySessionFindOne
        .mockResolvedValueOnce(session)
        .mockResolvedValueOnce({ ...session, encryptedDossier: envelope });
      mockVitalsFind.mockReturnValue(makeTelemetryQuery());
      mockEnvironmentFind.mockReturnValue(makeTelemetryQuery());
      mockLocationFind.mockReturnValue(makeTelemetryQuery());
      mockFallFind.mockReturnValue(makeTelemetryQuery());

      const response = await request(app).get(
        `/api/emergency/sessions/${testSessionId}/historical`,
      );

      expect(response.statusCode).toBe(200);
      expect(response.body.data.edgeDossier).toEqual(expectedDossier);
      expect(mockAuditLogCreate).toHaveBeenCalledWith(
        expect.objectContaining({ action: "HISTORICAL_VITALS_REQUESTED" }),
      );
      expect(mockAuditLogCreate.mock.invocationCallOrder[0]).toBeLessThan(
        mockEmergencySessionFindOne.mock.invocationCallOrder[1],
      );
    });
  });

  describe("GET /api/emergency/sessions/active", () => {
    test("returns active emergency sessions for citizen (filtered by userId)", async () => {
      const leanMock = jest.fn().mockResolvedValue([
        { sessionId: testSessionId, status: "active", userId: mockCurrentUser },
      ]);
      const populateMock = jest.fn().mockReturnValue({ lean: leanMock });
      mockEmergencySessionFind.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          populate: populateMock,
        }),
      });

      const response = await request(app).get("/api/emergency/sessions/active");

      expect(response.statusCode).toBe(200);
      expect(response.body.sessions).toHaveLength(1);
      expect(mockEmergencySessionFind).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: mockCurrentUser._id,
          status: { $in: ["active", "escalated"] },
        }),
      );
    });

    test("filters responder lists by assignment", async () => {
      mockCurrentUser = { _id: "responder-id", role: "responder" };
      mockEmergencySessionFind.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          populate: jest.fn().mockReturnValue({
            lean: jest.fn().mockResolvedValue([]),
          }),
        }),
      });

      const response = await request(app).get("/api/emergency/sessions/active");

      expect(response.statusCode).toBe(200);
      expect(mockEmergencySessionFind).toHaveBeenCalledWith({
        status: { $in: ["active", "escalated"] },
        "activeResponders.responderId": "responder-id",
      });
    });

    test("returns all active emergency sessions for coordinator", async () => {
      mockCurrentUser = {
        _id: "coordinator-id",
        role: "coordinator",
        username: "Rescue Coordinator",
      };

      const leanMock = jest.fn().mockResolvedValue([
        { sessionId: testSessionId, status: "active" },
        { sessionId: "session-2", status: "escalated" },
      ]);
      const populateMock = jest.fn().mockReturnValue({ lean: leanMock });
      mockEmergencySessionFind.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          populate: populateMock,
        }),
      });

      const response = await request(app).get("/api/emergency/sessions/active");

      expect(response.statusCode).toBe(200);
      expect(response.body.sessions).toHaveLength(2);
      expect(mockEmergencySessionFind).toHaveBeenCalledWith({
        status: { $in: ["active", "escalated"] },
      });
    });
  });

  describe("GET /api/emergency/sessions/:sessionId", () => {
    test("returns session details for owner and audits access", async () => {
      const mockSession = {
        sessionId: testSessionId,
        userId: { _id: mockCurrentUser._id },
        status: "active",
      };

      mockEmergencySessionFindOne.mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockSession),
      });

      const response = await request(app).get(`/api/emergency/sessions/${testSessionId}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.session.sessionId).toBe(testSessionId);

      expect(mockAuditLogCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: mockCurrentUser._id,
          action: "EMERGENCY_SESSION_ACCESSED",
          targetResource: `EmergencySession:${testSessionId}`,
        }),
      );
    });

    test("does not return session details when access auditing fails", async () => {
      mockEmergencySessionFindOne.mockReturnValue({
        populate: jest.fn().mockResolvedValue({
          sessionId: testSessionId,
          userId: { _id: mockCurrentUser._id },
          status: "active",
        }),
      });
      mockAuditLogCreate.mockRejectedValue(new Error("Audit store unavailable"));

      const response = await request(app).get(`/api/emergency/sessions/${testSessionId}`);

      expect(response.statusCode).toBe(500);
      expect(response.body.code).toBe("AUDIT_FAILURE");
    });

    test.each([
      ["responder", false, false, 403],
      ["responder", false, true, 403],
      ["responder", true, false, 200],
      ["coordinator", false, false, 200],
      ["admin", false, false, 200],
    ])("checks role=%s assigned=%s owner=%s -> %s", async (role, assigned, owner, status) => {
      mockCurrentUser = { _id: "reader-id", role };
      mockEmergencySessionFindOne.mockReturnValue({
        populate: jest.fn().mockResolvedValue({
          sessionId: testSessionId,
          userId: { _id: owner ? "reader-id" : "owner-id" },
          activeResponders: [{ responderId: assigned ? "reader-id" : "other-id" }],
          status: "active",
        }),
      });

      const response = await request(app).get(`/api/emergency/sessions/${testSessionId}`);

      expect(response.statusCode).toBe(status);
      if (status === 403) expect(mockAuditLogCreate).not.toHaveBeenCalled();
    });

    test("forbids access to unauthorized citizens", async () => {
      const mockSession = {
        sessionId: testSessionId,
        userId: { _id: "other-citizen-id" },
        activeResponders: [],
        status: "active",
      };

      mockEmergencySessionFindOne.mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockSession),
      });

      const response = await request(app).get(`/api/emergency/sessions/${testSessionId}`);

      expect(response.statusCode).toBe(403);
    });
  });

  describe("PATCH /api/emergency/sessions/:sessionId/status", () => {
    test("allows owner to resolve session and broadcasts status update", async () => {
      const saveMock = jest.fn().mockResolvedValue(undefined);
      const mockSession = {
        sessionId: testSessionId,
        userId: mockCurrentUser._id,
        status: "active",
        save: saveMock,
      };

      mockEmergencySessionFindOne.mockResolvedValue(mockSession);

      const response = await request(app)
        .patch(`/api/emergency/sessions/${testSessionId}/status`)
        .send({
          status: "resolved",
          resolutionNote: "Citizen is safe with family.",
        });

      expect(response.statusCode).toBe(200);
      expect(mockSession.status).toBe("resolved");
      expect(mockSession.resolutionNote).toBe("Citizen is safe with family.");
      expect(saveMock).toHaveBeenCalled();

      expect(mockBroadcastEmergencyEvent).toHaveBeenCalledWith(
        testSessionId,
        "emergency_status_update",
        expect.objectContaining({
          sessionId: testSessionId,
          status: "resolved",
        }),
      );
    });

    test("rejects resolution by a non-owner citizen before saving or broadcasting", async () => {
      mockCurrentUser = { _id: "other-citizen-id", role: "citizen" };
      const saveMock = jest.fn().mockResolvedValue(undefined);
      mockEmergencySessionFindOne.mockResolvedValue({
        sessionId: testSessionId,
        userId: "session-owner-id",
        status: "active",
        save: saveMock,
      });

      const response = await request(app)
        .patch(`/api/emergency/sessions/${testSessionId}/status`)
        .send({ status: "resolved", resolutionNote: "Unauthorized resolution" });

      expect(response.statusCode).toBe(403);
      expect(saveMock).not.toHaveBeenCalled();
      expect(mockBroadcastEmergencyEvent).not.toHaveBeenCalled();
    });
  });

  describe("POST /api/emergency/sessions/:sessionId/location", () => {
    test("updates live location during emergency and broadcasts update", async () => {
      const saveMock = jest.fn().mockResolvedValue(undefined);
      const mockSession = {
        sessionId: testSessionId,
        userId: mockCurrentUser._id,
        status: "active",
        location: { latitude: 20.0, longitude: 85.0 },
        save: saveMock,
      };

      mockEmergencySessionFindOne.mockResolvedValue(mockSession);

      const response = await request(app)
        .post(`/api/emergency/sessions/${testSessionId}/location`)
        .send({
          latitude: 20.2975,
          longitude: 85.8250,
          accuracy: 5.2,
        });

      expect(response.statusCode).toBe(200);
      expect(mockSession.location.latitude).toBe(20.2975);
      expect(mockSession.location.longitude).toBe(85.8250);
      expect(saveMock).toHaveBeenCalled();

      expect(mockBroadcastEmergencyEvent).toHaveBeenCalledWith(
        testSessionId,
        "emergency_location_update",
        expect.objectContaining({
          sessionId: testSessionId,
          location: expect.objectContaining({
            latitude: 20.2975,
            longitude: 85.8250,
          }),
        }),
      );
    });
  });

  describe("POST /api/emergency/ws-ticket", () => {
    test("generates single-use WebSocket ticket for authenticated user", async () => {
      const response = await request(app).post("/api/emergency/ws-ticket");

      expect(response.statusCode).toBe(201);
      expect(response.body).toHaveProperty("ticket");
      expect(response.body.expiresIn).toBe(60);
    });
  });
});
