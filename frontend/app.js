// ============================================
// AetherChat - Frontend Application
// Powered by Gemini 3.6 Flash & SSE Streaming
// ============================================

const state = {
    theme: localStorage.getItem("aether-theme") || "dark",
    chatMode: localStorage.getItem("aether-mode") || "gemini",
    selectedModel: localStorage.getItem("aether-model") || "gemini-3.6-flash",
    selectedPersona: localStorage.getItem("aether-persona") || "default",
    sessions: JSON.parse(localStorage.getItem("aether-study-sessions") || "[]"),
    activeSessionId: localStorage.getItem("aether-active-session") || null,
    history: [],
    autoSpeak: localStorage.getItem("aether-autospeak") === "true",
    isRecording: false,
    backendOnline: false,
    isGenerating: false
};

const PERSONA_INSTRUCTIONS = {
    default: "You are Aether Study AI, a highly intelligent, precise, helpful, and friendly AI study assistant. Answer accurately, structure your responses clearly using Markdown, provide well-formatted code snippets with accurate programming language syntax, and give concise yet comprehensive explanations.",
    developer: "You are Aether Study AI acting as an expert Senior Software Engineer and Architect. Provide production-ready, clean, well-commented code, explain key implementation details, performance optimization choices, edge cases, and modern software design patterns.",
    math: "You are Aether Study AI acting as a Math, Science, and Logic Tutor. Show clear step-by-step mathematical reasoning, break down complex concepts, and ensure absolute logical precision.",
    concise: "You are Aether Study AI. Provide direct, highly concise, bulleted responses without fluff, preamble, or filler.",
    creative: "You are Aether Study AI, a creative and expressive writer. Provide imaginative, engaging, and rich narrative responses."
};

const dom = {
    sidebar: document.getElementById("sidebar"),
    sidebarToggle: document.getElementById("sidebar-toggle"),
    mobileCloseSidebar: document.getElementById("mobile-close-sidebar"),

    modeGemini: document.getElementById("btn-mode-gemini"),
    modeLocal: document.getElementById("btn-mode-local"),
    geminiConfigGroup: document.getElementById("gemini-config-group"),

    modelSelect: document.getElementById("model-select"),
    personaSelect: document.getElementById("persona-select"),

    activeBotTitle: document.getElementById("active-bot-title"),
    activeBotStatus: document.getElementById("active-bot-status"),

    messagesContainer: document.getElementById("chat-messages-container"),
    welcomeBox: document.getElementById("welcome-message-box"),

    chatForm: document.getElementById("chat-input-form"),
    chatInput: document.getElementById("chat-input"),
    sendBtn: document.getElementById("send-message-btn"),
    stopBtn: document.getElementById("stop-generating-btn"),

    voiceInputBtn: document.getElementById("voice-input-btn"),
    micIcon: document.getElementById("mic-icon"),

    apiKeyWarning: document.getElementById("api-key-warning"),

    autoSpeakToggle: document.getElementById("auto-speak-toggle"),
    voiceSelect: document.getElementById("tts-voice-select"),

    themeBtn: document.getElementById("toggle-theme-btn"),
    newChatBtn: document.getElementById("new-chat-btn"),
    clearChatBtn: document.getElementById("clear-chat-btn"),
    exportNotesBtn: document.getElementById("export-notes-btn"),
    exportHeaderBtn: document.getElementById("export-header-btn"),
    historyList: document.getElementById("history-list"),
    sessionBadge: document.getElementById("session-count-badge")
};

let activeController = null;

// Configure Marked Markdown parser options if available
if (typeof marked !== "undefined") {
    marked.setOptions({
        gfm: true,
        breaks: true,
        headerIds: false,
        mangle: false
    });
}

// ============================================
// INITIALIZATION
// ============================================
document.addEventListener("DOMContentLoaded", () => {
    initializeTheme();
    initializeAudio();
    initializeEventListeners();

    updateConfigUI();
    initSessions();

    if (typeof lucide !== "undefined") {
        lucide.createIcons();
    }
});

