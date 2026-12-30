
const Guide = require('../models/guide.model');
const Session = require('../models/session.model');
const Event = require('../models/event.model');

async function getAnalytics(req, res) {
    try {
        const { id } = req.params;

        // Check if the guide exists
        const guide = await Guide.findById(id);

        if (!guide) {
            return res.status(404).json({
                success: false,
                message: 'Guide not found'
            });
        }

        // Check guide ownership
        if (guide.ownerId.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: 'You do not have permission to access analytics for this guide'
            });
        }

        // Fetch all sessions belonging to this guide
        const sessions = await Session.find({
            guideId: guide._id
        });

        //Get all session Ids 
        const sessionIds = sessions.map((session) => session._id);

        // Fetch all events belonging to these sessions
        const events = await Event.find({
            sessionId: { $in: sessionIds }
        });

        //calculate total number of sessions
        const totalSessions = sessions.length;

        //calculate completed sessions
        const completedSessions = sessions.filter((session) => {
            return session.completedAt != null;
        }).length;

        // Calculate sessions that are not completed
        const dropOffSessions = totalSessions - completedSessions;

        // Calculate drop-off rate
        const dropOffRate = totalSessions > 0
        ? Number(((dropOffSessions / totalSessions) * 100).toFixed(2))
        : 0;

        // Get completed sessions
        const completedSessionData = sessions.filter((session) => {
        return session.completedAt != null;
        });
        
        // Calculate completion time in minutes
        const completionTimes = completedSessionData.map((session) => {
            return (session.completedAt - session.startedAt) / (1000 * 60);
        });
        
        // Sort completion times
        completionTimes.sort((a, b) => a - b);
        
        // Calculate median completion time
        let medianCompletionTime = 0;
        
        if (completionTimes.length > 0) {
            const middle = Math.floor(completionTimes.length / 2);
        
            if (completionTimes.length % 2 === 0) {
                medianCompletionTime = (
                    completionTimes[middle - 1] + completionTimes[middle]
                ) / 2;
            } else {
                medianCompletionTime = completionTimes[middle];
            }
        }
        
        medianCompletionTime = Number(medianCompletionTime.toFixed(2));

        // Calculate analytics for each step
        const stepStats = guide.steps.map((step) => {
            // Get events belonging to this step
            const stepEvents = events.filter((event) => {
                return event.stepId.toString() === step._id.toString();
            });
        
            // Count viewed events
            const views = stepEvents.filter((event) => {
                return event.type === 'viewed';
            }).length;
        
            // Count completed events
            const completed = stepEvents.filter((event) => {
                return event.type === 'done';
            }).length;
        
            // Count stuck events
            const stuck = stepEvents.filter((event) => {
                return event.type === 'stuck';
            }).length;
        
            return {
                stepId: step._id,
                title: step.title,
                order: step.order,
                views,
                completed,
                stuck
            };
        });


        return res.status(200).json({
            success: true,
            message: 'Analytics fetched successfully',
            analytics: {
                totalSessions,
                completedSessions,
                dropOffSessions,
                dropOffRate,
                medianCompletionTime,
                stepStats
            }
        });

    } catch (error) {
        console.error('Error fetching analytics:', error);

        return res.status(500).json({
            success: false,
            message: 'An error occurred while fetching analytics data.'
        });
    }
}

module.exports = {
    getAnalytics
};

