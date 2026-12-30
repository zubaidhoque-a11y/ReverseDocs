const mongoose = require('mongoose');
const Event = require('../models/event.model');
const Session = require('../models/session.model');
const Guide = require('../models/guide.model');
const { verifyReaderSessionToken } = require('../utils/readerSessionToken');

const MAX_EVENTS_PER_SESSION = 250;

function isObjectId(value) {
    return typeof value === 'string' &&
        /^[a-f\d]{24}$/i.test(value) &&
        mongoose.Types.ObjectId.isValid(value);
}

// Create a new event
async function createEvent(req, res) {
    try {
        if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
            return res.status(400).json({
                success: false,
                message: 'Request body must be a JSON object'
            });
        }

        const { sessionId, stepId, type, errorText } = req.body;

        // 1. Validate required fields
        if (!sessionId || !stepId || !type) {
            return res.status(400).json({
                success: false,
                message: 'sessionId, stepId, and type are required fields'
            });
        }

        // 2. Validate ObjectIds
        if (
            !isObjectId(sessionId) ||
            !isObjectId(stepId)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid sessionId or stepId format'
            });
        }

        // 3. Validate event type
        const validEventTypes = ['viewed', 'done', 'stuck', 'error'];

        if (typeof type !== 'string' || !validEventTypes.includes(type)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid event type'
            });
        }

        // 4. Validate errorText
        if (errorText !== undefined && errorText !== null) {
            if (
                typeof errorText !== 'string' ||
                errorText.length > 2000
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'errorText must be a string of maximum 2000 characters'
                });
            }
        }

        if (!verifyReaderSessionToken(sessionId, req.get('x-session-token'))) {
            return res.status(401).json({
                success: false,
                message: 'A valid session token is required'
            });
        }

        // 5. Check if the session exists and is still open
        const session = await Session.findById(sessionId);

        if (!session) {
            return res.status(404).json({
                success: false,
                message: 'Session not found'
            });
        }

        if (session.completedAt) {
            return res.status(409).json({
                success: false,
                message: 'Events cannot be submitted after session completion'
            });
        }

        const eventCount = await Event.countDocuments({ sessionId: session._id });
        if (eventCount >= MAX_EVENTS_PER_SESSION) {
            return res.status(429).json({
                success: false,
                message: 'Session event limit reached'
            });
        }

        // 6. Find the guide associated with this session
        const guide = await Guide.findById(session.guideId);

        if (!guide) {
            return res.status(404).json({
                success: false,
                message: 'Guide not found'
            });
        }

        // 7. Check if the step belongs to the guide
        const stepExists = guide.steps.some((step) => {
            return step._id.toString().toLowerCase() === stepId.toLowerCase();
        });

        if (!stepExists) {
            return res.status(404).json({
                success: false,
                message: 'Step not found in this guide'
            });
        }

        // 8. Create event
        const event = await Event.create({
            sessionId,
            stepId,
            type,
            errorText: errorText || null
        });

        return res.status(201).json({
            success: true,
            message: 'Event created successfully',
            data: event
        });

    } catch (error) {
        console.error('Error creating event:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
}

module.exports = {
    createEvent
};
