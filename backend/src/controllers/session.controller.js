const mongoose = require('mongoose');
const Session = require('../models/session.model');
const Guide = require('../models/guide.model');
const Event = require('../models/event.model');
const {
    createReaderSessionToken,
    verifyReaderSessionToken
} = require('../utils/readerSessionToken');

function isObjectId(value) {
    return typeof value === 'string' &&
        /^[a-f\d]{24}$/i.test(value) &&
        mongoose.Types.ObjectId.isValid(value);
}

// Create a new session
async function createSession(req, res) {
    try {
        if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
            return res.status(400).json({
                success: false,
                message: 'Request body must be a JSON object.'
            });
        }

        const { guideId } = req.body;
        if (!guideId) {
            return res.status(400).json({
                success: false,
                message: 'guideId is required to create a session.'
            });
        }

        if (!isObjectId(guideId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid guideId format.'
            });
        }

        // Check if the guide exists
        const guide = await Guide.findById(guideId);
        if(!guide){
            return res.status(404).json({
                success: false,
                message: 'Guide not found.'
            });
        }

        const session = await Session.create({
            guideId: guide._id,
            version: guide.version,
        });
        const sessionToken = createReaderSessionToken(session._id);

        return res.status(201).json({
            success: true,
            message: 'Session created successfully.',
            session,
            sessionToken
        });
    }
    catch (error) {
        console.error('Error creating session:', error);
        return res.status(500).json({ 
            success: false,
            message: 'Internal server error while creating session.'
        });
    }
}

async function completeSession(req, res) {
    try {
        const { id } = req.params;
        if (!isObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid session ID format.'
            });
        }

        if (!verifyReaderSessionToken(id, req.get('x-session-token'))) {
            return res.status(401).json({
                success: false,
                message: 'A valid session token is required.'
            });
        }

        const session = await Session.findById(id);
        if (!session) {
            return res.status(404).json({
                success: false,
                message: 'Session not found.'
            });
        }
        if (session.completedAt) {
            return res.status(409).json({
                success: false,
                message: 'Session is already completed.'
            });
        }

        const guide = await Guide.findById(session.guideId);
        if (!guide) {
            return res.status(404).json({
                success: false,
                message: 'Guide not found.'
            });
        }

        if (guide.steps.length === 0) {
            return res.status(409).json({
                success: false,
                message: 'Session cannot be completed because the guide has no steps.'
            });
        }

        const completedStepIds = new Set(
            (await Event.distinct('stepId', {
                sessionId: session._id,
                type: 'done'
            })).map(stepId => stepId.toString())
        );
        const allStepsDone = guide.steps.every(step =>
            completedStepIds.has(step._id.toString())
        );

        if (!allStepsDone) {
            return res.status(409).json({
                success: false,
                message: 'Session cannot be completed until every guide step is marked Done.'
            });
        }

        session.completedAt = new Date();
        await session.save();

        return res.status(200).json({
            success: true,
            message: 'Session completed successfully.',
            session
        });
    }
    catch (error) {
        console.error('Error completing session:', error);
        return res.status(500).json({
            success: false,
            message: 'Internal server error while completing session.'
        });
    }
}



module.exports = {
    createSession,
    completeSession
};
