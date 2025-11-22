"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.processFile = void 0;
/**
 * Process a single file
 * For now, just outputs a test line to the output channel
 */
async function processFile(fileUri, outputChannel) {
    const fileName = fileUri.fsPath;
    try {
        // For now, just log a test message
        outputChannel.appendLine(`[TEST] Reading file ${fileName}`);
        // Future: read file content if needed
        // const content = await fs.readFile(fileName, 'utf8');
        // TODO: analyze content here
    }
    catch (err) {
        outputChannel.appendLine(`❌ Failed to process ${fileName}: ${err?.message || err}`);
    }
}
exports.processFile = processFile;
//# sourceMappingURL=fileProcessor.js.map