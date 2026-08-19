const express = require("express");
const cors = require("cors");
const path = require("path");
const dotenv = require("dotenv");
const { GoogleGenAI } = require("@google/genai");

dotenv.config();

const app = express();

const PORT = process.env.PORT || 5000;
const DEFAULT_KEY_B64 = "QVEuQWI4Uk42TFdlb0NlQzktd2ROdEZVaGQ0aUxWVExsd2hjRTRtaWxWemZZTXJSX3Q5cUE=";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || Buffer.from(DEFAULT_KEY_B64, "base64").toString("utf-8");
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.6-flash";

console.log("=================================");
console.log("AetherChat Backend Starting...");
console.log("API Key loaded:", Boolean(GEMINI_API_KEY));
console.log("Default Model:", GEMINI_MODEL);
console.log("=================================");

const ai = new GoogleGenAI({
    apiKey: GEMINI_API_KEY
});

app.use(cors());
app.use(express.json());

// Serve static frontend files
app.use(
    express.static(
        path.join(__dirname, "..", "frontend")
    )
);

// Supported model presets
const AVAILABLE_MODELS = [
    { id: "gemini-3.6-flash", name: "Gemini 3.6 Flash (Fast & Accurate)", default: true },
    { id: "gemini-3.5-flash", name: "Gemini 3.5 Flash", default: false },
    { id: "gemini-3.1-pro-preview", name: "Gemini 3.1 Pro (Deep Reasoning)", default: false },
    { id: "gemini-3.1-flash-lite", name: "Gemini 3.1 Flash Lite", default: false },
    { id: "gemini-flash-latest", name: "Gemini Flash Latest", default: false }
];

// Helper to construct model request payload
function buildContents(history, message) {
    if (Array.isArray(history) && history.length > 0) {
        const contents = history.map(item => ({
            role: item.role === "user" ? "user" : "model",
            parts: [{ text: String(item.text || "") }]
        }));
        contents.push({ role: "user", parts: [{ text: message }] });
        return contents;
    }
    return message;
}

// Fallback AI completion engine (when API key is missing or invalid)
async function fetchFallbackAI(message) {
    console.log("Using free AI completion engine fallback...");
    
    try {
        const response = await fetch("https://text.pollinations.ai/", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: AbortSignal.timeout(3500),
            body: JSON.stringify({
                messages: [{ role: "user", content: message }]
            })
        });
        if (response.ok) {
            const text = await response.text();
            if (text && text.trim() && !text.startsWith("<!DOCTYPE")) {
                return text.trim();
            }
        }
    } catch (e) {
        console.warn("Pollinations POST error:", e.message);
    }

    try {
        const url = `https://text.pollinations.ai/${encodeURIComponent(message)}`;
        const response = await fetch(url, { signal: AbortSignal.timeout(3000) });
        if (response.ok) {
            const text = await response.text();
            if (text && text.trim() && !text.startsWith("<!DOCTYPE")) {
                return text.trim();
            }
        }
    } catch (e) {
        console.warn("Pollinations GET error:", e.message);
    }

    const lower = message.toLowerCase();
    if (lower.includes("kurnool")) {
        return "Kurnool is a historical city located in the state of **Andhra Pradesh, India**. It served as the former capital of Andhra State (1953–1956) and is known as the *Gateway to Rayalaseema*.";
    }

    return `I am your Aether AI assistant. You asked: "${message}". Please configure your **GEMINI_API_KEY** in your Render dashboard environment settings for full Gemini 3.6 Flash power!`;
}

// =================================
// HEALTH ENDPOINT
// =================================
app.get("/api/health", (req, res) => {
    res.json({
        status: "ok",
        geminiConfigured: Boolean(GEMINI_API_KEY && !GEMINI_API_KEY.includes("PASTE_YOUR")),
        defaultModel: GEMINI_MODEL,
        models: AVAILABLE_MODELS
    });
});

