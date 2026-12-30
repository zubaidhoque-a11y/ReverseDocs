const mongoose = require('mongoose');
const Guide = require('../models/guide.model');
const Event = require('../models/event.model');
const Suggestion = require('../models/suggestion.model');
const Session = require('../models/session.model');
const { generateStepSuggestions } = require('../services/ai.service');

async function createSuggestion(req, res) {
    try {
        const guideId = req.params.id;
        const { stepId } = req.body;
        if (!guideId || !stepId) {
            return res.status(400).json({
                success: false,
                message: 'guideId and stepId are required'
            });
        }

        const guide = await Guide.findById(guideId);
        if (!guide) {
            return res.status(404).json({
                success: false,
                message: 'Guide not found'
            });
        }

        const step = guide.steps.id(stepId);
        if (!step) {
            return res.status(404).json({
                success: false,
                message: 'Step not found in the specified guide'
            });
        }

        const session = await Session.find({
            guideId: guide._id,
        }).select('_id');

        const sessionIds = session.map(s => s._id);

        const feedbackEvents = await Event.find({
            sessionId: { $in: sessionIds },
            stepId: step._id,
            type: 'stuck'
        }).select('errorText');


        const errorList = feedbackEvents
            .map(event => event.errorText)
            .filter(Boolean);




        const aiSuggestion = await generateStepSuggestions({
            stepBody: step.body,
            previousBody: null,
            errorList
        });

        const suggestion = await Suggestion.create({
            guideId: guide._id,
            stepId: step._id,
            baseVersion: guide.version,
            reason: aiSuggestion.reason,
            newBody: aiSuggestion.newBody
        });

        return res.status(201).json({
            success: true,
            message: 'AI Suggestion generated successfully',
            suggestion

        });
    } 
    catch (error) {
        console.error('Error creating suggestion:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
}

async function updateSuggestion(req, res) {
    const session = await mongoose.startSession();
    try {

        const { status } = req.body;
        const{ id } = req.params;

        if (!['approved', 'rejected'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status. Must be either "approved" or "rejected".'
            });
        }

        const suggestion = await Suggestion.findById(id);
        if (!suggestion) {
            return res.status(404).json({
                success: false,
                message: 'Suggestion not found'
            });
        }


        const guide = await Guide.findById(suggestion.guideId);
        if (!guide) {
            return res.status(404).json({
                success: false,
                message: 'Guide not found'
            });
        }

        if (guide.ownerId.toString()!== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: 'You are not authorized to update this suggestion'
            });
        }

        if (suggestion.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: 'Suggestion has already been processed'
            });
        }

        if (status === "approved") {
            if (suggestion.baseVersion !== guide.version) {
                return res.status(400).json({
                    success: false,
                    message: 'Guide has been updated since the suggestion was made. Please refresh and try again.'
                });
            }
            const step = guide.steps.id(suggestion.stepId);
            if (!step) {
                return res.status(404).json({
                    success: false,
                    message: 'Step not found in the specified guide'
                });
            }

            guide.versions.push ({
                version: guide.version ,
                steps: guide.steps.map(s => s.toObject())
            });

            step.body = suggestion.newBody;
            guide.version += 1;
            await guide.save();
        }

        suggestion.status = status;
        await suggestion.save();

        return res.status(200).json({
            success: true,
            message: `Suggestion ${status} successfully`,
            suggestion
        });


    }
    catch (error) {
        console.error('Error updating suggestion:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }finally {
        await session.endSession();
    }
}


module.exports = {
    createSuggestion,
    updateSuggestion 
};


