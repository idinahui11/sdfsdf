# AIRI 项目更新 - QQ 集成与功能增强

本文档详细介绍了 AIRI 项目在 QQ 集成方面的更新，包括 Napcat 支持、表情包管理以及语音消息处理功能。

## 1. Napcat 集成

我们集成了 `node-napcat-ts` SDK，为 Napcat QQ 机器人提供了稳定的连接支持。

### 功能特性
- **双模式支持**：您可以在设置中在“官方” QQ 机器人 API 和 “Napcat” (OneBot 11) 模式之间切换。
- **配置项**：
  - **WebSocket URL**：配置 Napcat 的 WebSocket 地址（例如 `ws://localhost:3001`）。
  - **Access Token**：支持配置访问令牌以确保连接安全。
- **事件处理**：完整支持群组消息和私聊消息的收发。

### 使用方法
1. 进入 **设置 (Settings) > 消息 (Messaging) > QQ**。
2. 将 **连接方式 (Method)** 切换为 **Napcat**。
3. 输入您的 Napcat **WebSocket URL** 和 **Access Token**。
4. 点击保存设置，机器人将自动尝试连接。

## 2. 表情包管理 (Emoji Management)

新增了表情包管理器，允许 AI 发送本地存储的图片作为表情回应。

### 功能特性
- **WebUI 管理界面**：
  - 创建自定义表情文件夹（上下文情境），如 "happy"（开心）、"angry"（生气）。
  - 直接通过 WebUI 上传图片。
  - 预览和删除图片。
- **后端存储**：图片统一存储在本地目录 `services/qq-bot/data/emojis` 中。
- **AI 集成**：系统已预留接口，AI 可根据语境触发并发送相应文件夹下的表情包。

### 使用方法
1. 确保 QQ 模块已启用并配置。
2. 在 **设置 > 消息 > QQ** 页面中，向下滚动至 **表情包管理 (Emoji Manager)** 区域。
3. 创建一个新的文件夹（例如 "happy"）。
4. 选中该文件夹并上传图片。

## 3. 语音消息处理 (STT)

机器人现在支持接收语音消息，并将其转换为文本供 AI 理解和回复。

### 功能特性
- **自动转录**：通过 Napcat 接收到的语音消息会自动下载并进行转录。
- **STT 配置**：使用系统配置的语音转文字 (STT) 提供商（如 OpenAI Compatible）进行音频转录。
- **容错机制**：如果未配置 STT 服务，系统将自动忽略语音消息以防止报错。

### 配置说明
- 请确保系统已配置有效的 STT 提供商（目前使用 `QQModuleConfig` 中的 `stt` 配置，或回退到系统默认实现）。
- 机器人支持处理 `silk`、`wav`、`mp3` 等格式，具体取决于 Napcat 提供的格式以及 STT 提供商的支持能力。

## 技术细节

### 代码变更
- **`services/qq-bot/src/adapters/airi-adapter.ts`**:
  - 集成了 `NapcatClient`。
  - 添加了用于表情包 API 的内部 HTTP 服务器 (`startEmojiServer`)。
  - 添加了 `handleNapcatMessage` 方法以处理 Napcat 传入事件。
  - 添加了 `transcribeAudio` 方法实现语音转文字。
- **`services/qq-bot/src/adapters/napcat-client.ts`**: 对 `node-napcat-ts` 的新封装类。
- **`services/qq-bot/src/managers/emoji-manager.ts`**: 用于文件系统操作的新管理类。
- **`packages/stage-ui/src/stores/modules/qq.ts`**: 更新了 Store 以支持 Napcat 配置和表情包服务器端口。
- **`packages/stage-ui/src/components/modules/MessagingQQ.vue`**: 更新了 UI，增加了 Napcat 字段和表情包管理器。
- **`packages/stage-ui/src/components/modules/EmojiManager.vue`**: 用于管理表情包的新组件。

### 验证方法
运行以下命令以验证代码库质量：
```bash
pnpm lint
pnpm typecheck
pnpm -F @proj-airi/qq-bot typecheck
```
