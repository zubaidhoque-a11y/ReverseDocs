const mongoose = require('mongoose');
const Guide = require('../models/guide.model');
const Event = require('../models/event.model');
const Suggestion = require('../models/suggestion.model');
const Session = require('../models/session.model');
const { generateStepSuggestions } = require('../services/ai.service');
const redactSensitiveText = require('../utils/redactSensitiveText');

const MAX_REASON_LENGTH = 2000;
const MAX_STEP_BODY_LENGTH = 20000;

function sanitizeAISuggestion(suggestion) {
    if (
        !suggestion ||
        typeof suggestion !== 'object' ||
        Array.isArray(suggestion) ||
        typeof suggestion.reason !== 'string' ||
        typeof suggestion.newBody !== 'string'
    ) {
        return null;
    }

    const reason = redactSensitiveText(suggestion.reason.trim());
    const newBody = redactSensitiveText(suggestion.newBody.trim());

    if (
        !reason ||
        reason.length > MAX_REASON_LENGTH ||
        !newBody ||
        newBody.length > MAX_STEP_BODY_LENGTH
    ) {
        return null;
    }

    return { reason, newBody };
}

async function getSuggestions(req, res) {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid guide ID format'
            });
        }

        const guide = await Guide.findById(id);
        if (!guide) {
            return res.status(404).json({
                success: false,
                message: 'Guide not found'
            });
        }

        if (guide.ownerId.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: 'You are not authorized to view suggestions for this guide'
            });
        }

        const suggestions = await Suggestion.find({ guideId: guide._id })
            .select('_id guideId stepId baseVersion newBody reason status')
            .sort({ _id: -1 })
            .lean();

        return res.status(200).json({
            success: true,
            message: 'Suggestions fetched successfully',
            suggestions
        });
    } catch (error) {
        const errorName = error instanceof Error ? error.name : 'UnknownError';
        console.error(`Error fetching suggestions (${errorName}).`);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
}

// Generate AI suggestion
async function createSuggestion(req, res) {
    try {
        const guideId = req.params.id;
        const { stepId } = req.body;

        // 1. Validate required fields
        if (!guideId || !stepId) {
            return res.status(400).json({
                success: false,
                message: 'guideId and stepId are required'
            });
        }

        // 2. Validate ObjectIds
        if (
            !mongoose.Types.ObjectId.isValid(guideId) ||
            !mongoose.Types.ObjectId.isValid(stepId)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid guideId or stepId format'
            });
        }

        // 3. Find guide
        const guide = await Guide.findById(guideId);

        if (!guide) {
            return res.status(404).json({
                success: false,
                message: 'Guide not found'
            });
        }

        // 4. Check guide ownership
        if (guide.ownerId.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: 'You are not authorized to generate suggestions for this guide'
            });
        }

        // 5. Find step
        const step = guide.steps.id(stepId);

        if (!step) {
            return res.status(404).json({
                success: false,
                message: 'Step not found in the specified guide'
            });
        }

        // 6. Find sessions belonging to the guide
        const sessions = await Session.find({
            guideId: guide._id
        }).select('_id');

        const sessionIds = sessions.map(s => s._id);

        // 7. Find stuck feedback for this step
        const feedbackEvents = await Event.find({
            sessionId: { $in: sessionIds },
            stepId: step._id,
            type: 'stuck'
        })
            .select('errorText')
            .sort({ createdAt: -1, _id: -1 })
            .limit(20);

        // 8. Prepare and limit reader feedback
        const errorList = feedbackEvents
            .map(event => event.errorText)
            .filter(text => typeof text === 'string' && text.trim())
            .map(text => text.trim().slice(0, 2000));

        // 9. Generate AI suggestion
        let aiSuggestion;

        try {
            aiSuggestion = await generateStepSuggestions({
                stepBody: step.body,
                previousBody: null,
                errorList
            });
        } catch (aiError) {
            const errorName = aiError instanceof Error ? aiError.name : 'UnknownError';
            console.error(`AI generation failed (${errorName}).`);

            return res.status(502).json({
                success: false,
                message: 'Unable to generate AI suggestion. Please try again later.'
            });
        }

        const safeSuggestion = sanitizeAISuggestion(aiSuggestion);
        if (!safeSuggestion) {
            console.error('AI generation returned invalid suggestion output.');
            return res.status(502).json({
                success: false,
                message: 'Unable to generate AI suggestion. Please try again later.'
            });
        }

        // 10. Save suggestion
        const suggestion = await Suggestion.create({
            guideId: guide._id,
            stepId: step._id,
            baseVersion: guide.version,
            reason: safeSuggestion.reason,
            newBody: safeSuggestion.newBody
        });

        return res.status(201).json({
            success: true,
            message: 'AI Suggestion generated successfully',
            suggestion
        });

    } catch (error) {
        const errorName = error instanceof Error ? error.name : 'UnknownError';
        console.error(`Error creating suggestion (${errorName}).`);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
}

