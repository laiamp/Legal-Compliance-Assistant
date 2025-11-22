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
const fileIterator_1 = require("./fileIterator");
const fileProcessor_1 = require("./fileProcessor");
function activate(context) {
    const outputChannel = vscode.window.createOutputChannel('Legal Compliance Assistant');
    context.subscriptions.push(outputChannel);
    const disposable = vscode.commands.registerCommand('legalComplianceAssistant.checkCompliance', async () => {
        outputChannel.clear();
        outputChannel.show(true);
        outputChannel.appendLine('📁 Starting workspace file processing...\n');
        try {
            await (0, fileIterator_1.iterateWorkspaceFiles)({ excludePatterns: ['**/node_modules/**', '**/.git/**', '**/dist/**', '**/out/**'],
                extensions: ['.ts', '.js', '.py', '.java'] // can be empty for all
            }, async (fileUri) => {
                await (0, fileProcessor_1.processFile)(fileUri, outputChannel);
            });
            outputChannel.appendLine('\n✅ Finished processing workspace files.');
        }
        catch (err) {
            outputChannel.appendLine(`❌ Error: ${err?.message || err}`);
        }
    });
    context.subscriptions.push(disposable);
}
exports.activate = activate;
function deactivate() { }
exports.deactivate = deactivate;
//# sourceMappingURL=extension.js.map