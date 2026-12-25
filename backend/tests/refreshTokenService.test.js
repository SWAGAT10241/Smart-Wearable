const mockCreate = jest.fn();
const mockFindOneAndUpdate = jest.fn();
const mockFindOne = jest.fn();
const mockUpdateMany = jest.fn();

jest.mock("../models/RefreshToken", () => ({
  create: (...args) => mockCreate(...args),
  findOneAndUpdate: (...args) => mockFindOneAndUpdate(...args),
  findOne: (...args) => mockFindOne(...args),
  updateMany: (...args) => mockUpdateMany(...args),
}));

const {
  hashRefreshToken,
  issueRefreshToken,
  rotateRefreshToken,
} = require("../services/refreshTokenService");

describe("refreshTokenService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("issues opaque refresh token and stores only its SHA-256 hash", async () => {
    mockCreate.mockResolvedValue({});
    const now = 1_700_000_000_000;

    const result = await issueRefreshToken("user-123", {
      familyId: "fam-1",
      ttlMs: 60_000,
      now,
    });

    expect(typeof result.refreshToken).toBe("string");
    expect(result.refreshToken.length).toBeGreaterThan(20);
    expect(result.familyId).toBe("fam-1");
    expect(mockCreate).toHaveBeenCalledWith({
      userId: "user-123",
      tokenHash: hashRefreshToken(result.refreshToken),
      familyId: "fam-1",
      expiresAt: new Date(now + 60_000),
    });
  });

  test("rotates a valid refresh token atomically inside the same family", async () => {
    mockFindOneAndUpdate.mockResolvedValue({
      userId: "user-123",
      familyId: "fam-1",
    });
    mockCreate.mockResolvedValue({});

    const next = await rotateRefreshToken("old-raw-token", {
      ttlMs: 60_000,
      now: 1_700_000_000_000,
    });

    expect(next.userId).toBe("user-123");
    expect(next.familyId).toBe("fam-1");
    expect(next.refreshToken).not.toBe("old-raw-token");
    expect(mockFindOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        tokenHash: hashRefreshToken("old-raw-token"),
        consumedAt: null,
        revokedAt: null,
      }),
      expect.objectContaining({ $set: expect.any(Object) }),
      { new: true },
    );
  });

  test("revokes the entire family when a consumed refresh token is replayed", async () => {
    mockFindOneAndUpdate.mockResolvedValue(null);
    mockFindOne.mockReturnValue({
      lean: jest.fn().mockResolvedValue({
        familyId: "fam-compromised",
        consumedAt: new Date(),
        revokedAt: null,
      }),
    });
    mockUpdateMany.mockResolvedValue({ modifiedCount: 2 });

    await expect(rotateRefreshToken("replayed-token")).rejects.toMatchObject({
      statusCode: 401,
      code: "REFRESH_TOKEN_REUSED",
    });

    expect(mockUpdateMany).toHaveBeenCalledWith(
      { familyId: "fam-compromised", revokedAt: null },
      expect.objectContaining({ $set: { revokedAt: expect.any(Date) } }),
    );
  });
});
