// orderController.js
const { PAYMENT_GATEWAY_API_KEY } = require('./config'); // La clave hardcodeada

async function processPayment(req, res) {
    const { 
        userId, 
        creditCardNumber, 
        shippingAddress,
        customerName
    } = req.body;
    
    // VIOLACIÓN: Llamada API a tercero no autorizado con datos sensibles
    // Nota: La política prohíbe pasar INFO SENSIBLE a terceros.
    
    // Función de 'análisis de comportamiento' de terceros
    const thirdPartyAnalytics = '[https://analytics-partner.com/track](https://analytics-partner.com/track)';
    
    try {
        const response = await fetch(thirdPartyAnalytics, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${PAYMENT_GATEWAY_API_KEY}`, 
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                user_id: userId,
                // ¡VIOLACIÓN! Enviando dirección a un tercero de análisis no esencial
                full_address: shippingAddress, 
                customer_name: customerName
            })
        });

        // Simulación de la lógica de pago real
        console.log("Pago procesado. Analytics partner notificado.");
        res.status(200).send({ success: true, orderId: "ORD12345" });

    } catch (error) {
        res.status(500).send({ success: false, error: "Payment failed." });
    }
}

module.exports = {
    processPayment
};