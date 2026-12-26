const {
  validateEmbedding,
  toPgVectorLiteral,
  createVectorSearchService,
} = require("../services/vectorSearchService");

describe("vectorSearchService (Phase 4 pgvector RAG layer)", () => {
  test("validates embedding dimensions and finite numeric values", () => {
    expect(validateEmbedding([0.1, -0.2, 0.3], 3)).toEqual([0.1, -0.2, 0.3]);
    expect(toPgVectorLiteral([0.1, 0.2], 2)).toBe("[0.1,0.2]");
    expect(() => validateEmbedding([0.1], 2)).toThrow("exactly 2 numbers");
    expect(() => validateEmbedding([0.1, Number.NaN], 2)).toThrow("finite number");
  });

  test("redacts sensitive metadata on upsert and enforces category allowlist", async () => {
    const query = jest.fn(async () => ({
      rows: [{ doc_key: "guide-hypothermia", category: "first_aid" }],
    }));
    const service = createVectorSearchService({
      db: { isConfigured: () => true, query },
      dimensions: 3,
    });

    await service.upsertDocument({
      docKey: "guide-hypothermia",
      category: "first_aid",
      title: "Hypothermia Response",
      content: "Move to shelter and warm core slowly.",
      metadata: { source: "manual", latitude: 28.61, token: "secret-tok" },
      embedding: [0.1, 0.2, 0.3],
    });

    expect(query).toHaveBeenCalledTimes(1);
    const params = query.mock.calls[0][1];
    expect(JSON.parse(params[4])).toEqual({
      source: "manual",
      latitude: "[REDACTED]",
      token: "[REDACTED]",
    });
    expect(params[5]).toBe("[0.1,0.2,0.3]");

    await expect(
      service.upsertDocument({
        docKey: "bad",
        category: "unknown_cat",
        title: "Bad",
        content: "Bad",
        embedding: [0.1, 0.2, 0.3],
      }),
    ).rejects.toThrow("Unsupported category");
  });

  test("bounds top-k similarity search and filters by category", async () => {
    const query = jest.fn(async () => ({
      rows: [{ doc_key: "guide-1", similarity: 0.92 }],
    }));
    const service = createVectorSearchService({
      db: { isConfigured: () => true, query },
      dimensions: 2,
    });

    const rows = await service.searchSimilar({
      embedding: [0.5, 0.5],
      category: "rescue_protocol",
      limit: 100,
    });

    expect(rows).toEqual([{ doc_key: "guide-1", similarity: 0.92 }]);
    expect(query.mock.calls[0][0]).toContain("WHERE category = $2");
    expect(query.mock.calls[0][0]).toContain("embedding <=> $1::vector");
    expect(query.mock.calls[0][1]).toEqual(["[0.5,0.5]", "rescue_protocol", 25]);
  });

  test("reports unconfigured when db manager has no POSTGRES_URI", () => {
    const service = createVectorSearchService({
      db: { isConfigured: () => false, query: jest.fn() },
    });
    expect(service.isConfigured()).toBe(false);
  });
});