// ============================================
// EVENT LISTENERS
// ============================================
function initializeEventListeners() {
    // Send message form submit
    if (dom.chatForm) {
        dom.chatForm.addEventListener("submit", (event) => {
            event.preventDefault();
            handleSendMessage();
        });
    }

    // Keydown handling in textarea (Enter to send, Shift+Enter for newline)
    if (dom.chatInput) {
        dom.chatInput.addEventListener("keydown", (event) => {
            if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                handleSendMessage();
            }
        });

        // Dynamic auto-grow textarea height
        dom.chatInput.addEventListener("input", () => {
            dom.chatInput.style.height = "auto";
            dom.chatInput.style.height = Math.min(dom.chatInput.scrollHeight, 180) + "px";
        });
    }

    // Stop generating button
    if (dom.stopBtn) {
        dom.stopBtn.addEventListener("click", () => {
            if (activeController) {
                activeController.abort();
                activeController = null;
                setGeneratingState(false);
            }
        });
    }

    // Model selection dropdown
    if (dom.modelSelect) {
        dom.modelSelect.value = state.selectedModel;
        dom.modelSelect.addEventListener("change", () => {
            state.selectedModel = dom.modelSelect.value;
            localStorage.setItem("aether-model", state.selectedModel);
            if (dom.activeBotTitle && state.chatMode === "gemini") {
                const selectedText = dom.modelSelect.options[dom.modelSelect.selectedIndex]?.text || state.selectedModel;
                dom.activeBotTitle.textContent = selectedText.split(" ")[0] + " " + (selectedText.split(" ")[1] || "");
            }
        });
    }

    // Persona selection dropdown
    if (dom.personaSelect) {
        dom.personaSelect.value = state.selectedPersona;
        dom.personaSelect.addEventListener("change", () => {
            state.selectedPersona = dom.personaSelect.value;
            localStorage.setItem("aether-persona", state.selectedPersona);
        });
    }

    // Mode toggles
    if (dom.modeGemini) {
        dom.modeGemini.addEventListener("click", () => {
            state.chatMode = "gemini";
            localStorage.setItem("aether-mode", "gemini");
            updateConfigUI();
        });
    }

    if (dom.modeLocal) {
        dom.modeLocal.addEventListener("click", () => {
            state.chatMode = "local";
            localStorage.setItem("aether-mode", "local");
            updateConfigUI();
        });
    }

    // Sidebar & Mobile toggles
    if (dom.sidebarToggle) {
        dom.sidebarToggle.addEventListener("click", () => {
            dom.sidebar?.classList.toggle("open");
        });
    }

    if (dom.mobileCloseSidebar) {
        dom.mobileCloseSidebar.addEventListener("click", () => {
            dom.sidebar?.classList.remove("open");
        });
    }

    // Theme toggle
    if (dom.themeBtn) {
        dom.themeBtn.addEventListener("click", toggleTheme);
    }

    // New Chat & Clear Chat
    if (dom.newChatBtn) {
        dom.newChatBtn.addEventListener("click", createNewSession);
    }

    if (dom.clearChatBtn) {
        dom.clearChatBtn.addEventListener("click", clearAllSessions);
    }

    // Export Notes Buttons
    if (dom.exportNotesBtn) {
        dom.exportNotesBtn.addEventListener("click", exportActiveSessionNotes);
    }

    if (dom.exportHeaderBtn) {
        dom.exportHeaderBtn.addEventListener("click", exportActiveSessionNotes);
    }

    // TTS Auto speak toggle
    if (dom.autoSpeakToggle) {
        dom.autoSpeakToggle.checked = state.autoSpeak;
        dom.autoSpeakToggle.addEventListener("change", () => {
            state.autoSpeak = dom.autoSpeakToggle.checked;
            localStorage.setItem("aether-autospeak", state.autoSpeak);
        });
    }

    // Voice input mic button
    if (dom.voiceInputBtn) {
        dom.voiceInputBtn.addEventListener("click", startVoiceInput);
    }

    // Quick-start cards click handler
    initializeQuickCards();
}

