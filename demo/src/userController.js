const usersDB = []; 

function registerUser(req, res) {
    const { 
        username, 
        password, 
        email, 
        shoe_size, 
        favorite_color,
        social_media_handle
    } = req.body;

    const newUser = {
        username,
        email,
        password: password,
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