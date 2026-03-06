const jwt = require("jsonwebtoken");


const generateToken = (payload) =>{
    return jwt.sign(payload, process.env.SECRET_KEY, {expiresIn: '5h'});
}

const verifyToken = (token) => {
    try {
       const payload = jwt.verify(token, process.env.SECRET_KEY);
       return payload;
    } catch (error) {
        return false;
    }
}
module.exports = { generateToken, verifyToken };