const { OpenAIEmbeddings } = require("@langchain/openai");
const { GoogleGenerativeAIEmbeddings } = require("@langchain/google-genai");

let embeddingsInstance = null;

function getEmbeddings() {
  if (embeddingsInstance) return embeddingsInstance;

  const provider = (process.env.LLM_PROVIDER || "openai").toLowerCase();

  if (provider === "gemini") {
    embeddingsInstance = new GoogleGenerativeAIEmbeddings({
      apiKey: process.env.GEMINI_API_KEY,
      modelName: "embedding-001",
    });
  } else {
    // Default: OpenAI
    embeddingsInstance = new OpenAIEmbeddings({
      openAIApiKey: process.env.OPENAI_API_KEY,
      modelName: "text-embedding-3-small",
    });
  }

  return embeddingsInstance;
}

/**
 * Generate embeddings for an array of text chunks
 * Returns array of { id, text, embedding, metadata }
 */
async function generateEmbeddings(chunks) {
  const embeddings = getEmbeddings();
  const texts = chunks.map((c) => c.text);

  console.log(`  Generating embeddings for ${texts.length} chunks...`);
  const vectors = await embeddings.embedDocuments(texts);

  return chunks.map((chunk, i) => ({
    ...chunk,
    embedding: vectors[i],
  }));
}

/**
 * Generate embedding for a single query string
 */
async function generateQueryEmbedding(query) {
  const embeddings = getEmbeddings();
  return embeddings.embedQuery(query);
}

module.exports = { generateEmbeddings, generateQueryEmbedding };