// ============================================
// BACKEND HEALTH CHECK
// ============================================
async function checkBackendHealth() {
    try {
        const response = await fetch("/api/health", { cache: "no-store" });
        const data = await response.json();

        if (!response.ok || data.status !== "ok") {
            throw new Error("Backend unavailable");
        }

        state.backendOnline = true;

        if (state.chatMode === "gemini") {
            if (data.geminiConfigured) {
                dom.activeBotStatus.textContent = `Backend Connected (${data.defaultModel})`;
                if (dom.apiKeyWarning) dom.apiKeyWarning.classList.add("hidden");
            } else {
                dom.activeBotStatus.textContent = "Free AI Engine (API key optional)";
                if (dom.apiKeyWarning) dom.apiKeyWarning.classList.add("hidden");
            }
        }

        document.querySelector(".status-dot")?.classList.remove("offline");
        return true;

    } catch (error) {
        console.warn("Backend health check error:", error.message);
        state.backendOnline = false;

        if (state.chatMode === "gemini") {
            dom.activeBotStatus.textContent = "Backend Offline";
            if (dom.apiKeyWarning) dom.apiKeyWarning.classList.remove("hidden");
        }

        document.querySelector(".status-dot")?.classList.add("offline");
        return false;
    }
}

// ============================================
// SSE STREAMING GEMINI REQUEST
// ============================================
async function fetchGeminiStreamResponse(message, onChunk) {
    activeController = new AbortController();

    const history = state.history.slice(-16).map(item => ({
        role: item.sender === "user" ? "user" : "model",
        text: item.text
    }));

    const systemInstruction = PERSONA_INSTRUCTIONS[state.selectedPersona] || PERSONA_INSTRUCTIONS.default;

    const response = await fetch("/api/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: activeController.signal,
        body: JSON.stringify({
            message: message,
            model: state.selectedModel,
            systemInstruction: systemInstruction,
            history: history
        })
    });

    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Server returned ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let fullText = "";

    while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith("data: ")) {
                try {
                    const json = JSON.parse(trimmed.replace(/^data:\s*/, ""));
                    if (json.error) {
                        throw new Error(json.error);
                    }
                    if (json.text) {
                        fullText += json.text;
                        onChunk(fullText);
                    }
                } catch (e) {
                    if (e.message !== "Unexpected end of JSON input") {
                        console.warn("Parse line error:", e.message);
                    }
                }
            }
        }
    }

    return fullText;
}

// Fallback non-streaming POST call
async function fetchGeminiStandardResponse(message) {
    activeController = new AbortController();

    const history = state.history.slice(-16).map(item => ({
        role: item.sender === "user" ? "user" : "model",
        text: item.text
    }));

    const systemInstruction = PERSONA_INSTRUCTIONS[state.selectedPersona] || PERSONA_INSTRUCTIONS.default;

    const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: activeController.signal,
        body: JSON.stringify({
            message: message,
            model: state.selectedModel,
            systemInstruction: systemInstruction,
            history: history
        })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.error || `Backend Error: ${response.status}`);
    }

    return data.reply;
}

// Set generating UI state
function setGeneratingState(isGenerating) {
    state.isGenerating = isGenerating;
    if (dom.stopBtn) {
        dom.stopBtn.style.display = isGenerating ? "flex" : "none";
    }
    if (dom.sendBtn) {
        dom.sendBtn.disabled = isGenerating;
    }
}

