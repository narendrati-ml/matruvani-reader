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
