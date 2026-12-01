const express = require("express");
const protect = require("../middleware/authMiddleware");
const { queryLimiter } = require("../middleware/rateLimiter");
const historyRequestController = require("../controllers/historyRequestController");

function historyRequestRoutes() {
  const router = express.Router();
  router.use(queryLimiter);
  router.use(protect);

  // POST /api/history-requests — Request bounded multi-day telemetry from wearable owner
  router.post("/", historyRequestController.createRequest);

  // GET /api/history-requests/pending — Incoming approval queue for device owner
  router.get("/pending", historyRequestController.getPendingRequests);

  // GET /api/history-requests/outgoing — Requests initiated by current user
  router.get("/outgoing", historyRequestController.getOutgoingRequests);

  // POST /api/history-requests/:requestId/respond — Approve (+ upload slice) or reject
  router.post("/:requestId/respond", historyRequestController.respondToRequest);

  // GET /api/history-requests/:requestId — Retrieve fulfilled telemetry snapshot (audited)
  router.get("/:requestId", historyRequestController.getRequestSnapshot);

  return router;
}

module.exports = historyRequestRoutes;
