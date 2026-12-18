const crypto = require("crypto");
const jwt = require("jsonwebtoken");

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-jwt-secret-for-one-tap";

const {
  verifyGoogleIdToken,
  authenticateGoogleOneTap,
  resetJwksCache,
} = require("../services/googleOneTapService");

function createTestRsaKeypair(kid = "test-kid-1") {
  const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
  });
  const jwk = publicKey.export({ format: "jwk" });
  return {
    privateKey,
    jwk: {
      ...jwk,
      kid,
      use: "sig",
      alg: "RS256",
    },
  };
}

describe("googleOneTapService", () => {
  const CLIENT_ID = "1234567890-test.apps.googleusercontent.com";

  beforeEach(() => {
    resetJwksCache();
  });

  test("verifies a valid RS256 Google ID token and extracts identity claims", async () => {
    const { privateKey, jwk } = createTestRsaKeypair("kid-valid");
    const token = jwt.sign(
      {
        sub: "google-sub-101",
        email: "Hiker.One@Example.com",
        email_verified: true,
        name: "Hiker One",
      },
      privateKey,
      {
        algorithm: "RS256",
        keyid: "kid-valid",
        issuer: "https://accounts.google.com",
        audience: CLIENT_ID,
        expiresIn: "5m",
      },
    );

    const identity = await verifyGoogleIdToken(token, {
      clientId: CLIENT_ID,
      jwksLoader: async () => [jwk],
    });

    expect(identity).toEqual({
      sub: "google-sub-101",
      email: "hiker.one@example.com",
      name: "Hiker One",
    });
  });

  test("rejects tokens whose email_verified claim is false", async () => {
    const { privateKey, jwk } = createTestRsaKeypair("kid-unverified");
    const token = jwt.sign(
      {
        sub: "google-sub-102",
        email: "unverified@example.com",
        email_verified: false,
      },
      privateKey,
      {
        algorithm: "RS256",
        keyid: "kid-unverified",
        issuer: "https://accounts.google.com",
        audience: CLIENT_ID,
        expiresIn: "5m",
      },
    );

    await expect(
      verifyGoogleIdToken(token, {
        clientId: CLIENT_ID,
        jwksLoader: async () => [jwk],
      }),
    ).rejects.toMatchObject({
      statusCode: 401,
      code: "GOOGLE_EMAIL_UNVERIFIED",
    });
  });

  test("rejects tokens signed for a different audience", async () => {
    const { privateKey, jwk } = createTestRsaKeypair("kid-wrong-aud");
    const token = jwt.sign(
      {
        sub: "google-sub-103",
        email: "user@example.com",
        email_verified: true,
      },
      privateKey,
      {
        algorithm: "RS256",
        keyid: "kid-wrong-aud",
        issuer: "https://accounts.google.com",
        audience: "other-app.apps.googleusercontent.com",
        expiresIn: "5m",
      },
    );

    await expect(
      verifyGoogleIdToken(token, {
        clientId: CLIENT_ID,
        jwksLoader: async () => [jwk],
      }),
    ).rejects.toMatchObject({
      statusCode: 401,
      code: "INVALID_GOOGLE_TOKEN",
    });
  });

  test("rejects when GOOGLE_CLIENT_ID is not configured", async () => {
    await expect(
      verifyGoogleIdToken("header.payload.sig", { clientId: "" }),
    ).rejects.toMatchObject({
      statusCode: 503,
      code: "GOOGLE_OAUTH_DISABLED",
    });
  });

  test("creates a new Google user with profileComplete=false and returns signed JWT", async () => {
    const { privateKey, jwk } = createTestRsaKeypair("kid-create");
    const token = jwt.sign(
      {
        sub: "google-sub-200",
        email: "new.hiker@trailguard.org",
        email_verified: true,
        name: "New Hiker",
      },
      privateKey,
      {
        algorithm: "RS256",
        keyid: "kid-create",
        issuer: "accounts.google.com",
        audience: CLIENT_ID,
        expiresIn: "5m",
      },
    );

    const createCalls = [];
    const MockUser = {
      findOne: async () => null,
      create: async (doc) => {
        createCalls.push(doc);
        return {
          _id: "user-mongo-200",
          ...doc,
          role: "citizen",
        };
      },
    };

    const result = await authenticateGoogleOneTap(token, {
      clientId: CLIENT_ID,
      jwksLoader: async () => [jwk],
      UserModel: MockUser,
    });

    expect(createCalls).toEqual([
      {
        googleId: "google-sub-200",
        username: "New Hiker",
        email: "new.hiker@trailguard.org",
        authProvider: "google",
        profileComplete: false,
      },
    ]);
    expect(result.token).toBeTruthy();
    expect(result.user).toEqual({
      id: "user-mongo-200",
      username: "New Hiker",
      email: "new.hiker@trailguard.org",
      authProvider: "google",
      profileComplete: false,
      role: "citizen",
    });
  });

  test("links googleId to an existing email-matched account cleanly", async () => {
    const { privateKey, jwk } = createTestRsaKeypair("kid-link");
    const token = jwt.sign(
      {
        sub: "google-sub-300",
        email: "existing@trailguard.org",
        email_verified: true,
        name: "Existing User",
      },
      privateKey,
      {
        algorithm: "RS256",
        keyid: "kid-link",
        issuer: "https://accounts.google.com",
        audience: CLIENT_ID,
        expiresIn: "5m",
      },
    );

    let saved = false;
    const existingUser = {
      _id: "user-mongo-300",
      username: "existing_op",
      email: "existing@trailguard.org",
      authProvider: "local",
      profileComplete: true,
      role: "citizen",
      googleId: null,
      save: async () => {
        saved = true;
      },
    };

    const result = await authenticateGoogleOneTap(token, {
      clientId: CLIENT_ID,
      jwksLoader: async () => [jwk],
      UserModel: {
        findOne: async () => existingUser,
      },
    });

    expect(saved).toBe(true);
    expect(existingUser.googleId).toBe("google-sub-300");
    expect(result.user.profileComplete).toBe(true);
  });
});
