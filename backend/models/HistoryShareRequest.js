const mongoose = require("mongoose");
const crypto = require("crypto");

const DEFAULT_REQUEST_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours ephemeral window

const historyShareRequestSchema = new mongoose.Schema(
  {
    requestId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      default: () => crypto.randomUUID(),
    },
    deviceId: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    targetUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    requestedByUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    requestedByRole: {
      type: String,
      enum: ["citizen", "responder", "coordinator", "admin"],
      required: true,
    },
    windowStart: {
      type: Date,
      required: true,
    },
    windowEnd: {
      type: Date,
      required: true,
    },
    reason: {
      type: String,
      trim: true,
      maxlength: 240,
      default: "Multi-day incident and telemetry review",
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "fulfilled", "expired"],
      default: "pending",
      index: true,
    },
    payload: {
      vitals: { type: Array, default: [] },
      environment: { type: Array, default: [] },
      locations: { type: Array, default: [] },
    },
    respondedAt: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + DEFAULT_REQUEST_TTL_MS),
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

// Automatic ephemeral purge after 24 hours
historyShareRequestSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
historyShareRequestSchema.index({ targetUserId: 1, status: 1, createdAt: -1 });
historyShareRequestSchema.index({ requestedByUserId: 1, createdAt: -1 });

module.exports = mongoose.model("HistoryShareRequest", historyShareRequestSchema);