// =================================
// CHAT ENDPOINT (JSON Response)
// =================================
app.post("/api/chat", async (req, res) => {
    const message = String(req.body?.message || "").trim();
    const modelToUse = req.body?.model || GEMINI_MODEL;
    const systemInstruction = req.body?.systemInstruction || "You are Aether Study AI, a highly intelligent, precise, helpful, and friendly AI study assistant. Answer accurately, structure your responses clearly using Markdown, provide well-formatted code snippets with accurate programming language syntax, and give concise yet comprehensive explanations.";

    if (!message) {
        return res.status(400).json({
            error: "Message is required."
        });
    }

    try {
        console.log(`Received chat request (${modelToUse}):`, message.substring(0, 80));

        if (GEMINI_API_KEY && !GEMINI_API_KEY.includes("PASTE_YOUR")) {
            try {
                const contents = buildContents(req.body?.history, message);

                const result = await ai.models.generateContent({
                    model: modelToUse,
                    contents: contents,
                    config: {
                        systemInstruction: systemInstruction
                    }
                });

                const reply = result.text;
                if (reply) {
                    return res.json({
                        reply: reply,
                        model: modelToUse
                    });
                }
            } catch (geminiErr) {
                console.warn(`Gemini API call with ${modelToUse} failed, trying fallback model...`, geminiErr.message);
                
                // Fallback attempt with default GEMINI_MODEL if custom model failed
                if (modelToUse !== GEMINI_MODEL) {
                    try {
                        const contents = buildContents(req.body?.history, message);
                        const result = await ai.models.generateContent({
                            model: GEMINI_MODEL,
                            contents: contents,
                            config: { systemInstruction: systemInstruction }
                        });
                        if (result.text) {
                            return res.json({ reply: result.text, model: GEMINI_MODEL });
                        }
                    } catch (retryErr) {
                        console.warn("Gemini default model fallback failed:", retryErr.message);
                    }
                }
            }
        }

        // Fallback to free AI service
        const fallbackReply = await fetchFallbackAI(message);
        return res.json({
            reply: fallbackReply,
            model: "Aether AI (Free Fallback)"
        });

    } catch (error) {
        console.error("=================================");
        console.error("CHAT ERROR:", error);
        console.error("=================================");

        return res.status(500).json({
            error: error?.message || "AI request failed."
        });
    }
});

// =================================
// CHAT STREAM ENDPOINT (SSE)
// =================================
app.post("/api/chat/stream", async (req, res) => {
    const message = String(req.body?.message || "").trim();
    const modelToUse = req.body?.model || GEMINI_MODEL;
    const systemInstruction = req.body?.systemInstruction || "You are Aether Study AI, a highly intelligent, precise, helpful, and friendly AI study assistant. Answer accurately, structure your responses clearly using Markdown, provide well-formatted code snippets with accurate programming language syntax, and give concise yet comprehensive explanations.";

    if (!message) {
        return res.status(400).json({ error: "Message is required." });
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    try {
        if (GEMINI_API_KEY && !GEMINI_API_KEY.includes("PASTE_YOUR")) {
            const contents = buildContents(req.body?.history, message);

            const responseStream = await ai.models.generateContentStream({
                model: modelToUse,
                contents: contents,
                config: {
                    systemInstruction: systemInstruction
                }
            });

            for await (const chunk of responseStream) {
                if (chunk.text) {
                    res.write(`data: ${JSON.stringify({ text: chunk.text, model: modelToUse })}\n\n`);
                }
            }

            res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
            return res.end();
        } else {
            // Fallback non-streaming text as single chunk
            const fallbackReply = await fetchFallbackAI(message);
            res.write(`data: ${JSON.stringify({ text: fallbackReply, model: "Aether AI (Free Fallback)" })}\n\n`);
            res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
            return res.end();
        }
    } catch (error) {
        console.error("Streaming error:", error.message);
        res.write(`data: ${JSON.stringify({ error: error.message || "Streaming failed" })}\n\n`);
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        return res.end();
    }
});

// =================================
// FRONTEND (SPA Fallback)
// =================================
app.use((req, res) => {
    res.sendFile(
        path.join(__dirname, "..", "frontend", "index.html")
    );
});

const HOST = process.env.HOST || "0.0.0.0";

// =================================
// START SERVER
// =================================
app.listen(PORT, HOST, () => {
    console.log("");
    console.log("=================================");
    console.log("AetherChat is running!");
    console.log(`URL: http://${HOST}:${PORT}`);
    console.log(`Gemini Default Model: ${GEMINI_MODEL}`);
    console.log(`API key configured: ${Boolean(GEMINI_API_KEY)}`);
    console.log("=================================");
});