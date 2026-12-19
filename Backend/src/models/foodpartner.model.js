const mongoose = require("mongoose")

const foodPartnerSchema = new mongoose.Schema({
    name : {
        type : String,
        required : true
    },

    contactName: {
        type: String,
        required: true
    },

    phone: {
        type: String,
        required: true
    },

    address: {
        type: String,
        required: true
    },

    email : {
        type : String,
        required : true,
        unique : true,
    },

    password : {
        type : String,
        required : true,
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
})

const foodPartnerModel = mongoose.model("foodpartner", foodPartnerSchema)

module.exports = foodPartnerModel