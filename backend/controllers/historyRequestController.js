const historyRequestService = require("../services/historyRequestService");
const asyncHandler = require("../utils/asyncHandler");

function extractRequestMeta(req) {
  return {
    ipAddress: req.ip || req.connection?.remoteAddress || "",
    userAgent: req.get?.("user-agent") || req.headers?.["user-agent"] || "",
  };
}

const createRequest = asyncHandler(async (req, res) => {
  const result = await historyRequestService.createHistoryRequest(
    req.body,
    req.user,
    extractRequestMeta(req),
  );
  res.status(201).json(result);
});

const getPendingRequests = asyncHandler(async (req, res) => {
  const result = await historyRequestService.listPendingRequestsForUser(req.user);
  res.json(result);
});

const getOutgoingRequests = asyncHandler(async (req, res) => {
  const result = await historyRequestService.listOutgoingRequests(
    req.user,
    req.query.deviceId,
  );
  res.json(result);
});

const respondToRequest = asyncHandler(async (req, res) => {
  const result = await historyRequestService.respondToHistoryRequest(
    req.params.requestId,
    req.body,
    req.user,
    extractRequestMeta(req),
  );
  res.json(result);
});

const getRequestSnapshot = asyncHandler(async (req, res) => {
  const result = await historyRequestService.getHistoryRequestSnapshot(
    req.params.requestId,
    req.user,
    extractRequestMeta(req),
  );
  res.json(result);
});

module.exports = {
  createRequest,
  getPendingRequests,
  getOutgoingRequests,
  respondToRequest,
  getRequestSnapshot,
};
