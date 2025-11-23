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
exports.ComplianceDiffProvider = void 0;
const vscode = __importStar(require("vscode"));
/**
 * Provider de contenido virtual para diff views de compliance fixes
 */
class ComplianceDiffProvider {
    constructor() {
        this.diffContents = new Map();
        this._onDidChange = new vscode.EventEmitter();
        this.onDidChange = this._onDidChange.event;
    }
    /**
     * Registra el contenido completo del archivo con el fix aplicado
     */
    registerDiffContent(uri, content) {
        this.diffContents.set(uri.toString(), content);
        this._onDidChange.fire(uri);
    }
    /**
     * Limpia el contenido de un URI específico
     */
    clearDiffContent(uri) {
        this.diffContents.delete(uri.toString());
    }
    /**
     * Limpia todos los contenidos registrados
     */
    clearAll() {
        this.diffContents.clear();
    }
    /**
     * Provee el contenido para el documento virtual (requerido por VS Code)
     */
    provideTextDocumentContent(uri) {
        const content = this.diffContents.get(uri.toString());
        if (!content) {
            return '// Error: No se pudo cargar el contenido del fix';
        }
        return content;
    }
    dispose() {
        this.diffContents.clear();
        this._onDidChange.dispose();
    }
}
exports.ComplianceDiffProvider = ComplianceDiffProvider;
//# sourceMappingURL=ComplianceDiffProvider.js.map