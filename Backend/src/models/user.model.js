const mongoose = require("mongoose")

const userSchema = new mongoose.Schema({
    fullName : {
        type: String,
        required : true,
    },
    email : {
        type : String,
        required : true,
        unique : true,
    },

    password : {
        type : String,
    },

    resetPasswordToken: {
        type: String,
        default: null,
        select: false,
    },

    resetPasswordExpires: {
        type: Date,
        default: null,
        select: false,
    }
},

{
    timestamps : true
})

const userModel = mongoose.model("user", userSchema)

module.exports = userModel;