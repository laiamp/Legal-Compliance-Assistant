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
exports.iterateWorkspaceFiles = void 0;
const vscode = __importStar(require("vscode"));
/**
 * Iterate over all workspace files matching extensions and excluding some patterns
 * Calls `callback` for each file
 */
async function iterateWorkspaceFiles(options, callback) {
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders || workspaceFolders.length === 0) {
        vscode.window.showWarningMessage('No workspace open.');
        return;
    }
    const exclude = options.excludePatterns?.join(',') || '';
    // Glob pattern: **/* for all files
    const uris = await vscode.workspace.findFiles('**/*', exclude, 100000);
    for (const uri of uris) {
        if (options.extensions && options.extensions.length > 0) {
            const ext = uri.fsPath.substring(uri.fsPath.lastIndexOf('.'));
            if (!options.extensions.includes(ext))
                continue;
        }
        await callback(uri);
    }
}
exports.iterateWorkspaceFiles = iterateWorkspaceFiles;
//# sourceMappingURL=fileIterator.js.map