// ============================================
// SEND MESSAGE HANDLER
// ============================================
async function handleSendMessage(overrideMessage = null) {
    if (state.isGenerating) return;

    const text = overrideMessage || dom.chatInput?.value.trim();
    if (!text) return;

    if (state.chatMode === "gemini" && !state.backendOnline) {
        const online = await checkBackendHealth();
        if (!online) {
            addMessage("bot", "⚠️ Backend server is offline. Please run `npm start` inside the `backend` directory.");
            return;
        }
    }

    // Remove welcome box
    if (dom.welcomeBox) {
        dom.welcomeBox.remove();
        dom.welcomeBox = null;
    }

    if (!overrideMessage && dom.chatInput) {
        dom.chatInput.value = "";
        dom.chatInput.style.height = "auto";
    }

    // Append User Message
    addMessage("user", text);
    state.history.push({ sender: "user", text: text, timestamp: Date.now() });
    saveHistory();

    setGeneratingState(true);

    if (state.chatMode === "gemini") {
        // Create bot message container for streaming
        const botMsgContainer = createMessageElement("bot", "");
        dom.messagesContainer.appendChild(botMsgContainer);
        scrollToBottom();

        const messageTextEl = botMsgContainer.querySelector(".message-text");
        showTypingIndicatorInside(messageTextEl);

        let finalReply = "";

        try {
            finalReply = await fetchGeminiStreamResponse(text, (chunkText) => {
                messageTextEl.innerHTML = formatMessage(chunkText);
                postProcessCodeBlocks(messageTextEl);
                scrollToBottom();
            });

            if (!finalReply) {
                // Try fallback standard endpoint
                finalReply = await fetchGeminiStandardResponse(text);
                messageTextEl.innerHTML = formatMessage(finalReply);
                postProcessCodeBlocks(messageTextEl);
            }
        } catch (err) {
            if (err.name === "AbortError") {
                finalReply = messageTextEl.textContent.trim() || "[Response stopped]";
            } else {
                console.error("Chat streaming failed, falling back to standard API:", err);
                try {
                    finalReply = await fetchGeminiStandardResponse(text);
                    messageTextEl.innerHTML = formatMessage(finalReply);
                    postProcessCodeBlocks(messageTextEl);
                } catch (standardErr) {
                    finalReply = `⚠️ Error: ${standardErr.message}`;
                    messageTextEl.innerHTML = formatMessage(finalReply);
                }
            }
        }

        setGeneratingState(false);
        activeController = null;

        // Save bot message to state
        state.history.push({ sender: "bot", text: finalReply, timestamp: Date.now() });
        saveHistory();

        if (state.autoSpeak && finalReply && !finalReply.startsWith("⚠️")) {
            speakText(finalReply);
        }

    } else {
        // Local companion response
        showTypingIndicator();
        setTimeout(() => {
            removeTypingIndicator();
            const localReply = generateLocalResponse(text);
            addMessage("bot", localReply);
            state.history.push({ sender: "bot", text: localReply, timestamp: Date.now() });
            saveHistory();
            setGeneratingState(false);

            if (state.autoSpeak) speakText(localReply);
        }, 500);
    }
}

// ============================================
// CREATE MESSAGE DOM ELEMENT
// ============================================
function createMessageElement(sender, text) {
    const row = document.createElement("div");
    row.className = `message-row ${sender}`;

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.innerHTML = sender === "user" ? '<i data-lucide="user"></i>' : '<i data-lucide="sparkles"></i>';

    const bubbleWrapper = document.createElement("div");
    bubbleWrapper.className = "message-bubble-wrapper";

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";

    const textEl = document.createElement("div");
    textEl.className = "message-text";
    if (text) {
        textEl.innerHTML = formatMessage(text);
    }

    bubble.appendChild(textEl);
    bubbleWrapper.appendChild(bubble);

    // Meta Actions for Bot Message
    if (sender === "bot") {
        const meta = document.createElement("div");
        meta.className = "message-meta";

        const actions = document.createElement("div");
        actions.className = "msg-actions";

        // Copy button
        const copyBtn = document.createElement("button");
        copyBtn.className = "action-mini-btn";
        copyBtn.title = "Copy full response";
        copyBtn.innerHTML = '<i data-lucide="copy"></i> Copy';
        copyBtn.addEventListener("click", async () => {
            const rawText = textEl.innerText;
            await navigator.clipboard.writeText(rawText);
            copyBtn.innerHTML = '<i data-lucide="check"></i> Copied!';
            setTimeout(() => { copyBtn.innerHTML = '<i data-lucide="copy"></i> Copy'; if (typeof lucide !== 'undefined') lucide.createIcons(); }, 1800);
        });

        // Regenerate button
        const regenBtn = document.createElement("button");
        regenBtn.className = "action-mini-btn";
        regenBtn.title = "Regenerate response";
        regenBtn.innerHTML = '<i data-lucide="refresh-cw"></i> Retry';
        regenBtn.addEventListener("click", () => {
            const lastUserMsg = state.history.filter(h => h.sender === "user").pop();
            if (lastUserMsg) {
                handleSendMessage(lastUserMsg.text);
            }
        });

        actions.appendChild(copyBtn);
        actions.appendChild(regenBtn);
        meta.appendChild(actions);
        bubbleWrapper.appendChild(meta);
    }

    row.appendChild(avatar);
    row.appendChild(bubbleWrapper);

    if (typeof lucide !== "undefined") {
        lucide.createIcons();
    }

    return row;
}

