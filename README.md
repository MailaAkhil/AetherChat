# AetherChat — Full-Stack Gemini Chat

## Requirements
- Node.js 18+
- A Gemini API key

## 1. Configure the backend

Open:

`backend/.env`

Replace:

`PASTE_YOUR_GEMINI_API_KEY_HERE`

with your real Gemini API key.

Do NOT commit `.env` to GitHub.

## 2. Install dependencies

Open a terminal in the `backend` folder:

```bash
npm install
```

## 3. Start AetherChat

```bash
npm start
```

Open:

http://localhost:5000

## 4. Development mode

```bash
npm run dev
```

## Architecture

Browser → Express backend → Gemini API

The Gemini API key stays in `backend/.env` and is not sent to the browser.

## API endpoints

- `GET /api/health`
- `POST /api/chat`

Example request:

```json
{
  "message": "Explain Java arrays",
  "history": []
}
```
