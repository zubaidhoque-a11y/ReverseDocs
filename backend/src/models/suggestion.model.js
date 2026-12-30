const mongoose = require('mongoose');

const suggestionSchema = new mongoose.Schema({
    guideId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Guide',
        required: true,
    },
    stepId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
    },
    baseVersion: {
        type: Number,
        required: true,
    },
    newBody: {
        type: String,
        required: true,
        trim: true,
    },
    reason: {
        type: String,
        required: true,
        trim: true,
    },
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending',
    },
});

const Suggestion = mongoose.model('Suggestion', suggestionSchema);
module.exports = Suggestion;
