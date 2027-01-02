process.env.NODE_ENV = "test";

jest.mock("../models/User");

const bcrypt = require("bcrypt");
const User = require("../models/User");
const authService = require("../services/authService");

function mockFindOneResult(value) {
  User.findOne.mockReturnValue({
    select: jest.fn().mockResolvedValue(value),
  });
}

describe("authService.loginUser timing-safe account enumeration guard", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("executes bcrypt.compare against a cost-10 dummy hash when user does not exist", async () => {
    const compareSpy = jest.spyOn(bcrypt, "compare");
    mockFindOneResult(null);

    await expect(
      authService.loginUser({ email: "ghost@swaas.test", password: "WrongPassword1!" }),
    ).rejects.toMatchObject({
      statusCode: 401,
      code: "INVALID_CREDENTIALS",
      message: "Invalid email or password",
    });

    expect(compareSpy).toHaveBeenCalledTimes(1);
    const [candidate, hash] = compareSpy.mock.calls[0];
    expect(candidate).toBe("WrongPassword1!");
    expect(typeof hash).toBe("string");
    expect(hash).toMatch(/^\$2[aby]\$10\$/);
    compareSpy.mockRestore();
  });

  test("executes bcrypt.compare against dummy hash for OAuth-only accounts with no password", async () => {
    const compareSpy = jest.spyOn(bcrypt, "compare");
    mockFindOneResult({
      _id: "507f1f77bcf86cd799439012",
      email: "oauth@swaas.test",
      authProvider: "google",
      password: null,
    });

    await expect(
      authService.loginUser({ email: "oauth@swaas.test", password: "AnyPassword1!" }),
    ).rejects.toMatchObject({
      statusCode: 401,
      code: "INVALID_CREDENTIALS",
      message: "Invalid email or password",
    });

    expect(compareSpy).toHaveBeenCalledTimes(1);
    compareSpy.mockRestore();
  });

  test("returns the exact same 401 INVALID_CREDENTIALS error for wrong password on existing user", async () => {
    const comparePassword = jest.fn().mockResolvedValue(false);
    mockFindOneResult({
      _id: "507f1f77bcf86cd799439013",
      email: "hiker@swaas.test",
      password: "existing-bcrypt-hash",
      comparePassword,
    });

    await expect(
      authService.loginUser({ email: "hiker@swaas.test", password: "WrongPassword1!" }),
    ).rejects.toMatchObject({
      statusCode: 401,
      code: "INVALID_CREDENTIALS",
      message: "Invalid email or password",
    });

    expect(comparePassword).toHaveBeenCalledWith("WrongPassword1!");
  });
});
