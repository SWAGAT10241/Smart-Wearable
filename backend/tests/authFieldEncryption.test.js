process.env.NODE_ENV = "test";

jest.mock("../models/User");

const User = require("../models/User");
const authService = require("../services/authService");
const { isEncryptedField } = require("../utils/fieldEncryption");

const TEST_KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

describe("authService sensitive field encryption wiring", () => {
  const originalKey = process.env.FIELD_ENCRYPTION_KEY;
  const originalKeyId = process.env.FIELD_ENCRYPTION_KEY_ID;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.FIELD_ENCRYPTION_KEY = TEST_KEY;
    process.env.FIELD_ENCRYPTION_KEY_ID = "k1";
  });

  afterEach(() => {
    if (originalKey === undefined) delete process.env.FIELD_ENCRYPTION_KEY;
    else process.env.FIELD_ENCRYPTION_KEY = originalKey;

    if (originalKeyId === undefined) delete process.env.FIELD_ENCRYPTION_KEY_ID;
    else process.env.FIELD_ENCRYPTION_KEY_ID = originalKeyId;
  });

  test("encrypts phoneNumber and emergencyContactPhone at rest and decrypts on serialize/getCurrentUser", async () => {
    User.findOne.mockReturnValue({ select: jest.fn().mockReturnValue({ lean: jest.fn().mockResolvedValue(null) }) });

    let persistedDoc = null;
    User.create.mockImplementation(async (doc) => {
      persistedDoc = { _id: "507f1f77bcf86cd799439011", ...doc };
      return persistedDoc;
    });

    const result = await authService.registerUser({
      username: "swagat",
      email: "swagat@swaas.test",
      password: "Password123!",
      phoneNumber: "+919876543210",
      emergencyContactName: "Riya",
      emergencyContactPhone: "+919811112222",
      height: 175,
      weight: 70,
    });

    expect(isEncryptedField(persistedDoc.phoneNumber)).toBe(true);
    expect(isEncryptedField(persistedDoc.emergencyContactPhone)).toBe(true);
    expect(persistedDoc.phoneNumber).not.toBe("+919876543210");

    expect(result.user.phoneNumber).toBe("+919876543210");
    expect(result.user.emergencyContactPhone).toBe("+919811112222");

    User.findById.mockResolvedValue({
      toObject: () => ({ ...persistedDoc }),
    });
    const fetched = await authService.getCurrentUser("507f1f77bcf86cd799439011");
    expect(fetched.phoneNumber).toBe("+919876543210");
    expect(fetched.emergencyContactPhone).toBe("+919811112222");
  });
});
