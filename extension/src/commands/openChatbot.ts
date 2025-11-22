import * as vscode from 'vscode';

export class OpenChatbotCommand {
  id = 'legalComplianceAssistant.openChatbot';

  // Accept the OutputChannel the extension creates so callers can pass it in.
  // The previous type was `ExtensionContext` which caused a type mismatch when
  // an OutputChannel was passed from `extension.ts`.
  constructor(private outputChannel: vscode.OutputChannel) {}

  execute() {
    // Create a new Webview panel
    const panel = vscode.window.createWebviewPanel(
      'chatbot', // internal view type
      'Legal Chatbot', // title of the tab
      vscode.ViewColumn.One, // where to show the panel
      {
        enableScripts: true, // allow JS in the Webview
        retainContextWhenHidden: true // keep state when tab is hidden
      }
    );

  // Set HTML content (pass the Webview, not the WebviewPanel)
  panel.webview.html = this.getHtmlForWebview(panel.webview);
  }

  private getHtmlForWebview(panel: vscode.Webview) {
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