function addMessage(sender, text) {
    if (!dom.messagesContainer) return;
    const msgEl = createMessageElement(sender, text);
    dom.messagesContainer.appendChild(msgEl);
    postProcessCodeBlocks(msgEl.querySelector(".message-text"));
    scrollToBottom();
}

// ============================================
// FORMAT MESSAGE (Marked.js + Code Highlights)
// ============================================
function formatMessage(text) {
    if (!text) return "";

    if (typeof marked !== "undefined") {
        try {
            return marked.parse(text);
        } catch (e) {
            console.warn("Marked parse error:", e);
        }
    }

    // Fallback format if marked library fails to load
    let html = escapeHtml(text);
    html = html.replace(/```([\s\S]*?)```/g, "<pre><code>$1</code></pre>");
    html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
    html = html.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/\n/g, "<br>");
    return html;
}

// Post process code blocks with Header bar & Copy Code button
function postProcessCodeBlocks(containerEl) {
    if (!containerEl) return;

    containerEl.querySelectorAll("pre code").forEach(codeBlock => {
        if (codeBlock.parentElement.classList.contains("processed")) return;

        const pre = codeBlock.parentElement;
        pre.classList.add("processed");

        // Determine language class
        const langMatch = codeBlock.className.match(/language-(\w+)/);
        const language = langMatch ? langMatch[1] : "code";

        // Syntax Highlighting
        if (typeof hljs !== "undefined") {
            try {
                hljs.highlightElement(codeBlock);
            } catch (e) {
                console.warn("Highlight error:", e);
            }
        }

        // Create wrapper
        const wrapper = document.createElement("div");
        wrapper.className = "code-block-wrapper";

        const header = document.createElement("div");
        header.className = "code-block-header";

        const langBadge = document.createElement("span");
        langBadge.className = "lang-badge";
        langBadge.textContent = language;

        const copyBtn = document.createElement("button");
        copyBtn.className = "copy-code-btn";
        copyBtn.type = "button";
        copyBtn.innerHTML = '<i data-lucide="copy"></i> Copy Code';
        copyBtn.addEventListener("click", async () => {
            await navigator.clipboard.writeText(codeBlock.innerText);
            copyBtn.innerHTML = '<i data-lucide="check"></i> Copied!';
            setTimeout(() => {
                copyBtn.innerHTML = '<i data-lucide="copy"></i> Copy Code';
                if (typeof lucide !== 'undefined') lucide.createIcons();
            }, 1800);
        });

        header.appendChild(langBadge);
        header.appendChild(copyBtn);

        pre.parentNode.insertBefore(wrapper, pre);
        wrapper.appendChild(header);
        wrapper.appendChild(pre);

        if (typeof lucide !== "undefined") {
            lucide.createIcons();
        }
    });
}

function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

// ============================================
// TYPING INDICATORS
// ============================================
function showTypingIndicatorInside(element) {
    element.innerHTML = `
        <div class="typing-indicator">
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
        </div>
    `;
}

function showTypingIndicator() {
    removeTypingIndicator();
    const typing = document.createElement("div");
    typing.id = "typing-indicator";
    typing.className = "message-row bot";
    typing.innerHTML = `
        <div class="message-avatar"><i data-lucide="sparkles"></i></div>
        <div class="message-bubble-wrapper">
            <div class="message-bubble">
                <div class="typing-indicator">
                    <span class="typing-dot"></span>
                    <span class="typing-dot"></span>
                    <span class="typing-dot"></span>
                </div>
            </div>
        </div>
    `;
    dom.messagesContainer.appendChild(typing);
    if (typeof lucide !== "undefined") lucide.createIcons();
    scrollToBottom();
}

function removeTypingIndicator() {
    const typing = document.getElementById("typing-indicator");
    if (typing) typing.remove();
}

// ============================================
// LOCAL COMPANION MODE
// ============================================
function generateLocalResponse(message) {
    const lower = message.toLowerCase();

    if (lower.includes("hello") || lower.includes("hi") || lower.includes("hey")) {
        return "Hello! 👋 I'm your **Local Companion**. How can I help you today?";
    }

    if (lower.includes("javascript")) {
        return "Here is a clean JavaScript example:\n\n```javascript\nfunction greet(name) {\n    return `Hello, ${name}!`;\n}\n\nconsole.log(greet('Akhil'));\n```";
    }

    if (lower.includes("quantum")) {
        return "**Quantum Computing** utilizes principles of quantum mechanics such as **superposition** and **entanglement** to perform complex calculations exponentially faster than classical computers.";
    }

    return `I am currently in **Local Companion Mode**.\n\nYou said: *"${message}"*\n\nFor full AI reasoning capabilities powered by **Gemini 3.6 Flash**, switch to **Gemini AI** mode in the sidebar!`;
}

