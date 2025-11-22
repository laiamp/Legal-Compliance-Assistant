// Simulación de una base de datos de usuarios
const usersDB = []; 

function registerUser(req, res) {
    const { 
        username, 
        password, 
        email, 
        shoe_size, 
        favorite_color, // <-- VIOLACIÓN: Dato innecesario para un e-commerce
        social_media_handle // <-- VIOLACIÓN: Dato innecesario
    } = req.body;

    // VIOLACIÓN: Contraseña guardada sin hashing (Texto plano o simple codificación)
    const newUser = {
        username,
        email,
        password: password, // ¡ERROR! No hay hashing (e.g., bcrypt)
        shoe_size,
        favorite_color, 
        social_media_handle
    };

    usersDB.push(newUser);
    res.status(201).send({ message: "Usuario registrado con éxito." });
}

module.exports = {
    registerUser
};