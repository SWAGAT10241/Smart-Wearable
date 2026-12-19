const mongoose = require("mongoose");
const FallEvent = require("../models/FallEvent");
const { updateFallStatus } = require("../services/fallService");

jest.mock("../models/FallEvent", () => ({
  findOneAndUpdate: jest.fn(),
}));

describe("fallService.updateFallStatus (Undo & validation hardening)", () => {
  const validFallId = new mongoose.Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("rejects invalid or non-string statuses before hitting MongoDB", async () => {
    await expect(updateFallStatus("u-1", validFallId, "")).rejects.toMatchObject({
      statusCode: 400,
      code: "VALIDATION_ERROR",
    });
    await expect(updateFallStatus("u-1", validFallId, "hacked")).rejects.toMatchObject({
      statusCode: 400,
      code: "VALIDATION_ERROR",
    });
    await expect(updateFallStatus("u-1", validFallId, { $ne: null })).rejects.toMatchObject({
      statusCode: 400,
      code: "VALIDATION_ERROR",
    });
    expect(FallEvent.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it("rejects malformed fallId with 400 INVALID_FALL_ID instead of CastError 500", async () => {
    await expect(updateFallStatus("u-1", "not-an-object-id", "detected")).rejects.toMatchObject({
      statusCode: 400,
      code: "INVALID_FALL_ID",
    });
    expect(FallEvent.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it("supports Undo transition back to detected and broadcasts scoped fall_status_update", async () => {
    const mockUpdated = {
      _id: validFallId,
      userId: "u-1",
      deviceId: "TG-01",
      status: "detected",
    };
    FallEvent.findOneAndUpdate.mockResolvedValueOnce(mockUpdated);
    const broadcast = jest.fn();

    const result = await updateFallStatus("u-1", validFallId, "detected", broadcast);

    expect(result).toEqual(mockUpdated);
    expect(FallEvent.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: validFallId, userId: "u-1" },
      { $set: { status: "detected" } },
      { new: true, runValidators: true },
    );
    expect(broadcast).toHaveBeenCalledWith({
      type: "fall_status_update",
      userId: "u-1",
      deviceId: "TG-01",
      data: mockUpdated,
    });
  });
});
