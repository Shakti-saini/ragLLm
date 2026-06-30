const { generateQueryEmbedding } = require("../services/embedding.service");
const { queryVectors } = require("../services/vectordb.service");
const { generateAnswer } = require("../services/llm.service");

// In-memory chat sessions: sessionId → [{role, content, timestamp}]
const chatSessions = new Map();

/**
 * POST /api/chat/message
 * Body: { documentId, question, sessionId? }
 */
async function sendMessage(req, res, next) {
  try {
    const { documentId, question, sessionId } = req.body;

    if (!question || question.trim().length === 0) {
      return res.status(400).json({ error: "Question is required" });
    }

    const sid = sessionId || `session_${Date.now()}`;

    // Get or init chat history for this session
    if (!chatSessions.has(sid)) {
      chatSessions.set(sid, []);
    }
    const history = chatSessions.get(sid);

    console.log(`\n💬 [${sid}] Q: ${question}`);

    // Step 1: Embed the user question
    const queryEmbedding = await generateQueryEmbedding(question);

    // Step 2: Retrieve relevant chunks (RAG)
    const relevantChunks = await queryVectors(queryEmbedding, documentId || null, 5);
    console.log(`   Retrieved ${relevantChunks.length} chunks`);

    // Step 3: Generate answer with LLM
    const answer = await generateAnswer(question, relevantChunks, history);

    // Step 4: Save to chat history
    history.push({ role: "user", content: question, timestamp: new Date().toISOString() });
    history.push({ role: "assistant", content: answer, timestamp: new Date().toISOString() });

    console.log(`   ✅ Answer generated\n`);

    res.json({
      sessionId: sid,
      question,
      answer,
      sourcesUsed: relevantChunks.length,
      sources: relevantChunks.map((c) => ({
        chunkIndex: c.metadata?.chunkIndex,
        score: c.score,
        preview: c.text.slice(0, 150) + "...",
      })),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/chat/history/:sessionId
 */
function getChatHistory(req, res) {
  const { sessionId } = req.params;
  const history = chatSessions.get(sessionId) || [];
  res.json({ sessionId, history, messageCount: history.length });
}

/**
 * DELETE /api/chat/history/:sessionId
 */
function clearChatHistory(req, res) {
  const { sessionId } = req.params;
  chatSessions.delete(sessionId);
  res.json({ message: "Chat history cleared", sessionId });
}

/**
 * GET /api/chat/sessions
 */
function listSessions(req, res) {
  const sessions = Array.from(chatSessions.entries()).map(([id, msgs]) => ({
    sessionId: id,
    messageCount: msgs.length,
    lastActivity: msgs.at(-1)?.timestamp || null,
  }));
  res.json({ sessions });
}

module.exports = { sendMessage, getChatHistory, clearChatHistory, listSessions };
