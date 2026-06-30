const { ChatOpenAI } = require("@langchain/openai");
const { ChatGoogleGenerativeAI } = require("@langchain/google-genai");
const { HumanMessage, SystemMessage, AIMessage } = require("langchain/schema");

function getLLM() {
  const provider = (process.env.LLM_PROVIDER || "openai").toLowerCase();

  if (provider === "gemini") {
    return new ChatGoogleGenerativeAI({
      apiKey: process.env.GEMINI_API_KEY,
      modelName: "gemini-pro",
      temperature: 0.2,
    });
  }

  return new ChatOpenAI({
    openAIApiKey: process.env.OPENAI_API_KEY,
    modelName: "gpt-4o-mini",
    temperature: 0.2,
  });
}

const SYSTEM_PROMPT = `You are a helpful AI assistant that answers questions strictly based on the provided PDF document context.

Rules:
- Answer only from the given CONTEXT. Do not use prior knowledge.
- If the answer is not found in the context, say: "I couldn't find that information in the uploaded document."
- Be concise and accurate.
- When relevant, mention which part of the document the information comes from.
- Format your response clearly using markdown when helpful.`;

/**
 * Generate an answer using RAG context + chat history
 * @param {string} question - User's current question
 * @param {Array} relevantChunks - Retrieved chunks from vector DB
 * @param {Array} chatHistory - Previous [{role, content}] messages
 */
async function generateAnswer(question, relevantChunks, chatHistory = []) {
  const llm = getLLM();

  const context = relevantChunks
    .map((chunk, i) => `[Chunk ${i + 1}]\n${chunk.text}`)
    .join("\n\n---\n\n");

  const messages = [
    new SystemMessage(SYSTEM_PROMPT),
    // Inject prior chat history
    ...chatHistory.map((msg) =>
      msg.role === "user"
        ? new HumanMessage(msg.content)
        : new AIMessage(msg.content)
    ),
    new HumanMessage(
      `CONTEXT FROM DOCUMENT:\n\n${context}\n\nQUESTION: ${question}`
    ),
  ];

  const response = await llm.invoke(messages);
  return response.content;
}

module.exports = { generateAnswer };