// ============================================
// MULTI-SESSION STUDY CHAT HISTORY & EXPORT
// ============================================
function initSessions() {
    // Migration from single legacy history
    const legacyHistory = JSON.parse(localStorage.getItem("aether-history") || "[]");
    if ((!state.sessions || state.sessions.length === 0) && legacyHistory.length > 0) {
        const firstUserMsg = legacyHistory.find(m => m.sender === "user");
        const title = firstUserMsg ? firstUserMsg.text.slice(0, 30) + "..." : "Saved Study Chat";
        const session = {
            id: "session_" + Date.now(),
            title: title,
            timestamp: Date.now(),
            messages: legacyHistory
        };
        state.sessions = [session];
        state.activeSessionId = session.id;
        saveSessions();
    }

    if (state.sessions && state.sessions.length > 0) {
        if (!state.activeSessionId || !state.sessions.some(s => s.id === state.activeSessionId)) {
            state.activeSessionId = state.sessions[0].id;
        }
        loadActiveSession();
    } else {
        createNewSession();
    }
}

function createNewSession() {
    const newSession = {
        id: "session_" + Date.now() + "_" + Math.random().toString(36).substr(2, 4),
        title: "New Study Session",
        timestamp: Date.now(),
        messages: []
    };
    if (!state.sessions) state.sessions = [];
    state.sessions.unshift(newSession);
    state.activeSessionId = newSession.id;
    state.history = newSession.messages;
    saveSessions();
    renderSessionList();
    renderActiveSessionMessages();
    if (dom.chatInput) dom.chatInput.focus();
    return newSession;
}

function loadActiveSession() {
    const current = state.sessions.find(s => s.id === state.activeSessionId);
    if (current) {
        state.history = current.messages;
    } else {
        createNewSession();
        return;
    }
    renderActiveSessionMessages();
    renderSessionList();
}

function saveSessions() {
    localStorage.setItem("aether-study-sessions", JSON.stringify(state.sessions));
    localStorage.setItem("aether-active-session", state.activeSessionId || "");
}

function saveHistory() {
    let current = state.sessions.find(s => s.id === state.activeSessionId);
    if (!current) {
        current = createNewSession();
    }
    current.messages = state.history;
    
    // Auto update title based on first user message
    if (current.title === "New Study Session" || current.title.startsWith("New Session")) {
        const firstUserMsg = state.history.find(m => m.sender === "user");
        if (firstUserMsg) {
            current.title = firstUserMsg.text.slice(0, 30) + (firstUserMsg.text.length > 30 ? "..." : "");
        }
    }
    saveSessions();
    renderSessionList();
}

function renderSessionList() {
    if (!dom.historyList) return;
    dom.historyList.innerHTML = "";

    if (dom.sessionBadge) {
        dom.sessionBadge.textContent = state.sessions ? state.sessions.length : 0;
    }

    if (!state.sessions || state.sessions.length === 0) {
        dom.historyList.innerHTML = `<div class="empty-history-text">No saved study chats yet</div>`;
        return;
    }

    state.sessions.forEach(sess => {
        const item = document.createElement("div");
        item.className = `history-item ${sess.id === state.activeSessionId ? "active" : ""}`;
        
        const content = document.createElement("div");
        content.className = "history-item-content";
        content.innerHTML = `<i data-lucide="message-square"></i><span class="history-item-title">${escapeHtml(sess.title)}</span>`;
        content.addEventListener("click", () => switchSession(sess.id));

        const deleteBtn = document.createElement("button");
        deleteBtn.className = "history-item-delete";
        deleteBtn.title = "Delete chat session";
        deleteBtn.innerHTML = `<i data-lucide="trash-2"></i>`;
        deleteBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            deleteSession(sess.id);
        });

        item.appendChild(content);
        item.appendChild(deleteBtn);
        dom.historyList.appendChild(item);
    });

    if (typeof lucide !== "undefined") lucide.createIcons();
}

