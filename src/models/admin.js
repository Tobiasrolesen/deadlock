import mongoose from "mongoose";

//En admin gemmes med brugernavn og en bcrypt-hash af passwordet - aldrig selve passwordet
//Admins oprettes direkte i databasen (collection "admins"), der er ingen offentlig route til det
const adminSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
});

export default mongoose.model("Admin", adminSchema);
