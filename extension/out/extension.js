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
const openChatbot_1 = require("./commands/openChatbot");
const checkCompliance_1 = require("./commands/checkCompliance");
const updateLegalDocs_1 = require("./commands/updateLegalDocs");
const ComplianceDiffProvider_1 = require("./commands/ComplianceDiffProvider");
function activate(context) {
    const outputChannel = vscode.window.createOutputChannel('Legal Compliance Assistant');
    // Register Diff Provider for virtual documents
    const diffProvider = new ComplianceDiffProvider_1.ComplianceDiffProvider();
    context.subscriptions.push(vscode.workspace.registerTextDocumentContentProvider('compliance-fix', diffProvider));
    // Initialize commands
    const checkComplianceCmd = new checkCompliance_1.CheckComplianceCommand(outputChannel, diffProvider);
    const openChatbotCmd = new openChatbot_1.OpenChatbotCommand(outputChannel);
    const updateLegalDocsCmd = new updateLegalDocs_1.UpdateLegalDocsCommand(outputChannel);
    // Register main commands
    context.subscriptions.push(vscode.commands.registerCommand(openChatbotCmd.id, () => openChatbotCmd.execute()));
    context.subscriptions.push(vscode.commands.registerCommand(checkComplianceCmd.id, () => checkComplianceCmd.execute()));
    context.subscriptions.push(vscode.commands.registerCommand(updateLegalDocsCmd.id, () => updateLegalDocsCmd.execute()));
    // Register diff-related commands
    context.subscriptions.push(vscode.commands.registerCommand('legalComplianceAssistant.showFixes', () => {
        checkComplianceCmd.showFixes();
    }));
    context.subscriptions.push(vscode.commands.registerCommand('legalComplianceAssistant.applyDiffFix', () => {
        const editor = vscode.window.activeTextEditor;
        if (editor) {
            checkComplianceCmd.applyDiff(editor);
        }
    }));
    console.log('✅ Legal Compliance Assistant activated');
}
exports.activate = activate;
function deactivate() {
    console.log('Legal Compliance Assistant deactivated');
}
exports.deactivate = deactivate;
//# sourceMappingURL=extension.js.map