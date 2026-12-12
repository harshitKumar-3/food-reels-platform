const mongoose = require('mongoose');

function connectDB() {
    mongoose.connect(process.env.MONGO_URI)
        .then(() => {
            console.log("mongoDB connected");
        })
        .catch((err) => {
            console.error("DB connection Failed:", err.message);
        });
}

module.exports = connectDB;
