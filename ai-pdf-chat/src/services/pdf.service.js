const pdfParse = require("pdf-parse");
const fs = require("fs");

const CHUNK_SIZE = parseInt(process.env.CHUNK_SIZE || "1000");
const CHUNK_OVERLAP = parseInt(process.env.CHUNK_OVERLAP || "200");

/**
 * Extract raw text from a PDF file path
 */
async function extractTextFromPDF(filePath) {
  const dataBuffer = fs.readFileSync(filePath);
  const data = await pdfParse(dataBuffer);
  return {
    text: data.text,
    numPages: data.numpages,
    info: data.info,
  };
}

/**
 * Split text into overlapping chunks for better RAG retrieval
 */
function chunkText(text, chunkSize = CHUNK_SIZE, overlap = CHUNK_OVERLAP) {
  const chunks = [];
  let start = 0;

  // Normalise whitespace
  const cleaned = text.replace(/\s+/g, " ").trim();

  while (start < cleaned.length) {
    const end = Math.min(start + chunkSize, cleaned.length);
    chunks.push({
      text: cleaned.slice(start, end),
      startChar: start,
      endChar: end,
    });
    if (end === cleaned.length) break;
    start += chunkSize - overlap;
  }

  return chunks;
}

/**
 * Full pipeline: file → text → chunks
 */
async function processPDF(filePath, documentId) {
  const { text, numPages, info } = await extractTextFromPDF(filePath);

  const rawChunks = chunkText(text);

  const chunks = rawChunks.map((chunk, idx) => ({
    id: `${documentId}_chunk_${idx}`,
    text: chunk.text,
    metadata: {
      documentId,
      chunkIndex: idx,
      totalChunks: rawChunks.length,
      startChar: chunk.startChar,
      endChar: chunk.endChar,
      numPages,
      title: info?.Title || "Unknown",
      author: info?.Author || "Unknown",
    },
  }));

  return { chunks, numPages, totalChunks: chunks.length };
}

module.exports = { extractTextFromPDF, chunkText, processPDF };
