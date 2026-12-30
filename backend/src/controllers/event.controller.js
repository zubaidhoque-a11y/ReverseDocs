
const Event = require('../models/event.model');
const Session = require('../models/session.model');
const Guide = require('../models/guide.model');

// Create a new event
async function createEvent(req, res) {
    try {
        const { sessionId, stepId, type, errorText } = req.body;

        if (!sessionId || !stepId || !type) {
            return res.status(400).json({
                success: false,
                message: 'sessionId, stepId, and type are required fields'
            });
        }

        // Check if the session exists
        const session = await Session.findById(sessionId);

        if (!session) {
            return res.status(404).json({
                success: false,
                message: 'Session not found'
            });
        }

        // Find the guide associated with this session
        const guide = await Guide.findById(session.guideId);

        if (!guide) {
            return res.status(404).json({
                success: false,
                message: 'Guide not found'
            });
        }

        // Check if the step belongs to the guide
        const stepExists = guide.steps.some((step) => {
            return step._id.equals(stepId);
        });

        if (!stepExists) {
            return res.status(404).json({
                success: false,
                message: 'Step not found in this guide'
            });
        }

        const event = await Event.create({
            sessionId,
            stepId,
            type,
            errorText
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

