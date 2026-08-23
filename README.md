# 📚 AetherChat — AI Study Assistant

<p align="center">
  <b>Learn. Ask. Understand. Improve.</b>
</p>

<p align="center">
  An AI-powered study assistant designed to help students learn, understand concepts, and solve study-related doubts through interactive conversations.
</p>

<p align="center">
  🌐 <a href="https://aetherchat-ykt0.onrender.com/">🚀 Live Demo</a>
</p>

---

## 🎓 About AetherChat

**AetherChat** is an AI-powered chatbot built specifically for **study and educational purposes**.

It uses the **Google Gemini API** to provide interactive and conversational assistance for students.

Instead of simply searching for an answer, students can have a conversation with AetherChat, ask follow-up questions, request examples, and ask the AI to explain difficult concepts in simpler language.

### 💡 Example Learning Flow

```text
Student:
What is inheritance in Java?

        ↓

AetherChat:
Explains inheritance in simple language.

        ↓

Student:
Give me an example.

        ↓

AetherChat:
Provides a Java example.

        ↓

Student:
Explain the code line by line.

        ↓

AetherChat:
Breaks down the code step by step.
```

---

## 🌐 Live Demo

### 🚀 Try AetherChat

👉 **https://aetherchat-ykt0.onrender.com/**

AetherChat is deployed on **Render** and can be accessed directly from a web browser.

---

# ✨ Features

## 🎓 Study-Focused AI

AetherChat is designed primarily for **learning and educational use**.

It can help students understand concepts, revise topics, ask questions, and explore subjects interactively.

---

## 💬 Interactive Conversations

Students can ask questions naturally and continue the conversation with follow-up questions.

### Example

```text
What is polymorphism?
        ↓
Give me an example.
        ↓
Explain the example.
        ↓
What is the difference between
compile-time and runtime polymorphism?
```

---

## 🧠 Simple Concept Explanations

Difficult topics can be explained in a simpler and more understandable way.

Students can ask:

```text
Explain this like a beginner.
```

or:

```text
Explain this with a real-world example.
```

---

## 💻 Programming Assistance

AetherChat can help students understand programming and computer science concepts such as:

- Java
- Python
- Object-Oriented Programming
- Data Structures
- Algorithms
- Programming Fundamentals
- Computer Science concepts

---

## 📚 Study Assistance

AetherChat can be used for:

- Concept explanations
- Quick revision
- Technical doubts
- Programming questions
- Examples
- Step-by-step explanations
- Follow-up questions
- Learning discussions

---

## 🔄 Conversation Context

AetherChat can use conversation history to keep follow-up questions connected to the previous discussion.

```text
Question
   ↓
AI Response
   ↓
Follow-up Question
   ↓
Conversation Context
   ↓
More Relevant Response
```

This makes the interaction more natural and useful for learning.

---

## 📱 Responsive Interface

The application is designed to provide a convenient experience across different devices.

- 💻 Desktop
- 💻 Laptop
- 📱 Mobile

---

## 🔐 Secure API Architecture

The Gemini API key is kept on the backend and is not directly exposed to the browser.

```text
❌ Browser → Gemini API

✅ Browser → Express Backend → Gemini API
```

The backend securely communicates with Google Gemini while the frontend only communicates with the application backend.

---

# 🔄 Project Flow

The complete AetherChat flow works like this:

```text
                  👨‍🎓 Student
                      │
                      ▼
              🌐 AetherChat UI
                      │
                      │ Study Question
                      ▼
             ⚙️ Express Backend
                      │
                      │ API Request
                      ▼
               🤖 Google Gemini
                      │
                      │ AI Response
                      ▼
             ⚙️ Express Backend
                      │
                      ▼
              🌐 AetherChat UI
                      │
                      ▼
                  👨‍🎓 Student
```

## How It Works

### 1. Ask

The student enters a study-related question.

### 2. Send

The frontend sends the question and conversation history to the backend.

### 3. Process

The Express backend receives and processes the request.

### 4. Generate

The backend communicates with the Google Gemini API.