function switchSession(sessionId) {
    if (state.activeSessionId === sessionId) return;
    state.activeSessionId = sessionId;
    saveSessions();
    loadActiveSession();
}

function deleteSession(sessionId) {
    state.sessions = state.sessions.filter(s => s.id !== sessionId);
    if (state.activeSessionId === sessionId) {
        state.activeSessionId = state.sessions.length > 0 ? state.sessions[0].id : null;
        if (state.activeSessionId) {
            loadActiveSession();
        } else {
            createNewSession();
        }
    } else {
        saveSessions();
        renderSessionList();
    }
}

function renderActiveSessionMessages() {
    if (!dom.messagesContainer) return;
    dom.messagesContainer.innerHTML = "";

    if (!state.history || state.history.length === 0) {
        showWelcomeBox();
        return;
    }

    dom.welcomeBox = null;
    state.history.forEach(item => {
        addMessage(item.sender, item.text);
    });
}

function showWelcomeBox() {
    dom.messagesContainer.innerHTML = `
        <div class="welcome-container" id="welcome-message-box">
            <div class="welcome-icon"><i data-lucide="sparkles"></i></div>
            <h2>Welcome to Aether Study Chat</h2>
            <p>An intelligent AI study assistant powered by <strong>Gemini 3.6 Flash</strong> with real-time response streaming.</p>
            <div class="quick-starts">
                <div class="quick-card" data-prompt="Explain quantum computing in simple terms with examples">
                    <span class="card-icon"><i data-lucide="lightbulb"></i></span>
                    <span class="card-text">Explain quantum computing in simple terms</span>
                </div>
                <div class="quick-card" data-prompt="Write a JavaScript function to solve binary search with explanations">
                    <span class="card-icon"><i data-lucide="code"></i></span>
                    <span class="card-text">Write a JavaScript binary search function</span>
                </div>
                <div class="quick-card" data-prompt="Provide top 5 productivity hacks backed by science">
                    <span class="card-icon"><i data-lucide="zap"></i></span>
                    <span class="card-text">Top productivity hacks backed by science</span>
                </div>
            </div>
        </div>
    `;

    dom.welcomeBox = document.getElementById("welcome-message-box");
    if (typeof lucide !== "undefined") lucide.createIcons();
    initializeQuickCards();
}

function clearAllSessions() {
    if (confirm("Are you sure you want to delete all saved study chats?")) {
        state.sessions = [];
        state.activeSessionId = null;
        localStorage.removeItem("aether-study-sessions");
        localStorage.removeItem("aether-active-session");
        localStorage.removeItem("aether-history");
        createNewSession();
    }
}

