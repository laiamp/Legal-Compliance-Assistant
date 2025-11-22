// Clave secreta de la API de pago (¡DEBERÍA ESTAR EN .ENV!)
const PAYMENT_GATEWAY_API_KEY = "sk_live_veryinsecurekey12345"; 

// Contraseña por defecto para administradores
const DEFAULT_ADMIN_PASSWORD = "admin123";

module.exports = {
    PAYMENT_GATEWAY_API_KEY,
    DEFAULT_ADMIN_PASSWORD,
    // ... otras configuraciones
};