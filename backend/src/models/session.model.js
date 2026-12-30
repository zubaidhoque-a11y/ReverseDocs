const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
    guideId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Guide',
        required: true,
    },
    version: {
        type: Number,
        required: true,    
    },
    startedAt: {
        type: Date,
        default: Date.now,
    },
    completedAt: {
        type: Date,
        default:null,
    },
});

const Session = mongoose.model('Session', sessionSchema);
module.exports = Session;