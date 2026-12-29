process.env.NODE_ENV = "test";

jest.mock("../models/Device");
jest.mock("../models/VitalsReading");
jest.mock("../models/EnvironmentReading");
jest.mock("../models/LocationReading");
jest.mock("../models/FallEvent");
jest.mock("../models/User");
jest.mock("../services/emergencyService", () => ({
  dispatchEmergencyAlerts: jest.fn().mockResolvedValue({}),
}));

const Device = require("../models/Device");
const VitalsReading = require("../models/VitalsReading");
const EnvironmentReading = require("../models/EnvironmentReading");
const LocationReading = require("../models/LocationReading");
const FallEvent = require("../models/FallEvent");
const User = require("../models/User");
const { dispatchEmergencyAlerts } = require("../services/emergencyService");
const { processReadingsBatch, MAX_BATCH_SIZE } = require("../services/telemetryService");

describe("telemetryService.processReadingsBatch (Batch DB Writes)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    VitalsReading.insertMany.mockImplementation(async (docs) => docs);
    EnvironmentReading.insertMany.mockImplementation(async (docs) => docs);
    LocationReading.insertMany.mockImplementation(async (docs) => docs);
    FallEvent.insertMany.mockImplementation(async (docs) => docs);
    User.findById.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        username: "swagat",
        emergencyContactPhone: "+919800000000",
      }),
    });
  });

  test("batches vitals, environment, location, and fall writes via insertMany({ ordered: false })", async () => {
    const saveMock = jest.fn().mockResolvedValue({});
    const device = {
      deviceId: "SWAAS-01",
      deviceName: "SWAAS Wearable",
      userId: "user-1",
      status: "active",
      save: saveMock,
    };
    Device.findOne.mockResolvedValue(device);

    const broadcast = jest.fn();
    const result = await processReadingsBatch(
      [
        {
          heartRate: 76,
          spo2: 98,
          temperature: 24.5,
          humidity: 52,
          latitude: 27.1,
          longitude: 88.2,
          timestamp: "2026-12-29T08:00:00.000Z",
        },
        {
          heartRate: 118,
          spo2: 96,
          fallDetected: true,
          severity: "severe",
          latitude: 27.11,
          longitude: 88.21,
          timestamp: "2026-12-29T08:00:05.000Z",
        },
      ],
      broadcast,
      device,
    );

    expect(VitalsReading.insertMany).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ deviceId: "SWAAS-01", heartRate: 76 }),
        expect.objectContaining({ deviceId: "SWAAS-01", heartRate: 118 }),
      ]),
      { ordered: false },
    );
    expect(EnvironmentReading.insertMany).toHaveBeenCalledTimes(1);
    expect(LocationReading.insertMany).toHaveBeenCalledTimes(1);
    expect(FallEvent.insertMany).toHaveBeenCalledTimes(1);
    expect(dispatchEmergencyAlerts).toHaveBeenCalledTimes(1);
    expect(saveMock).toHaveBeenCalledTimes(1);
    expect(result.counts).toEqual({
      packets: 2,
      vitals: 2,
      environment: 1,
      location: 2,
      falls: 1,
    });
  });

  test("rejects empty batches, oversized batches, and unpaired vitals fields", async () => {
    const device = { deviceId: "SWAAS-01", userId: "user-1", save: jest.fn() };

    await expect(processReadingsBatch([], jest.fn(), device)).rejects.toMatchObject({
      statusCode: 400,
    });

    const oversized = Array.from({ length: MAX_BATCH_SIZE + 1 }, () => ({
      heartRate: 72,
      spo2: 98,
    }));
    await expect(processReadingsBatch(oversized, jest.fn(), device)).rejects.toMatchObject({
      statusCode: 400,
    });

    await expect(
      processReadingsBatch([{ heartRate: 80 }], jest.fn(), device),
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(VitalsReading.insertMany).not.toHaveBeenCalled();
  });
});
