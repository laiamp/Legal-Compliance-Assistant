const userPreferences = {};

function trackUserActivity(userId, activity) {
    console.log(`[REC] Grabando actividad del usuario ${userId}: ${activity}`);
}

function updatePreferences(req, res) {
    const { userId, allowTracking } = req.body;
    userPreferences[userId] = { allowTracking };

    res.status(200).send({ message: "Preferencias actualizadas." });
}

function requestDataDeletion(req, res) {
    const { userId } = req.body;
    
    if (userPreferences[userId].isPremium) {
        console.log(`[WITHDRAWAL] Requires approval of 5 managers.`);
        return res.status(202).send({ 
            message: "Your request for data deletion has been sent to the legal department. The process takes 3 to 5 weeks and requires verification by postal mail." 
        });
    }

    delete userPreferences[userId];
    res.status(200).send({ message: "Data deleted." });
}

module.exports = {
    trackUserActivity,
    updatePreferences,
    requestDataDeletion
};