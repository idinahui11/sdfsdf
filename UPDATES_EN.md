# AIRI Project Updates - QQ Integration & Features

This document details the updates made to the AIRI project to enhance QQ integration, including Napcat support, Emoji management, and Voice message processing.

## 1. Napcat Integration

We have integrated the `node-napcat-ts` SDK to provide a robust connection to Napcat QQ bots.

### Features
- **Dual Mode Support**: You can switch between the "Official" QQ Bot API and "Napcat" (OneBot 11) mode in settings.
- **Configuration**:
  - **WebSocket URL**: Configure the Napcat WebSocket address (e.g., `ws://localhost:3001`).
  - **Access Token**: Secure your connection with an access token.
- **Event Handling**: Full support for group and private messages.

### How to Use
1. Go to **Settings > Messaging > QQ**.
2. Change **Method** to **Napcat**.
3. Enter your Napcat **WebSocket URL** and **Access Token**.
4. Save settings. The bot will automatically connect.

## 2. Emoji Management

A new Emoji Manager has been added to allow the AI to send local images as expressions.

### Features
- **WebUI Manager**:
  - Create custom emoji folders (contexts) like "happy", "angry".
  - Upload images directly from the WebUI.
  - View and delete images.
- **Backend Storage**: Images are stored locally in `services/qq-bot/data/emojis`.
- **AI Integration**: The system is prepped to allow AI to trigger these emojis (logic integrated into message handling).

### How to Use
1. Ensure the QQ module is enabled and configured.
2. In **Settings > Messaging > QQ**, scroll down to the **Emoji Manager** section.
3. Create a folder (e.g., "happy").
4. Select the folder and upload images.

## 3. Voice Message Processing (STT)

The bot now supports receiving voice messages and converting them to text for the AI to understand.

### Features
- **Automatic Transcription**: Voice messages received via Napcat are automatically downloaded and transcribed.
- **STT Configuration**: Uses the configured STT provider (e.g., OpenAI Compatible) to transcribe audio.
- **Fallback**: If STT is not configured, voice messages are ignored to prevent errors.

### Configuration
- Ensure you have a valid STT provider configured in the system (currently uses the `stt` config in `QQModuleConfig` or falls back to system defaults if implemented).
- The bot handles `silk`, `wav`, `mp3`, etc., depending on what Napcat provides and what the STT provider supports.

## Technical Details

### Code Changes
- **`services/qq-bot/src/adapters/airi-adapter.ts`**:
  - Added `NapcatClient` integration.
  - Added internal HTTP server for Emoji API (`startEmojiServer`).
  - Added `handleNapcatMessage` for processing incoming Napcat events.
  - Added `transcribeAudio` for voice-to-text.
- **`services/qq-bot/src/adapters/napcat-client.ts`**: New wrapper around `node-napcat-ts`.
- **`services/qq-bot/src/managers/emoji-manager.ts`**: New class for file system operations.
- **`packages/stage-ui/src/stores/modules/qq.ts`**: Updated store to support Napcat config and Emoji server port.
- **`packages/stage-ui/src/components/modules/MessagingQQ.vue`**: Updated UI with Napcat fields and Emoji Manager.
- **`packages/stage-ui/src/components/modules/EmojiManager.vue`**: New component for managing emojis.

### Verification
Run the following commands to verify the codebase:
```bash
pnpm lint
pnpm typecheck
pnpm -F @proj-airi/qq-bot typecheck
```