function exportActiveSessionNotes() {
    const current = state.sessions.find(s => s.id === state.activeSessionId);
    if (!current || !current.messages || current.messages.length === 0) {
        alert("No study messages in the current chat session to export!");
        return;
    }

    let markdown = `# ${current.title}\n\n`;
    markdown += `*Exported from Aether Study Chat on ${new Date().toLocaleString()}*\n\n---\n\n`;

    current.messages.forEach(msg => {
        const sender = msg.sender === "user" ? "👤 User" : "✨ Aether Study AI";
        const dateStr = msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString() : "";
        markdown += `### ${sender} ${dateStr ? `_(${dateStr})_` : ""}\n\n${msg.text}\n\n---\n\n`;
    });

    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safeTitle = current.title.replace(/[^a-zA-Z0-9]/g, "_").slice(0, 30);
    a.href = url;
    a.download = `AetherStudyNotes_${safeTitle}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// Quick start card event binding
function initializeQuickCards() {
    document.querySelectorAll(".quick-card").forEach(card => {
        card.addEventListener("click", () => {
            const prompt = card.dataset.prompt;
            if (prompt) setInputAndFocus(prompt);
        });
    });
}

function setInputAndFocus(text) {
    if (!dom.chatInput) return;
    dom.chatInput.value = text;
    dom.chatInput.focus();
    dom.chatInput.style.height = "auto";
    dom.chatInput.style.height = Math.min(dom.chatInput.scrollHeight, 180) + "px";
}

window.setInputAndFocus = setInputAndFocus;

// ============================================
// UTILITIES
// ============================================
function scrollToBottom() {
    if (!dom.messagesContainer) return;
    dom.messagesContainer.scrollTo({
        top: dom.messagesContainer.scrollHeight,
        behavior: "smooth"
    });
}

function updateConfigUI() {
    localStorage.setItem("aether-mode", state.chatMode);

    if (state.chatMode === "gemini") {
        dom.modeGemini?.classList.add("active");
        dom.modeLocal?.classList.remove("active");

        if (dom.activeBotTitle) {
            const selectedText = dom.modelSelect?.options[dom.modelSelect?.selectedIndex]?.text || "Gemini 3.6 Flash";
            dom.activeBotTitle.textContent = selectedText.split(" ")[0] + " " + (selectedText.split(" ")[1] || "");
        }

        if (dom.geminiConfigGroup) dom.geminiConfigGroup.style.display = "flex";
        checkBackendHealth();
    } else {
        dom.modeLocal?.classList.add("active");
        dom.modeGemini?.classList.remove("active");

        if (dom.activeBotTitle) dom.activeBotTitle.textContent = "Local Companion";
        if (dom.activeBotStatus) dom.activeBotStatus.textContent = "Offline Mode Active";
        if (dom.geminiConfigGroup) dom.geminiConfigGroup.style.display = "none";
        if (dom.apiKeyWarning) dom.apiKeyWarning.classList.add("hidden");

        document.querySelector(".status-dot")?.classList.add("offline");
    }
}

function initializeTheme() {
    document.body.dataset.theme = state.theme;
    updateThemeIcon();
}

function toggleTheme() {
    state.theme = state.theme === "dark" ? "light" : "dark";
    document.body.dataset.theme = state.theme;
    localStorage.setItem("aether-theme", state.theme);
    updateThemeIcon();
}

function updateThemeIcon() {
    if (!dom.themeBtn) return;
    dom.themeBtn.innerHTML = state.theme === "dark" ? '<i data-lucide="sun"></i>' : '<i data-lucide="moon"></i>';
    if (typeof lucide !== "undefined") lucide.createIcons();
}

// Speech & Voice controls
function initializeAudio() {
    if (!dom.voiceSelect || !("speechSynthesis" in window)) return;

    function loadVoices() {
        const voices = speechSynthesis.getVoices();
        dom.voiceSelect.innerHTML = '<option value="default">System Default</option>';
        voices.forEach((voice, index) => {
            const option = document.createElement("option");
            option.value = index;
            option.textContent = `${voice.name} (${voice.lang})`;
            dom.voiceSelect.appendChild(option);
        });
    }

    loadVoices();
    speechSynthesis.onvoiceschanged = loadVoices;
}

function speakText(text) {
    if (!("speechSynthesis" in window)) return;
    speechSynthesis.cancel();

    // Strip markdown formatting for TTS text
    const cleanText = text.replace(/```[\s\S]*?```/g, "Code block omitted.").replace(/[*_#`]/g, "");
    const utterance = new SpeechSynthesisUtterance(cleanText);
    const voices = speechSynthesis.getVoices();

    if (dom.voiceSelect && dom.voiceSelect.value !== "default") {
        const index = Number(dom.voiceSelect.value);
        if (voices[index]) utterance.voice = voices[index];
    }

    speechSynthesis.speak(utterance);
}

function startVoiceInput() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        alert("Voice input is not supported in this browser.");
        return;
    }

    if (state.isRecording) return;

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;

    state.isRecording = true;
    if (dom.micIcon) dom.micIcon.setAttribute("data-lucide", "mic-off");
    dom.voiceInputBtn?.classList.add("recording");

    if (typeof lucide !== "undefined") lucide.createIcons();

    recognition.start();

    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        if (dom.chatInput) {
            dom.chatInput.value = transcript;
            dom.chatInput.focus();
        }
    };

    recognition.onerror = (err) => {
        console.error("Speech recognition error:", err);
    };

    recognition.onend = () => {
        state.isRecording = false;
        if (dom.micIcon) dom.micIcon.setAttribute("data-lucide", "mic");
        dom.voiceInputBtn?.classList.remove("recording");
        if (typeof lucide !== "undefined") lucide.createIcons();
    };
}
