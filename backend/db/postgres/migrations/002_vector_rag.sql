-- SWAAS Phase 4: Vector DB / RAG Semantic Layer (pgvector)
-- Stores non-PII safety guides, rescue protocols, and redacted incident playbooks only.
-- Never store raw GPS coordinates, vitals, tokens, or unredacted personal data here.

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS knowledge_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doc_key TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT 'safety_guide'
    CHECK (category IN ('safety_guide', 'rescue_protocol', 'first_aid', 'incident_playbook')),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  embedding VECTOR(1536) NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_knowledge_documents_category
  ON knowledge_documents(category);

CREATE INDEX IF NOT EXISTS idx_knowledge_documents_embedding_hnsw
  ON knowledge_documents
  USING hnsw (embedding vector_cosine_ops);
