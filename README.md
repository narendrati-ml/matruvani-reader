# MatruVani Reader

**Read More Books (Resolution 01)** — Sarvam AI Year-End Hackathon

MatruVani Reader is a native-language reading and audio-recall web app. Paste or upload a book excerpt, read and listen to it in your native Indian language, apply a **Smart AI Twist** (Perspective Lens, Analogy Shift, or Crisp 60s Breakdown) to keep attention high, and finish with a short recall check to lock in memory.

## Sarvam AI Products Used

| Product | Endpoint | Purpose in MatruVani Reader |
| --- | --- | --- |
| **Mayura / Sarvam Translate** | `POST /translate` | Translates book passages into 11 Indian languages (`hi-IN`, `bn-IN`, `ta-IN`, `te-IN`, `mr-IN`, `gu-IN`, `kn-IN`, `ml-IN`, `pa-IN`, `od-IN`, `en-IN`) |
| **Bulbul TTS** | `POST /text-to-speech` | Converts translated passages and AI twists into natural Indian-language speech with adjustable pace |
| **Sarvam 105B** | `POST /v1/chat/completions` | Generates Smart AI Twists and interactive recall questions + answer evaluation |
| **Document AI (Sarvam Vision)** | `POST /doc-ai/v1/job/parse` | Extracts text (OCR) from uploaded book page photos (`.png`, `.jpg`, `.webp`) and `.pdf` files |

## 5-Day Build Plan

- **Day 1 (Dec 25):** Core Next.js + TypeScript scaffold, Sarvam Translate + Bulbul TTS + Sarvam 105B + Document AI OCR integration, Smart AI Twist, and Recall Check flow.
- **Day 2 (Dec 26):** Book page photo & PDF upload powered by Sarvam Document AI (Sarvam Vision).
- **Day 3 (Dec 27):** Reading sessions, saved library & recall streaks.
- **Day 4 (Dec 28):** Voice-based recall answers using Saaras STT + UI polish.
- **Day 5 (Dec 29–30):** Production deployment, demo video, and final submission.

## Local Setup

1. Clone the repository and install dependencies:
   ```bash
   git clone https://github.com/<your-username>/matruvani-reader.git
   cd matruvani-reader
   npm install
   ```

2. Create `.env.local` from `.env.example` and add your Sarvam API key from [Indus Key Management](https://indus.sarvam.ai/key-management):
   ```bash
   cp .env.example .env.local
   ```
   ```env
   SARVAM_API_KEY=your_sarvam_api_key_here
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000).
