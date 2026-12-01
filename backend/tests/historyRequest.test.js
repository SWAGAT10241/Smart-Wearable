const mongoose = require("mongoose");
const { parseHistoryWindow } = require("../utils/historyWindow");
const HistoryShareRequest = require("../models/HistoryShareRequest");
const AuditLog = require("../models/AuditLog");
const Device = require("../models/Device");
const socketManager = require("../realtime/socketManager");
const historyRequestService = require("../services/historyRequestService");

jest.mock("../models/AuditLog");
jest.mock("../models/Device");
jest.mock("../realtime/socketManager", () => ({
  broadcastTelemetry: jest.fn(),
}));

describe("Custom Date-Range & Consent-Based History Pull Architecture", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("parseHistoryWindow", () => {
    it("accepts valid hours and custom ISO date ranges up to 7 days", () => {
      const w1 = parseHistoryWindow({ hours: 72 });
      expect(w1.rangeHours).toBe(72);

      const from = new Date("2026-11-25T00:00:00Z").toISOString();
      const to = new Date("2026-11-28T12:00:00Z").toISOString();
      const w2 = parseHistoryWindow({ from, to });
      expect(w2.since.toISOString()).toBe("2026-11-25T00:00:00.000Z");
      expect(w2.until.toISOString()).toBe("2026-11-28T12:00:00.000Z");
      expect(w2.rangeHours).toBe(84);
    });

    it("rejects ranges exceeding 7 days or invalid boundaries", () => {
      expect(() => parseHistoryWindow({ hours: 200 })).toThrow(/cannot exceed 168/);
      expect(() =>
        parseHistoryWindow({
          from: "2026-11-20T00:00:00Z",
          to: "2026-11-29T00:00:00Z",
        }),
      ).toThrow(/cannot exceed 7 days/);
      expect(() =>
        parseHistoryWindow({
          from: "2026-11-29T00:00:00Z",
          to: "2026-11-28T00:00:00Z",
        }),
      ).toThrow(/strictly earlier/);
      expect(() => parseHistoryWindow({ to: "2026-11-28T00:00:00Z" })).toThrow(
        /'from' is required/,
      );
    });
  });

  describe("HistoryShareRequest Model", () => {
    it("enforces an ephemeral TTL index on expiresAt", () => {
      const indexes = HistoryShareRequest.schema.indexes();
      const ttlIndex = indexes.find(
        ([idx, opts]) => idx.expiresAt === 1 && opts && opts.expireAfterSeconds === 0,
      );
      expect(ttlIndex).toBeDefined();
    });
  });

  describe("Consent Request & Fail-Closed Audit Guarantees", () => {
    const ownerId = new mongoose.Types.ObjectId();
    const otherCitizenId = new mongoose.Types.ObjectId();
    const responderId = new mongoose.Types.ObjectId();

    it("blocks citizens from requesting another user's device history", async () => {
      Device.findOne.mockResolvedValue({
        deviceId: "TG-001",
        userId: ownerId,
        status: "active",
      });

      await expect(
        historyRequestService.createHistoryRequest(
          { deviceId: "TG-001", hours: 48 },
          { _id: otherCitizenId, role: "citizen" },
        ),
      ).rejects.toMatchObject({ statusCode: 403, code: "FORBIDDEN" });

      expect(AuditLog.create).not.toHaveBeenCalled();
    });

    it("fails closed with 500 AUDIT_FAILURE if AuditLog write fails during request creation", async () => {
      Device.findOne.mockResolvedValue({
        deviceId: "TG-001",
        userId: ownerId,
        status: "active",
      });
      AuditLog.create.mockRejectedValue(new Error("Audit DB down"));

      await expect(
        historyRequestService.createHistoryRequest(
          { deviceId: "TG-001", hours: 48 },
          { _id: responderId, role: "responder" },
        ),
      ).rejects.toMatchObject({ statusCode: 500, code: "AUDIT_FAILURE" });
    });

    it("creates request, notifies target user over WebSocket, and filters uploaded slice strictly by window", async () => {
      Device.findOne.mockResolvedValue({
        deviceId: "TG-001",
        userId: ownerId,
        status: "active",
      });
      AuditLog.create.mockResolvedValue({});

      const createSpy = jest
        .spyOn(HistoryShareRequest, "create")
        .mockImplementation(async (doc) => ({
          ...doc,
          createdAt: new Date(),
        }));

      const from = "2026-11-28T00:00:00.000Z";
      const to = "2026-11-30T00:00:00.000Z";

      const created = await historyRequestService.createHistoryRequest(
        { deviceId: "TG-001", from, to, reason: "Pre-fall check" },
        { _id: responderId, role: "responder" },
      );

      expect(created.status).toBe("pending");
      expect(created.deviceId).toBe("TG-001");
      expect(socketManager.broadcastTelemetry).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "history_share_requested",
          userId: String(ownerId),
          deviceId: "TG-001",
        }),
      );

      // Test sanitizeTelemetrySlice bounds strictly within [from, to]
      const sliced = historyRequestService.sanitizeTelemetrySlice(
        {
          vitals: [
            { heartRate: 70, spo2: 98, timestamp: "2026-11-27T23:59:59.000Z" },
            { heartRate: 88, spo2: 97, timestamp: "2026-11-29T10:00:00.000Z" },
          ],
          locations: [
            { latitude: 20.3, longitude: 85.8, timestamp: "2026-11-29T10:00:00.000Z" },
          ],
        },
        from,
        to,
      );

      expect(sliced.vitals).toHaveLength(1);
      expect(sliced.vitals[0].heartRate).toBe(88);
      expect(sliced.locations).toHaveLength(1);

      createSpy.mockRestore();
    });

    it("fails closed when AuditLog fails before reading a fulfilled snapshot", async () => {
      const findOneSpy = jest.spyOn(HistoryShareRequest, "findOne").mockResolvedValue({
        requestId: "req-123",
        deviceId: "TG-001",
        targetUserId: ownerId,
        requestedByUserId: responderId,
        status: "fulfilled",
        payload: { vitals: [{ heartRate: 90, spo2: 95 }], environment: [], locations: [] },
      });

      AuditLog.create.mockRejectedValue(new Error("Audit replica down"));

      await expect(
        historyRequestService.getHistoryRequestSnapshot("req-123", {
          _id: responderId,
          role: "responder",
        }),
      ).rejects.toMatchObject({ statusCode: 500, code: "AUDIT_FAILURE" });

      findOneSpy.mockRestore();
    });
  });
});
