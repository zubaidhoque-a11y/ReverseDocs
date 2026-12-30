const mongoose = require('mongoose');

const stepSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    body:{
        type: String,
        required: true,
        trim: true
    },
    order: {
        type: Number,
        required: true
    }
});

const versionSchema = new mongoose.Schema({
    version: {
        type: Number,
        required: true
    },
    steps: {
        type: [stepSchema],
        required: true
    },
    savedAt: {
        type: Date,
        default: Date.now
    }
});



const guideSchema = new mongoose.Schema({
    ownerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    slug: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true
    },
    version: {
        type: Number,
        default: 1
    },
    steps: {
        type: [stepSchema],
        required: true,
    },
    versions: {
        type: [versionSchema],
        default: []
    }
    
}, {
    timestamps: true

});

const Guide = mongoose.model('Guide', guideSchema);
module.exports = Guide;