# Neko-Orb 2.0 — local AI, adaptive memory, Neko Passport

## What changed
- Added an optional in-browser LLM using WebLLM and WebGPU. Prompts are processed locally by the downloaded model; there is no hosted AI inference API or API key.
- The selected starter model is `Qwen3-1.7B-q4f16_1-MLC`. The WebLLM model catalogue estimates about 2.0 GB of VRAM for this build. The first activation downloads the WebLLM runtime and model weights; later visits can reuse the browser cache. This is a compact model, not a ChatGPT-equivalent model.
- Added a local IndexedDB memory profile scoped to the active Quiz Craft account/guest identity. Chat messages stay in RAM and are not added to the Passport export.
- Neko only adds long-term communication preferences after the user explicitly asks it to remember them (for example: `Neko, hãy nhớ rằng tôi thích câu trả lời ngắn gọn`). Current-conversation instructions take priority over saved preferences.
- Added encrypted `.neko` Passport export/import using PBKDF2-SHA256 + AES-GCM. Import merges matching preferences rather than blindly replacing existing memories. Keep the passphrase safe; it cannot be recovered.
- Added subtle icon-only export/import controls to the chat header.
- Chat panel can be dragged by its header and the position is persisted locally on the device.
- Existing Quiz Craft actions, local knowledge and web-search fallback remain in place.

## User flow
1. Open Neko and select **Tải AI** to load the local model. WebGPU, an HTTPS/localhost context, internet for the first download, and sufficient GPU memory are required.
2. Chat normally. The AI uses recent turns in memory only for the current open page session.
3. To save a preference, explicitly tell Neko to remember a communication preference.
4. Use the down-arrow icon to export a password-encrypted `.neko` file. Use the up-arrow icon on another device to import it.

## Privacy and limitations
- Profile and preference data are stored in IndexedDB under a key scoped to the current account/guest on this browser. There is no automatic cloud sync.
- The Passport contains the profile and explicitly saved communication preferences, not chat history, account passwords, OTPs, session tokens or exam content.
- Import requires the export passphrase and merges preferences with the local profile.
- Browser storage can be cleared by the user, browser cleanup, private browsing or device loss. Keep a Passport backup.
- The local model is small and cannot match ChatGPT's general reasoning or knowledge. For selected time-sensitive questions, Neko may use the existing Wikipedia/DuckDuckGo retrieval module; those search queries leave the device, but are not sent to an AI inference API.
- The WebLLM runtime is loaded from the `esm.run` CDN and model artifacts are downloaded from the configured model host. The model inference itself runs in the browser using WebGPU. This is local inference, not zero-network setup: first-time downloads and optional fact lookup need internet.
