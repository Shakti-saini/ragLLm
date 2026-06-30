/**
 * Vector DB abstraction — supports ChromaDB (local) and Pinecone (production).
 * Switch via VECTOR_DB env var: 'chroma' | 'pinecone'
 */

// ─── ChromaDB adapter ────────────────────────────────────────────────────────

async function getChromaCollection(name = "pdf_documents") {
  const { ChromaClient } = require("chromadb");
  const client = new ChromaClient({ path: process.env.CHROMA_URL || "http://localhost:8000" });
  return client.getOrCreateCollection({ name });
}

async function upsertToChroma(chunks) {
  const collection = await getChromaCollection();
  await collection.upsert({
    ids: chunks.map((c) => c.id),
    embeddings: chunks.map((c) => c.embedding),
    documents: chunks.map((c) => c.text),
    metadatas: chunks.map((c) => c.metadata),
  });
}

async function queryChroma(embedding, documentId, topK = 5) {
  const collection = await getChromaCollection();
  const where = documentId ? { documentId } : undefined;
  const results = await collection.query({
    queryEmbeddings: [embedding],
    nResults: topK,
    where,
  });

  return results.documents[0].map((doc, i) => ({
    text: doc,
    score: results.distances[0][i],
    metadata: results.metadatas[0][i],
  }));
}

async function deleteFromChroma(documentId) {
  const collection = await getChromaCollection();
  await collection.delete({ where: { documentId } });
}

// ─── Pinecone adapter ────────────────────────────────────────────────────────

async function getPineconeIndex() {
  const { Pinecone } = require("@pinecone-database/pinecone");
  const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
  return pc.index(process.env.PINECONE_INDEX || "pdf-chat-index");
}

async function upsertToPinecone(chunks) {
  const index = await getPineconeIndex();
  const vectors = chunks.map((c) => ({
    id: c.id,
    values: c.embedding,
    metadata: { ...c.metadata, text: c.text },
  }));
  // Pinecone recommends batches of 100
  for (let i = 0; i < vectors.length; i += 100) {
    await index.upsert(vectors.slice(i, i + 100));
  }
}

async function queryPinecone(embedding, documentId, topK = 5) {
  const index = await getPineconeIndex();
  const filter = documentId ? { documentId: { $eq: documentId } } : undefined;
  const results = await index.query({
    vector: embedding,
    topK,
    filter,
    includeMetadata: true,
  });

  return results.matches.map((m) => ({
    text: m.metadata.text,
    score: m.score,
    metadata: m.metadata,
  }));
}

async function deleteFromPinecone(documentId) {
  const index = await getPineconeIndex();
  await index.deleteMany({ documentId: { $eq: documentId } });
}

// ─── Public API ──────────────────────────────────────────────────────────────

function isChroma() {
  return (process.env.VECTOR_DB || "chroma").toLowerCase() === "chroma";
}

async function upsertVectors(chunks) {
  if (isChroma()) return upsertToChroma(chunks);
  return upsertToPinecone(chunks);
}

async function queryVectors(embedding, documentId = null, topK = 5) {
  if (isChroma()) return queryChroma(embedding, documentId, topK);
  return queryPinecone(embedding, documentId, topK);
}

async function deleteVectors(documentId) {
  if (isChroma()) return deleteFromChroma(documentId);
  return deleteFromPinecone(documentId);
}

module.exports = { upsertVectors, queryVectors, deleteVectors };
