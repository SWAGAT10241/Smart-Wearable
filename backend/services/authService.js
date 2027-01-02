const crypto = require("crypto");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");
const AppError = require("../utils/appError");
const config = require("../config/env");
const { encryptFields, decryptFields } = require("../utils/fieldEncryption");

const SENSITIVE_USER_FIELDS = ["phoneNumber", "emergencyContactPhone"];
const DUMMY_BCRYPT_ROUNDS = 10;

let dummyPasswordHashPromise = null;

function getDummyPasswordHash() {
  if (!dummyPasswordHashPromise) {
    dummyPasswordHashPromise = bcrypt
      .hash(crypto.randomBytes(32).toString("hex"), DUMMY_BCRYPT_ROUNDS)
      .catch((err) => {
        dummyPasswordHashPromise = null;
        throw err;
      });
  }
  return dummyPasswordHashPromise;
}

if (process.env.NODE_ENV !== "test") {
  getDummyPasswordHash().catch(() => {});
}

function getFieldEncryptionKeyring() {
  const activeKey = String(process.env.FIELD_ENCRYPTION_KEY || "").trim();
  if (!activeKey) return null;

  const activeKeyId = String(process.env.FIELD_ENCRYPTION_KEY_ID || "k1").trim() || "k1";
  const keys = { [activeKeyId]: activeKey, v1: activeKey };

  const previousRaw = String(process.env.FIELD_ENCRYPTION_PREVIOUS_KEYS || "").trim();
  if (previousRaw) {
    previousRaw
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean)
      .forEach((entry, index) => {
        const sep = entry.indexOf(":");
        if (sep > 0) {
          keys[entry.slice(0, sep).trim()] = entry.slice(sep + 1).trim();
        } else {
          keys[`prev_${index + 1}`] = entry;
        }
      });
  }

  return { activeKeyId, legacyKey: keys.v1, keys };
}

function encryptUserSensitiveFields(record) {
  const keyring = getFieldEncryptionKeyring();
  if (!keyring) return record;
  return encryptFields(record, SENSITIVE_USER_FIELDS, keyring);
}

function decryptUserSensitiveFields(record) {
  const keyring = getFieldEncryptionKeyring();
  if (!keyring || !record) return record;
  const plain = typeof record.toObject === "function" ? record.toObject() : record;
  return decryptFields(plain, SENSITIVE_USER_FIELDS, keyring, { passthroughLegacy: true });
}

/**
 * Generate a signed JWT for the given user ID.
 *
 * @param {string} userId - Mongo ID of the user
 * @returns {string} Signed JWT
 */
function signToken(userId) {
  return jwt.sign({ userId }, config.jwtSecret, {
    expiresIn: "30d",
  });
}

function serializeAuthUser(user) {
  const resolved = decryptUserSensitiveFields(user);
  return {
    id: resolved._id,
    username: resolved.username,
    email: resolved.email,
    phoneNumber: resolved.phoneNumber,
    emergencyContactName: resolved.emergencyContactName,
    emergencyContactPhone: resolved.emergencyContactPhone,
    height: resolved.height,
    weight: resolved.weight,
    profileComplete: resolved.profileComplete,
    ...(resolved.authProvider ? { authProvider: resolved.authProvider } : {}),
    ...(resolved.role ? { role: resolved.role } : {}),
  };
}

/**
 * Register a new user with local credentials.
 *
 * @param {object} payload
 * @returns {Promise<{token: string, user: object}>}
 */
async function registerUser(payload) {
  const {
    username,
    password,
    email,
    phoneNumber,
    emergencyContactName,
    emergencyContactPhone,
    height,
    weight,
  } = payload;

  if (
    !username ||
    !password ||
    !email ||
    typeof username !== "string" ||
    typeof password !== "string" ||
    typeof email !== "string" ||
    !phoneNumber ||
    !emergencyContactName ||
    !emergencyContactPhone ||
    !height ||
    !weight
  ) {
    throw new AppError(
      "All fields are required, including emergency contact details",
      400,
      "VALIDATION_ERROR",
    );
  }

  const sanitizedEmail = String(email).trim().toLowerCase();
  const existingQuery = User.findOne({ email: sanitizedEmail });
  const existing =
    existingQuery && typeof existingQuery.select === "function"
      ? await existingQuery.select("_id").lean()
      : await existingQuery;
  if (existing) {
    throw new AppError("Email already registered", 409, "EMAIL_EXISTS");
  }

  const encryptedContacts = encryptUserSensitiveFields({
    phoneNumber: String(phoneNumber).trim(),
    emergencyContactPhone: String(emergencyContactPhone).trim(),
  });

  const user = await User.create({
    username: String(username).trim(),
    password,
    email: sanitizedEmail,
    phoneNumber: encryptedContacts.phoneNumber,
    emergencyContactName: String(emergencyContactName).trim(),
    emergencyContactPhone: encryptedContacts.emergencyContactPhone,
    height: Number(height),
    weight: Number(weight),
    authProvider: "local",
    profileComplete: true,
  });

  const token = signToken(user._id);

  return {
    token,
    user: serializeAuthUser(user),
  };
}

