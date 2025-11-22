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
class OpenChatbotCommand {
    // Accept the OutputChannel the extension creates so callers can pass it in.
    // The previous type was `ExtensionContext` which caused a type mismatch when
    // an OutputChannel was passed from `extension.ts`.
    constructor(outputChannel) {
        this.outputChannel = outputChannel;
        this.id = 'legalComplianceAssistant.openChatbot';
    }
    execute() {
        // Create a new Webview panel
        const panel = vscode.window.createWebviewPanel('chatbot', // internal view type
        'Legal Chatbot', // title of the tab
        vscode.ViewColumn.One, // where to show the panel
        {
            enableScripts: true,
            retainContextWhenHidden: true // keep state when tab is hidden
        });
        // Set HTML content (pass the Webview, not the WebviewPanel)
        panel.webview.html = this.getHtmlForWebview(panel.webview);
    }
    getHtmlForWebview(panel) {
        // You can include scripts, styles, and basic HTML here
        return /* html */ `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Legal Chatbot</title>
        <style>
          body { font-family: sans-serif; padding: 1rem; }
          h1 { color: #007acc; }
          #chat { border: 1px solid #ccc; padding: 1rem; height: 300px; overflow-y: auto; }
          input[type="text"] { width: 80%; padding: 0.5rem; }
          button { padding: 0.5rem; }
        </style>
      </head>
      <body>
        <h1>Legal Chatbot</h1>
        <div id="chat"></div>
        <input type="text" id="userInput" placeholder="Type a message..." />
        <button id="sendBtn">Send</button>

        <script>
          const chat = document.getElementById('chat');
          const input = document.getElementById('userInput');
          const btn = document.getElementById('sendBtn');

          btn.addEventListener('click', () => {
            const msg = input.value.trim();
            if (!msg) return;
            const msgElem = document.createElement('div');
            msgElem.textContent = 'You: ' + msg;
            chat.appendChild(msgElem);
            input.value = '';

            // Example bot response (placeholder)
            const botElem = document.createElement('div');
            botElem.textContent = 'Bot: [This is a placeholder reply]';
            chat.appendChild(botElem);

            chat.scrollTop = chat.scrollHeight;
          });

          input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') btn.click();
          });
        </script>
      </body>
      </html>
    `;
    }
}
exports.OpenChatbotCommand = OpenChatbotCommand;
//# sourceMappingURL=openChatbot.js.map