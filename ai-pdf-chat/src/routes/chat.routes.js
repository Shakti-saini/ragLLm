const express = require("express");
const router = express.Router();
const {
  sendMessage,
  getChatHistory,
  clearChatHistory,
  listSessions,
} = require("../controllers/chat.controller");

// POST   /api/chat/message              — send a question, get RAG answer
router.post("/message", sendMessage);

// GET    /api/chat/sessions             — list all active sessions
router.get("/sessions", listSessions);

// GET    /api/chat/history/:sessionId   — get chat history for a session
router.get("/history/:sessionId", getChatHistory);

// DELETE /api/chat/history/:sessionId   — clear chat history
router.delete("/history/:sessionId", clearChatHistory);

module.exports = router;