### 5. Respond

Gemini generates an AI response.

### 6. Learn

The response is displayed in the chat interface, allowing the student to continue learning through follow-up questions.

---

# 🏗️ Architecture

```text
┌─────────────────────────┐
│        Student          │
└────────────┬────────────┘
             │
             ▼
┌─────────────────────────┐
│    AetherChat Frontend  │
│      HTML / CSS / JS    │
└────────────┬────────────┘
             │
             ▼
┌─────────────────────────┐
│     Express Backend     │
│        Node.js          │
└────────────┬────────────┘
             │
             ▼
┌─────────────────────────┐
│     Google Gemini API   │
│        AI Engine        │
└─────────────────────────┘
```

---

# 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| 🟨 JavaScript | Frontend and application logic |
| 🟩 Node.js | Backend runtime |
| ⚡ Express.js | Backend server and API |
| 🤖 Google Gemini API | AI response generation |
| 🌐 HTML | Web structure |
| 🎨 CSS | User interface |
| 🚀 Render | Cloud deployment |

---

# 📦 Portable & Easy to Deploy

AetherChat is designed to be **portable and easy to deploy**.

The application follows a simple frontend-backend architecture and uses environment variables for configuration.

```text
AetherChat
│
├── backend/
│
├── frontend/
│
├── package.json
│
├── .gitignore
│
└── README.md
```

The project can be moved between development and deployment environments without changing the core application architecture.

This makes it suitable for:

- 💻 Development
- 🧪 Testing
- 🎓 Educational projects
- 🚀 Cloud deployment
- 🔧 Future development

---

# 🔌 API Endpoints

## Health Check

```http
GET /api/health
```

Used to check the status of the backend service.

---

## Chat

```http
POST /api/chat
```

### Example Request

```json
{
  "message": "Explain Java arrays",
  "history": []
}
```

### Request Fields

| Field | Description |
|---|---|
| `message` | Current user question |
| `history` | Previous conversation messages |

---

# 🔐 Security

AetherChat follows a backend-based API architecture.

### API Key Protection

The Gemini API key is stored using environment variables and is not exposed to the frontend.

```text
Frontend
   │
   │ No API Key
   ▼
Backend
   │
   │ Secure API Key
   ▼
Gemini API
```

The `.env` file should never be committed to the repository.

---

# 🚀 Deployment

AetherChat is deployed using **Render**.

### 🌐 Live Application

👉 **https://aetherchat-ykt0.onrender.com/**

The application can be accessed directly from a web browser without requiring users to install or configure the project.

---

# 🎯 Designed For

AetherChat is especially useful for students who want to:

- 📖 Learn technical concepts
- 💡 Understand difficult topics
- 💻 Practice programming
- 🧠 Revise before exams
- ❓ Clear study-related doubts
- 🔎 Explore concepts through questions
- 📝 Learn through interactive conversations

---

# 🌱 Future Improvements

AetherChat can be extended into a more complete AI-powered learning platform.

Planned improvements include:
- 🔐 User authentication and accounts
- 📚 Subject-specific study modes
- 🧠 AI-generated quizzes
- 📝 Automatic study notes
- 📄 Document-based learning
- 🔖 Saved study sessions
- 📊 Learning progress tracking
- 🎯 Personalized learning
- 🎤 Voice-based interaction
- 🌍 Multi-language support
- 📱 Progressive Web App support
- 🔍 Improved knowledge retrieval
- ⚡ Streaming AI responses

---

# 📌 Project Highlights

```text
🎓 Study-focused AI assistant
🤖 Powered by Google Gemini
💬 Conversational learning
🔄 Context-aware conversations
🔐 Backend-protected API key
📱 Responsive interface
📦 Portable architecture
🚀 Deployed on Render
```

---

# ⭐ AetherChat

<p align="center">
  <b>📚 Learn with curiosity. Ask with confidence. Understand with AetherChat. 🤖</b>
</p>

<p align="center">
  🌐 <a href="https://aetherchat-ykt0.onrender.com/">Open AetherChat</a>
</p>
