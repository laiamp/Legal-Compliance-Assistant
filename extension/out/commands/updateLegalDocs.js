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
exports.UpdateLegalDocsCommand = void 0;
const vscode = __importStar(require("vscode"));
const path = __importStar(require("path"));
class UpdateLegalDocsCommand {
    constructor(outputChannel) {
        this.outputChannel = outputChannel;
        this.id = 'legalComplianceAssistant.updateLegalDocs';
    }
    async execute() {
        // Ensure a workspace is open
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            const msg = 'No workspace open — open a folder to update legal docs.';
            this.outputChannel.appendLine(`⚠️ Update Legal Docs: ${msg}`);
            vscode.window.showWarningMessage(msg);
            return;
        }
        this.outputChannel.appendLine('🔄 Update Legal Docs: Starting document indexing...');
        this.outputChannel.show(true);
        const workspaceRoot = workspaceFolders[0].uri.fsPath;
        const legalDir = path.join(workspaceRoot, '.legal');
        try {
            // Check if .legal directory exists
            const legalDirUri = vscode.Uri.file(legalDir);
            let dirExists = false;
            try {
                await vscode.workspace.fs.stat(legalDirUri);
                dirExists = true;
            }
            catch {
                dirExists = false;
            }
            if (!dirExists) {
                const msg = `No .legal directory found at ${legalDir}`;
                this.outputChannel.appendLine(`⚠️ ${msg}`);
                vscode.window.showWarningMessage(msg);
                return;
            }
            // Find all files in the .legal directory
            const files = await vscode.workspace.findFiles('.legal/**/*', '**/node_modules/**');
            if (files.length === 0) {
                this.outputChannel.appendLine('ℹ️ No documents found in .legal directory');
                vscode.window.showInformationMessage('No documents found in .legal directory');
                return;
            }
            this.outputChannel.appendLine(`📄 Found ${files.length} document(s) to index`);
            let successCount = 0;
            let failCount = 0;
            // Process each file one by one
            for (const fileUri of files) {
                const fileName = path.basename(fileUri.fsPath);
                try {
                    this.outputChannel.appendLine(`\n📤 Processing: ${fileName}`);
                    // Read file as binary
                    const fileData = await vscode.workspace.fs.readFile(fileUri);
                    // Convert to base64
                    const base64Data = Buffer.from(fileData).toString('base64');
                    // Send to backend
                    const response = await fetch('http://localhost:8000/ingest', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            body: base64Data,
                            filename: fileName
                        })
                    });
                    if (response.ok) {
                        this.outputChannel.appendLine(`✅ Successfully indexed: ${fileName}`);
                        successCount++;
                    }
                    else {
                        const errorText = await response.text();
                        this.outputChannel.appendLine(`❌ Failed to index ${fileName}: ${response.status} ${errorText}`);
                        failCount++;
                    }
                }
                catch (error) {
                    this.outputChannel.appendLine(`❌ Error processing ${fileName}: ${error?.message || String(error)}`);
                    failCount++;
                }
            }
            // Summary
            this.outputChannel.appendLine(`\n📊 Indexing complete: ${successCount} succeeded, ${failCount} failed`);
            if (failCount === 0) {
                vscode.window.showInformationMessage(`Successfully indexed ${successCount} document(s)`);
            }
            else {
                vscode.window.showWarningMessage(`Indexed ${successCount} document(s), ${failCount} failed. See output for details.`);
            }
        }
        catch (error) {
            const msg = `Error updating legal docs: ${error?.message || String(error)}`;
            this.outputChannel.appendLine(`❌ ${msg}`);
            vscode.window.showErrorMessage(msg);
        }
    }
}
exports.UpdateLegalDocsCommand = UpdateLegalDocsCommand;
//# sourceMappingURL=updateLegalDocs.js.map