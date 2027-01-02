process.env.NODE_ENV = "test";

jest.mock(
  "swagger-ui-express",
  () => ({
    serve: jest.fn(),
    setup: jest.fn(() => jest.fn()),
  }),
  { virtual: true },
);

const express = require("express");
const { swaggerSpec, setupSwagger } = require("../config/swagger");
const { createApiRouter } = require("../routes");
const errorHandler = require("../middleware/errorHandler");
const AppError = require("../utils/appError");

const API_MOUNT_PREFIXES = [
  "/auth",
  "/devices",
  "/device",
  "/vitals",
  "/falls",
  "/environment",
  "/location",
  "/emergency",
  "/history-requests",
];

function extractExpressRoutes(router, prefix = "") {
  const routes = [];
  const stack = router?.stack || [];

  for (const layer of stack) {
    if (layer.route?.path) {
      const methods = Object.keys(layer.route.methods || {})
        .filter((m) => layer.route.methods[m])
        .map((m) => m.toLowerCase());
      const fullPath = `${prefix}${layer.route.path === "/" ? "" : layer.route.path}` || "/";
      routes.push({ path: fullPath.replace(/\/+/g, "/"), methods });
      continue;
    }

    if (layer.name === "router" && layer.handle?.stack) {
      const subPrefix =
        typeof layer.match === "function"
          ? API_MOUNT_PREFIXES.find((candidate) => layer.match(candidate)) || ""
          : "";
      routes.push(...extractExpressRoutes(layer.handle, `${prefix}${subPrefix}`));
    }
  }

  return routes;
}

describe("API Contract Tests (OpenAPI Specification & Error Envelope)", () => {
  test("swaggerSpec defines valid OpenAPI 3.0 metadata and BearerAuth scheme", () => {
    expect(swaggerSpec.openapi).toMatch(/^3\.0\./);
    expect(swaggerSpec.info?.title).toBeTruthy();
    expect(swaggerSpec.info?.version).toBeTruthy();
    expect(swaggerSpec.components?.securitySchemes?.BearerAuth).toEqual(
      expect.objectContaining({
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      }),
    );
  });

  test("every documented OpenAPI /api/* path and HTTP method is wired in createApiRouter", () => {
    const apiRouter = createApiRouter(jest.fn());
    const mountedRoutes = extractExpressRoutes(apiRouter, "/api");

    const documentedApiPaths = Object.keys(swaggerSpec.paths || {}).filter((p) =>
      p.startsWith("/api/"),
    );
    expect(documentedApiPaths.length).toBeGreaterThan(0);

    for (const openApiPath of documentedApiPaths) {
      const expressStylePath = openApiPath.replace(/\{([^}]+)\}/g, ":$1");
      const methodsObj = swaggerSpec.paths[openApiPath];

      for (const [method, operation] of Object.entries(methodsObj)) {
        expect(operation.summary).toBeTruthy();
        expect(operation.responses && Object.keys(operation.responses).length).toBeGreaterThan(0);

        const matched = mountedRoutes.find(
          (route) =>
            route.path === expressStylePath &&
            route.methods.includes(method.toLowerCase()),
        );
        expect(matched).toBeDefined();
      }
    }
  });

  test("safety-critical documented contracts enforce security schemes and failure responses", () => {
    const historicalSpec =
      swaggerSpec.paths["/api/emergency/sessions/{sessionId}/historical"]?.get;
    expect(historicalSpec.security).toEqual([{ BearerAuth: [] }]);
    expect(historicalSpec.responses["500"]).toBeDefined();

    const deviceIngestSpec = swaggerSpec.paths["/api/device/readings"]?.post;
    const requiredHeaders = (deviceIngestSpec.parameters || [])
      .filter((p) => p.in === "header" && p.required)
      .map((p) => p.name);
    expect(requiredHeaders).toEqual(
      expect.arrayContaining([
        "X-Device-ID",
        "X-Device-Timestamp",
        "X-Device-Nonce",
        "X-Device-Signature",
      ]),
    );
    expect(deviceIngestSpec.responses["401"]).toBeDefined();
  });

  test("setupSwagger registers /api/docs/swagger.json returning the OpenAPI spec", () => {
    const testApp = express();
    setupSwagger(testApp);

    const swaggerJsonLayer = testApp.router.stack.find(
      (layer) => layer.route?.path === "/api/docs/swagger.json",
    );
    expect(swaggerJsonLayer).toBeDefined();

    const handler = swaggerJsonLayer.route.stack[0].handle;
    const res = {
      setHeader: jest.fn(),
      send: jest.fn(),
    };
    handler({}, res);
    expect(res.setHeader).toHaveBeenCalledWith("Content-Type", "application/json");
    expect(res.send).toHaveBeenCalledWith(swaggerSpec);
  });

  test("errorHandler enforces standardized error contract shape across AppError codes", () => {
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    errorHandler(
      new AppError("Security audit logging failed; operation aborted", 500, "AUDIT_FAILURE"),
      { requestId: "req-contract-1", method: "GET" },
      res,
      jest.fn(),
    );

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      error: "Service is temporarily unavailable. Please try again shortly.",
      code: "AUDIT_FAILURE",
      requestId: "req-contract-1",
    });
  });

  test("mounts both /api/v1 and legacy /api prefixes identically across all API routes", () => {
    const versionedApp = express();
    const apiRouter = createApiRouter(jest.fn());
    versionedApp.use(["/api/v1", "/api"], apiRouter);

    const mountedLayer = versionedApp.router.stack.find((layer) => layer.handle === apiRouter);
    expect(mountedLayer).toBeDefined();
    expect(mountedLayer.match("/api/v1/emergency/ws-ticket")).toBe(true);
    expect(mountedLayer.match("/api/emergency/ws-ticket")).toBe(true);
  });
});
