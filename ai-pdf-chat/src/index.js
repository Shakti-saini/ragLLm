require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

const pdfRoutes = require("./routes/pdf.routes");
const chatRoutes = require("./routes/chat.routes");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend
app.use(express.static(path.join(__dirname, "../public")));

// Routes
app.use("/api/pdf", pdfRoutes);
app.use("/api/chat", chatRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    llm: process.env.LLM_PROVIDER || "openai",
    vectorDb: process.env.VECTOR_DB || "chroma",
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message || "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`\n🚀 AI PDF Chat Assistant running on http://localhost:${PORT}`);
  console.log(`   LLM Provider : ${process.env.LLM_PROVIDER || "openai"}`);
  console.log(`   Vector DB    : ${process.env.VECTOR_DB || "chroma"}\n`);
});

module.exports = app;
