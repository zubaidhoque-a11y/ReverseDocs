const Session = require('../models/session.model');
const Guide = require('../models/guide.model');

// Create a new session
async function createSession(req, res) {
    try {
        const { guideId } = req.body;
        if (!guideId) {
            return res.status(400).json({
                success: false,
                message: 'guideId is required to create a session.'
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

        return res.status(201).json({
            success: true,
            message: 'Session created successfully.',
            session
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
        const session = await Session.findById(id);
        if (!session) {
            return res.status(404).json({
                success: false,
                message: 'Session not found.'
            });
        }
        if (session.completedAt) {
            return res.status(400).json({
                success: false,
                message: 'Session is already completed.'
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
