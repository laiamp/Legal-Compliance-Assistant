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
exports.deactivate = exports.activate = void 0;
const vscode = __importStar(require("vscode"));
function activate(context) {
    const output = vscode.window.createOutputChannel('Workspace Files');
    context.subscriptions.push(output);
    const disposable = vscode.commands.registerCommand('legalComplianceAssistant.showFiles', async () => {
        output.clear();
        output.appendLine(`Workspace file listing started at ${new Date().toLocaleString()}\n`);
        // Create (or reuse) a terminal named "Workspace Files" and show it
        const termName = 'Workspace Files';
        let terminal = vscode.window.terminals.find(t => t.name === termName);
        if (!terminal) {
            terminal = vscode.window.createTerminal(termName);
        }
        terminal.show(true);
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            vscode.window.showWarningMessage('No workspace open.');
            output.appendLine('No workspace open.');
            return;
        }
        // Find files in workspace. Exclude large dirs:
        // pattern: all files with an extension or no extension; ignore common heavy dirs
        const exclude = '{**/node_modules/**,**/.git/**,**/dist/**,**/out/**,**/__pycache__/**}';
        try {
            // Use a high maxResults; findFiles streams results internally
            const uris = await vscode.workspace.findFiles('**/*', exclude, 100000);
            output.appendLine(`Found ${uris.length} files:\n`);
            // Print to Output channel (reliable)
            for (const u of uris) {
                const p = u.fsPath;
                output.appendLine(p);
            }
            // Also echo each path in the integrated terminal (one echo per file).
            // We escape double quotes to avoid broken commands.
            for (const u of uris) {
                const p = u.fsPath.replace(/"/g, '\\"');
                // Use echo so it works on Windows & Unix.
                terminal.sendText(`echo "${p}"`);
            }
            vscode.window.showInformationMessage(`Listed ${uris.length} files (Output -> "Workspace Files" and Terminal -> "${termName}")`);
        }
        catch (err) {
            output.appendLine(`Error while listing files: ${err?.message || String(err)}`);
            vscode.window.showErrorMessage('Failed to list workspace files — see output for details.');
        }
    });
    context.subscriptions.push(disposable);
}
exports.activate = activate;
function deactivate() {
    // nothing to cleanup
}
exports.deactivate = deactivate;
//# sourceMappingURL=extension.js.map