// Approve or reject AI suggestion
async function updateSuggestion(req, res) {
    let session;

    try {
        const { status } = req.body;
        const { id } = req.params;

        // 1. Validate suggestion ID
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid suggestion ID format'
            });
        }

        // 2. Validate status
        if (!['approved', 'rejected'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status. Must be either approved or rejected.'
            });
        }

        // 3. Start MongoDB transaction
        session = await mongoose.startSession();

        let updatedSuggestion;

        await session.withTransaction(async () => {

            // Find suggestion
            const suggestion = await Suggestion.findById(id).session(session);

            if (!suggestion) {
                throw Object.assign(
                    new Error('Suggestion not found'),
                    { statusCode: 404 }
                );
            }

            // Find associated guide
            const guide = await Guide.findById(suggestion.guideId).session(session);

            if (!guide) {
                throw Object.assign(
                    new Error('Guide not found'),
                    { statusCode: 404 }
                );
            }

            // Check ownership
            if (guide.ownerId.toString() !== req.user._id.toString()) {
                throw Object.assign(
                    new Error('You are not authorized to update this suggestion'),
                    { statusCode: 403 }
                );
            }

            // Check suggestion status
            if (suggestion.status !== 'pending') {
                throw Object.assign(
                    new Error('Suggestion has already been processed'),
                    { statusCode: 400 }
                );
            }

            // Apply suggestion if approved
            if (status === 'approved') {

                // Check version conflict
                if (suggestion.baseVersion !== guide.version) {
                    throw Object.assign(
                        new Error('Guide has been updated since the suggestion was made. Please refresh and try again.'),
                        { statusCode: 409 }
                    );
                }

                // Find the step
                const step = guide.steps.id(suggestion.stepId);

                if (!step) {
                    throw Object.assign(
                        new Error('Step not found in the specified guide'),
                        { statusCode: 404 }
                    );
                }

                // Save previous version
                guide.versions.push({
                    version: guide.version,
                    steps: guide.steps.map(s => s.toObject())
                });

                // Update step and guide version
                step.body = suggestion.newBody;
                guide.version += 1;

                await guide.save({ session });
            }

            // Update suggestion status
            suggestion.status = status;

            await suggestion.save({ session });

            updatedSuggestion = suggestion;
        });

        return res.status(200).json({
            success: true,
            message: `Suggestion ${status} successfully`,
            suggestion: updatedSuggestion
        });

    } catch (error) {
        const errorName = error instanceof Error ? error.name : 'UnknownError';
        console.error(`Error updating suggestion (${errorName}).`);

        const statusCode = error.statusCode || 500;

        return res.status(statusCode).json({
            success: false,
            message: statusCode === 500
                ? 'Internal server error'
                : error.message
        });

    } finally {
        if (session) {
            await session.endSession();
        }
    }
}

module.exports = {
    getSuggestions,
    createSuggestion,
    updateSuggestion
};