/**
 * Authenticate user with email and password.
 *
 * @param {object} credentials
 * @param {string} credentials.email
 * @param {string} credentials.password
 * @returns {Promise<{token: string, user: object}>}
 */
async function loginUser({ email, password }) {
  if (
    !email ||
    !password ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim()
  ) {
    throw new AppError("Invalid email or password", 401, "INVALID_CREDENTIALS");
  }

  const sanitizedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ email: sanitizedEmail }).select("+password");

  if (!user || !user.password) {
    // Run a dummy cost-matched bcrypt comparison to equalize timing and prevent account enumeration
    const dummyHash = await getDummyPasswordHash();
    await bcrypt.compare(password, dummyHash);
    throw new AppError("Invalid email or password", 401, "INVALID_CREDENTIALS");
  }

  const match = await user.comparePassword(password);
  if (!match) {
    throw new AppError("Invalid email or password", 401, "INVALID_CREDENTIALS");
  }

  const token = signToken(user._id);

  return {
    token,
    user: serializeAuthUser(user),
  };
}

/**
 * Complete additional profile details for OAuth registered users.
 *
 * @param {string} userId - Authenticated user ID
 * @param {object} payload
 * @returns {Promise<{message: string, user: object}>}
 */
async function completeProfile(userId, payload) {
  if (!userId || (typeof userId !== "string" && !mongoose.isValidObjectId(userId))) {
    throw new AppError("Invalid user ID provided", 400, "INVALID_ID");
  }

  const {
    phoneNumber,
    emergencyContactName,
    emergencyContactPhone,
    height,
    weight,
  } = payload || {};

  if (
    !phoneNumber ||
    !emergencyContactName ||
    !emergencyContactPhone ||
    !height ||
    !weight
  ) {
    throw new AppError(
      "All fields are required, including emergency contact details",
      400,
      "VALIDATION_ERROR",
    );
  }

  const encryptedContacts = encryptUserSensitiveFields({
    phoneNumber: String(phoneNumber).trim(),
    emergencyContactPhone: String(emergencyContactPhone).trim(),
  });

  const user = await User.findByIdAndUpdate(
    String(userId),
    {
      phoneNumber: encryptedContacts.phoneNumber,
      emergencyContactName: String(emergencyContactName).trim(),
      emergencyContactPhone: encryptedContacts.emergencyContactPhone,
      height: Number(height),
      weight: Number(weight),
      profileComplete: true,
    },
    {
      new: true,
      runValidators: true,
    },
  );

  if (!user) {
    throw new AppError("User not found", 404, "USER_NOT_FOUND");
  }

  return {
    message: "Profile completed successfully",
    user: serializeAuthUser(user),
  };
}

/**
 * Retrieve the current authenticated user's profile.
 *
 * @param {string} userId
 * @returns {Promise<object>}
 */
async function getCurrentUser(userId) {
  if (!userId || (typeof userId !== "string" && !mongoose.isValidObjectId(userId))) {
    throw new AppError("Invalid user ID provided", 400, "INVALID_ID");
  }
  const user = await User.findById(String(userId));
  if (!user) {
    throw new AppError("User not found", 404, "USER_NOT_FOUND");
  }
  return decryptUserSensitiveFields(user);
}

module.exports = {
  signToken,
  getFieldEncryptionKeyring,
  encryptUserSensitiveFields,
  decryptUserSensitiveFields,
  registerUser,
  loginUser,
  completeProfile,
  getCurrentUser,
};
