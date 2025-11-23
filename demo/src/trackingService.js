// trackingService.js

// Simula la base de datos de preferencias de usuario
const userPreferences = {};

function trackUserActivity(userId, activity) {
    // VIOLACIÓN: No se verifica la bandera de consentimiento antes de grabar.
    // La política requiere un flag explícito para el "non-essential recording".
    
    console.log(`[REC] Grabando actividad del usuario ${userId}: ${activity}`);
    // Lógica para enviar a un sistema de grabación de sesiones
}

// Endpoint para el usuario para cambiar sus preferencias
function updatePreferences(req, res) {
    const { userId, allowTracking } = req.body;
    userPreferences[userId] = { allowTracking };

    res.status(200).send({ message: "Preferencias actualizadas." });
}

// VIOLACIÓN: Implementación muy compleja para retirar el consentimiento (Cláusula 4.2)
function requestDataDeletion(req, res) {
    const { userId } = req.body;
    
    // La política exige que sea tan fácil como darlo. Esto es engorroso.
    if (userPreferences[userId].isPremium) {
        // Se requiere enviar un correo a 5 direcciones y esperar 3 semanas
        console.log(`[WITHDRAWAL] Requiere la aprobación de 5 managers.`);
        return res.status(202).send({ 
            message: "Su solicitud de borrado ha sido enviada al departamento legal. El proceso dura de 3 a 5 semanas y requiere verificación por carta postal." 
        });
    }

    // El proceso simple solo existe para usuarios no-premium, lo cual es discriminatorio.
    delete userPreferences[userId];
    res.status(200).send({ message: "Datos borrados." });
}

module.exports = {
    trackUserActivity,
    updatePreferences,
    requestDataDeletion // Este endpoint viola la Cláusula 4.2 por su complejidad.
};