"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OpenChatbotCommand = void 0;
const vscode = __importStar(require("vscode"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
// ========================================
// CONFIGURATION
// ========================================
const config = {
    geminiApiKey: "AIzaSyB3LKkwfKjkZnLSAb970SpaG1QfwDVyMVU",
    geminiModel: "gemini-2.5-flash",
    // Document files to load (in same directory as this file)
    documentFiles: ["iso.txt"],
};
class OpenChatbotCommand {
    constructor(outputChannel) {
        this.outputChannel = outputChannel;
        this.id = 'legalComplianceAssistant.openChatbot';
        this.conversationHistory = [];
        this.loadedDocuments = [];
    }
    execute() {
        const panel = vscode.window.createWebviewPanel('chatbot', 'Law Expert Assistant', { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true }, { enableScripts: true, retainContextWhenHidden: true });
        panel.webview.html = this.getHtmlForWebview();
        // Initialize conversation and load documents
        this.conversationHistory = [];
        this.loadDocuments();
        // Send intro message after webview is ready
        setTimeout(() => {
            panel.webview.postMessage({
                command: 'botIntro',
                text: `Hello! I'm your Legal Expert Assistant. I specialize in answering law-related questions and can help you understand legal documents, contracts, regulations, and more.\n\nYou can:\n• Ask me any legal questions\n• Upload documents (PDFs, images) for analysis\n• Get explanations of legal terms and concepts\n\nHow can I assist you today?`
            });
        }, 100);
        panel.webview.onDidReceiveMessage(async (message) => {
            if (message.command === 'sendMessage') {
                await this.handleUserMessage(panel.webview, message.text, message.file);
            }
        }, undefined, []);
    }
    loadDocuments() {
        this.loadedDocuments = [];
        // Get the directory where this file is located
        const extensionDir = __dirname;
        // Load each document file from config
        for (const fileName of config.documentFiles) {
            const filePath = path.join(extensionDir, fileName);
            try {
                if (fs.existsSync(filePath)) {
                    const content = fs.readFileSync(filePath, 'utf-8');
                    this.loadedDocuments.push({
                        name: fileName,
                        content: content
                    });
                    this.outputChannel.appendLine(`Loaded document: ${fileName} (${content.length} chars)`);
                }
                else {
                    this.outputChannel.appendLine(`Document not found: ${filePath}`);
                }
            }
            catch (e) {
                this.outputChannel.appendLine(`Failed to read ${fileName}: ${e}`);
            }
        }
        this.outputChannel.appendLine(`Total documents loaded: ${this.loadedDocuments.length}`);
    }
    buildDocumentsContext() {
        if (this.loadedDocuments.length === 0) {
            return '';
        }
        let context = '\n\n=== REFERENCE DOCUMENTS ===\n';
        context += 'The following documents have been provided for reference. Use them to answer user questions when relevant:\n\n';
        for (const doc of this.loadedDocuments) {
            context += `--- Document: ${doc.name} ---\n`;
            context += doc.content;
            context += '\n--- End of Document ---\n\n';
        }
        context += '=== END OF REFERENCE DOCUMENTS ===\n';
        return context;
    }
    async handleUserMessage(webview, userMessage, file) {
        try {
            await this.handleGeminiMessage(webview, userMessage, file);
        }
        catch (error) {
            const errorMsg = error instanceof Error ? error.message : 'Unknown error';
            webview.postMessage({ command: 'error', text: `Error: ${errorMsg}` });
            this.outputChannel.appendLine(`Error: ${errorMsg}`);
        }
    }
    async handleGeminiMessage(webview, userMessage, file) {
        try {
            const parts = [];
            if (file) {
                parts.push({
                    inlineData: {
                        mimeType: file.mimeType,
                        data: file.data
                    }
                });
            }
            // Build system context with documents
            const systemContext = `You are an expert legal assistant. Provide accurate, helpful legal information while noting that you cannot provide actual legal advice and users should consult a licensed attorney for specific legal matters. Be thorough but clear in your explanations.

When answering questions, prioritize information from the provided reference documents when relevant. If the answer can be found in the documents, cite which document contains the information.${this.buildDocumentsContext()}`;
            const enhancedMessage = this.conversationHistory.length === 0
                ? `${systemContext}\n\nUser question: ${userMessage}`
                : userMessage;
            parts.push({ text: enhancedMessage });
            this.conversationHistory.push({ role: "user", parts });
            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${config.geminiModel}:generateContent?key=${config.geminiApiKey}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    contents: this.conversationHistory,
                    generationConfig: {
                        temperature: 0.7,
                        maxOutputTokens: 2048,
                    }
                })
            });
            if (!response.ok) {
                const errText = await response.text();
                throw new Error(`API error: ${response.status} - ${errText}`);
            }
            const data = await response.json();
            if (data.error) {
                throw new Error(data.error.message);
            }
            const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "I apologize, but I couldn't generate a response. Please try again.";
            this.conversationHistory.push({ role: "model", parts: [{ text: reply }] });
            webview.postMessage({ command: 'botMessageFinal', text: reply });
            webview.postMessage({ command: 'streamComplete' });
        }
        catch (error) {
            const errorMsg = error instanceof Error ? error.message : 'Unknown error';
            webview.postMessage({ command: 'error', text: `Error: ${errorMsg}` });
            this.outputChannel.appendLine(`Error: ${errorMsg}`);
        }
    }
    getHtmlForWebview() {
        return /* html */ `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Law Expert Assistant</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #1e1e1e; color: #d4d4d4; height: 100vh; display: flex; flex-direction: column; }
    .header { padding: 16px; background: #252526; border-bottom: 1px solid #3c3c3c; display: flex; align-items: center; gap: 12px; }
    .header-icon { font-size: 24px; }
    .header-text h1 { font-size: 16px; font-weight: 600; color: #fff; margin-bottom: 2px; }
    .header-text p { font-size: 11px; color: #888; }
    .chat-container { flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
    .message { max-width: 85%; padding: 12px 16px; border-radius: 12px; font-size: 13px; line-height: 1.6; word-wrap: break-word; white-space: pre-wrap; }
    .message.user { background: #0e639c; color: #fff; align-self: flex-end; border-bottom-right-radius: 4px; }
    .message.bot { background: #2d2d30; color: #d4d4d4; align-self: flex-start; border-bottom-left-radius: 4px; }
    .message.error { background: #5a1d1d; color: #f48771; }
    .message .file-badge { display: inline-block; background: rgba(255,255,255,0.15); padding: 2px 8px; border-radius: 4px; font-size: 11px; margin-bottom: 6px; }
    .input-area { padding: 12px 16px; background: #252526; border-top: 1px solid #3c3c3c; }
    .file-preview { display: none; align-items: center; gap: 8px; padding: 8px; background: #3c3c3c; border-radius: 6px; margin-bottom: 8px; font-size: 12px; }
    .file-preview.active { display: flex; }
    .file-preview img { max-height: 60px; max-width: 100px; border-radius: 4px; object-fit: cover; }
    .file-preview .file-info { flex: 1; overflow: hidden; }
    .file-preview .file-name { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .file-preview .remove-file { background: #5a1d1d; border: none; color: #fff; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 11px; }
    .file-preview .remove-file:hover { background: #7a2d2d; }
    .input-row { display: flex; gap: 8px; align-items: flex-end; }
    .input-row textarea { flex: 1; padding: 10px 12px; background: #3c3c3c; border: 1px solid #555; color: #d4d4d4; border-radius: 6px; font-size: 13px; resize: none; min-height: 40px; max-height: 120px; font-family: inherit; }
    .input-row textarea:focus { outline: none; border-color: #0e639c; }
    .input-row textarea::placeholder { color: #888; }
    .btn { padding: 10px 16px; border: none; border-radius: 6px; cursor: pointer; font-size: 13px; font-weight: 500; transition: background 0.2s; }
    .btn-primary { background: #0e639c; color: #fff; }
    .btn-primary:hover { background: #1177bb; }
    .btn-primary:disabled { background: #555; cursor: not-allowed; }
    .btn-upload { background: #3c3c3c; color: #d4d4d4; padding: 10px 12px; }
    .btn-upload:hover { background: #4a4a4a; }
    #fileInput { display: none; }
    .typing { display: none; padding: 12px 16px; background: #2d2d30; border-radius: 12px; align-self: flex-start; border-bottom-left-radius: 4px; }
    .typing.active { display: block; }
    .typing span { display: inline-block; width: 8px; height: 8px; background: #888; border-radius: 50%; margin: 0 2px; animation: bounce 1.4s infinite ease-in-out both; }
    .typing span:nth-child(1) { animation-delay: -0.32s; }
    .typing span:nth-child(2) { animation-delay: -0.16s; }
    @keyframes bounce { 0%, 80%, 100% { transform: scale(0); } 40% { transform: scale(1); } }
  </style>
</head>
<body>
  <div class="header">
    <div class="header-icon">⚖️</div>
    <div class="header-text">
      <h1>Legal Expert Assistant</h1>
      <p>Ask questions or upload legal documents</p>
    </div>
  </div>

  <div class="chat-container" id="chatContainer">
    <div class="typing" id="typing"><span></span><span></span><span></span></div>
  </div>

  <div class="input-area">
    <div class="file-preview" id="filePreview">
      <img id="fileThumb" src="" alt="Preview">
      <div class="file-info">
        <div class="file-name" id="fileName"></div>
        <div id="fileSize" style="color: #888; font-size: 11px;"></div>
      </div>
      <button class="remove-file" id="removeFile">✕ Remove</button>
    </div>
    <div class="input-row">
      <input type="file" id="fileInput" accept="image/*,.pdf,.doc,.docx,.txt">
      <button class="btn btn-upload" id="uploadBtn" title="Upload document or image">📎</button>
      <textarea id="messageInput" placeholder="Ask a legal question or upload a document..." rows="1"></textarea>
      <button class="btn btn-primary" id="sendBtn">Send</button>
    </div>
  </div>

  <script>
    const vscode = acquireVsCodeApi();
    const chatContainer = document.getElementById('chatContainer');
    const messageInput = document.getElementById('messageInput');
    const sendBtn = document.getElementById('sendBtn');
    const typing = document.getElementById('typing');
    const fileInput = document.getElementById('fileInput');
    const uploadBtn = document.getElementById('uploadBtn');
    const filePreview = document.getElementById('filePreview');
    const fileThumb = document.getElementById('fileThumb');
    const fileName = document.getElementById('fileName');
    const fileSize = document.getElementById('fileSize');
    const removeFile = document.getElementById('removeFile');

    let selectedFile = null;

    uploadBtn.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      
      if (file.size > 7 * 1024 * 1024) {
        addMessage('File too large. Maximum size is 7MB.', 'error');
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result.split(',')[1];
        selectedFile = { data: base64, mimeType: file.type || 'application/octet-stream', name: file.name };
        
        fileName.textContent = file.name;
        fileSize.textContent = (file.size / 1024).toFixed(1) + ' KB';
        
        if (file.type.startsWith('image/')) {
          fileThumb.src = reader.result;
          fileThumb.style.display = 'block';
        } else {
          fileThumb.src = '';
          fileThumb.style.display = 'none';
        }
        
        filePreview.classList.add('active');
      };
      reader.readAsDataURL(file);
    });

    removeFile.addEventListener('click', () => {
      selectedFile = null;
      fileInput.value = '';
      filePreview.classList.remove('active');
    });

    messageInput.addEventListener('input', () => {
      messageInput.style.height = 'auto';
      messageInput.style.height = Math.min(messageInput.scrollHeight, 120) + 'px';
    });

    messageInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });

    sendBtn.addEventListener('click', sendMessage);

    function sendMessage() {
      const text = messageInput.value.trim();
      if (!text && !selectedFile) return;

      let displayText = text;
      if (selectedFile) {
        displayText = '<div class="file-badge">📎 ' + selectedFile.name + '</div>' + (text || 'Please analyze this document');
      }
      addMessage(displayText, 'user', true);

      vscode.postMessage({ command: 'sendMessage', text: text || 'Please analyze this document and provide a summary of its key legal points.', file: selectedFile });
      
      messageInput.value = '';
      messageInput.style.height = 'auto';
      selectedFile = null;
      fileInput.value = '';
      filePreview.classList.remove('active');
      typing.classList.add('active');
      sendBtn.disabled = true;
    }

    function addMessage(text, type, isHtml = false) {
      const msg = document.createElement('div');
      msg.className = 'message ' + type;
      if (isHtml) {
        msg.innerHTML = text;
      } else {
        msg.textContent = text;
      }
      chatContainer.insertBefore(msg, typing);
      chatContainer.scrollTop = chatContainer.scrollHeight;
    }

    window.addEventListener('message', (event) => {
      const msg = event.data;
      switch (msg.command) {
        case 'botIntro':
          addMessage(msg.text, 'bot');
          break;
        case 'botMessageFinal':
          addMessage(msg.text, 'bot');
          break;
        case 'streamComplete':
          typing.classList.remove('active');
          sendBtn.disabled = false;
          break;
        case 'error':
          addMessage(msg.text, 'error');
          typing.classList.remove('active');
          sendBtn.disabled = false;
          break;
      }
    });
  </script>
</body>
</html>`;
    }
}
exports.OpenChatbotCommand = OpenChatbotCommand;
//# sourceMappingURL=openChatbot.js.map