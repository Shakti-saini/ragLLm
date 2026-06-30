const express = require("express");
const router = express.Router();
const upload = require("../middleware/upload.middleware");
const { uploadPDF, listDocuments, deleteDocument } = require("../controllers/pdf.controller");

// POST   /api/pdf/upload       — upload & index a PDF
router.post("/upload", upload.single("pdf"), uploadPDF);

// GET    /api/pdf/documents    — list indexed documents
router.get("/documents", listDocuments);

// DELETE /api/pdf/:documentId  — remove a document
router.delete("/:documentId", deleteDocument);

module.exports = router;
