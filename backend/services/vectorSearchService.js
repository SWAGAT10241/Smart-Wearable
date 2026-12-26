const { postgresManager } = require("../config/postgres");
const { redactPayload } = require("./searchSinkService");

const DEFAULT_DIMENSIONS = 1536;
const DEFAULT_TOP_K = 5;
const MAX_TOP_K = 25;
const ALLOWED_CATEGORIES = new Set([
  "safety_guide",
  "rescue_protocol",
  "first_aid",
  "incident_playbook",
]);

function validateEmbedding(embedding, dimensions = DEFAULT_DIMENSIONS) {
  if (!Array.isArray(embedding) || embedding.length !== dimensions) {
    throw new Error(`Embedding must be an array of exactly ${dimensions} numbers`);
  }
  for (let i = 0; i < embedding.length; i += 1) {
    const val = embedding[i];
    if (typeof val !== "number" || !Number.isFinite(val)) {
      throw new Error(`Embedding element at index ${i} must be a finite number`);
    }
  }
  return embedding;
}

function toPgVectorLiteral(embedding, dimensions = DEFAULT_DIMENSIONS) {
  const valid = validateEmbedding(embedding, dimensions);
  return `[${valid.join(",")}]`;
}

/**
 * Provider-agnostic RAG vector search service backed by PostgreSQL pgvector.
 * Enforces metadata redaction so sensitive health/location/auth data never enters the index.
 */
function createVectorSearchService({
  db = postgresManager,
  dimensions = DEFAULT_DIMENSIONS,
} = {}) {
  function isConfigured() {
    return Boolean(db && typeof db.isConfigured === "function" && db.isConfigured());
  }

  async function upsertDocument({
    docKey,
    category = "safety_guide",
    title,
    content,
    metadata = {},
    embedding,
  }) {
    if (!docKey || typeof docKey !== "string") {
      throw new Error("docKey is required");
    }
    if (!title || typeof title !== "string") {
      throw new Error("title is required");
    }
    if (!content || typeof content !== "string") {
      throw new Error("content is required");
    }
    if (!ALLOWED_CATEGORIES.has(category)) {
      throw new Error(`Unsupported category: ${category}`);
    }

    const vectorLiteral = toPgVectorLiteral(embedding, dimensions);
    const safeMetadata = redactPayload(metadata);

    const sql = `
      INSERT INTO knowledge_documents (doc_key, category, title, content, metadata, embedding, updated_at)
      VALUES ($1, $2, $3, $4, $5::jsonb, $6::vector, NOW())
      ON CONFLICT (doc_key) DO UPDATE SET
        category = EXCLUDED.category,
        title = EXCLUDED.title,
        content = EXCLUDED.content,
        metadata = EXCLUDED.metadata,
        embedding = EXCLUDED.embedding,
        updated_at = NOW()
      RETURNING id, doc_key, category, title, metadata, updated_at
    `;

    const result = await db.query(sql, [
      docKey.trim(),
      category,
      title.trim(),
      content,
      JSON.stringify(safeMetadata),
      vectorLiteral,
    ]);
    return result.rows?.[0] || null;
  }

  async function searchSimilar({
    embedding,
    category = null,
    limit = DEFAULT_TOP_K,
  }) {
    const vectorLiteral = toPgVectorLiteral(embedding, dimensions);
    const boundedLimit = Math.min(Math.max(1, Number(limit) || DEFAULT_TOP_K), MAX_TOP_K);

    if (category && !ALLOWED_CATEGORIES.has(category)) {
      throw new Error(`Unsupported category: ${category}`);
    }

    const params = [vectorLiteral];
    let whereClause = "";
    if (category) {
      params.push(category);
      whereClause = `WHERE category = $${params.length}`;
    }
    params.push(boundedLimit);

    const sql = `
      SELECT
        doc_key,
        category,
        title,
        content,
        metadata,
        1 - (embedding <=> $1::vector) AS similarity
      FROM knowledge_documents
      ${whereClause}
      ORDER BY embedding <=> $1::vector ASC
      LIMIT $${params.length}
    `;

    const result = await db.query(sql, params);
    return result.rows || [];
  }

  return {
    isConfigured,
    upsertDocument,
    searchSimilar,
  };
}

module.exports = {
  DEFAULT_DIMENSIONS,
  ALLOWED_CATEGORIES,
  validateEmbedding,
  toPgVectorLiteral,
  createVectorSearchService,
};
