const { v4: uuidv4 } = require("uuid");
const fs = require("fs");
const { processPDF } = require("../services/pdf.service");
const { generateEmbeddings } = require("../services/embedding.service");
const { upsertVectors, deleteVectors } = require("../services/vectordb.service");

// In-memory document registry (replace with DB in production)
const documentRegistry = new Map();

/**
 * POST /api/pdf/upload
 * Upload a PDF, extract text, chunk it, embed it, store in vector DB
 */
async function uploadPDF(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No PDF file provided" });
    }

    const documentId = uuidv4();
    const { path: filePath, originalname, size } = req.file;

    console.log(`\n📄 Processing PDF: ${originalname}`);

    // Step 1: Extract text + chunk
    console.log("  [1/3] Reading PDF and chunking text...");
    const { chunks, numPages, totalChunks } = await processPDF(filePath, documentId);

    // Step 2: Generate embeddings
    console.log("  [2/3] Generating embeddings...");
    const embeddedChunks = await generateEmbeddings(chunks);

    // Step 3: Store in vector DB
    console.log("  [3/3] Storing vectors...");
    await upsertVectors(embeddedChunks);

    // Register document
    documentRegistry.set(documentId, {
      documentId,
      filename: originalname,
      filePath,
      numPages,
      totalChunks,
      uploadedAt: new Date().toISOString(),
      sizeBytes: size,
    });

    console.log(` ✅ Done! ${totalChunks} chunks stored.\n`);

    return res.status(201).json({
      documentId,
      filename: originalname,
      numPages,
      totalChunks,
      message: "PDF processed and indexed successfully",
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/pdf/documents
 * List all uploaded documents
 */
function listDocuments(req, res) {
  const docs = Array.from(documentRegistry.values()).map((d) => ({
    documentId: d.documentId,
    filename: d.filename,
    numPages: d.numPages,
    totalChunks: d.totalChunks,
    uploadedAt: d.uploadedAt,
    sizeBytes: d.sizeBytes,
  }));
  res.json({ documents: docs, total: docs.length });
}

/**
 * DELETE /api/pdf/:documentId
 * Remove a document from the vector DB
 */
async function deleteDocument(req, res, next) {
  try {
    const { documentId } = req.params;

    if (!documentRegistry.has(documentId)) {
      return res.status(404).json({ error: "Document not found" });
    }

    const doc = documentRegistry.get(documentId);

    // Remove vectors
    await deleteVectors(documentId);

    // Remove uploaded file
    if (fs.existsSync(doc.filePath)) {
      fs.unlinkSync(doc.filePath);
    }

    documentRegistry.delete(documentId);

    res.json({ message: "Document deleted successfully", documentId });
  } catch (err) {
    next(err);
  }
}

module.exports = { uploadPDF, listDocuments, deleteDocument, documentRegistry };
