
const mongoose = require('mongoose');
const Guide = require('../models/guide.model');
const Session = require('../models/session.model');
const Event = require('../models/event.model');

const INACTIVITY_THRESHOLD = 30 * 60 * 1000;

function validTimestamp(value, now) {
    if (value === null || value === undefined) {
        return null;
    }

    const timestamp = value instanceof Date
        ? value.getTime()
        : new Date(value).getTime();

    return Number.isFinite(timestamp) && timestamp <= now
        ? timestamp
        : null;
}

function hasValidCompletion(session, now) {
    const startedAt = validTimestamp(session.startedAt, now);
    const completedAt = validTimestamp(session.completedAt, now);

    return startedAt !== null &&
        completedAt !== null &&
        completedAt >= startedAt;
}

async function getAnalytics(req, res) {
    try {
        const { id } = req.params;

        // 1. Validate guide ID
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid guide ID'
            });
        }

        // 2. Find guide
        const guide = await Guide.findById(id);

        if (!guide) {
            return res.status(404).json({
                success: false,
                message: 'Guide not found'
            });
        }

        // 3. Check ownership
        if (guide.ownerId.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: 'You do not have permission to access analytics for this guide'
            });
        }

        // 4. Fetch sessions and their events
        const sessions = await Session.find({
            guideId: guide._id
        }).select('_id startedAt completedAt').lean();

        const sessionIds = sessions.map(session => session._id);

        const events = sessionIds.length > 0
            ? await Event.find({
                sessionId: { $in: sessionIds }
            }).select('sessionId stepId type createdAt').lean()
            : [];

        const now = Date.now();
        const startedAtBySession = new Map(
            sessions.map(session => [
                session._id.toString(),
                validTimestamp(session.startedAt, now)
            ])
        );
        const validEvents = events.filter(event => {
            const startedAt = startedAtBySession.get(event.sessionId.toString());
            const createdAt = validTimestamp(event.createdAt, now);

            return startedAt !== null &&
                startedAt !== undefined &&
                createdAt !== null &&
                createdAt >= startedAt;
        });

        // 5. Group valid events by session ID
        const eventsBySession = new Map();

        validEvents.forEach(event => {
            const sessionId = event.sessionId.toString();

            if (!eventsBySession.has(sessionId)) {
                eventsBySession.set(sessionId, []);
            }

            eventsBySession.get(sessionId).push(event);
        });

        // 6. Calculate session statistics
        const totalSessions = sessions.length;

        const completedSessionRecords = sessions.filter(
            session => hasValidCompletion(session, now)
        );
        const completedSessions = completedSessionRecords.length;

        const incompleteSessions = sessions.filter(
            session => !hasValidCompletion(session, now)
        );

        let activeSessions = 0;
        let inactiveSessions = 0;

        incompleteSessions.forEach(session => {
            const startedAt = startedAtBySession.get(session._id.toString());
            const sessionEvents =
                eventsBySession.get(session._id.toString()) || [];

            const latestActivity = sessionEvents.length > 0
                ? Math.max(
                    ...sessionEvents.map(event =>
                        validTimestamp(event.createdAt, now)
                    )
                )
                : startedAt;

            const isActive = startedAt !== null &&
                startedAt !== undefined &&
                latestActivity !== null &&
                now - latestActivity <= INACTIVITY_THRESHOLD;

            if (isActive) {
                activeSessions++;
            } else {
                inactiveSessions++;
            }
        });

        const inactiveRate = incompleteSessions.length > 0
            ? Number(
                ((inactiveSessions / incompleteSessions.length) * 100).toFixed(2)
            )
            : 0;

        // 7. Calculate median completion time
        const completionTimes = completedSessionRecords
            .map(session => {
                const startedAt = validTimestamp(session.startedAt, now);
                const completedAt = validTimestamp(session.completedAt, now);
                return (completedAt - startedAt) / (1000 * 60);
            })
            .sort((a, b) => a - b);

        let medianCompletionTime = 0;

        if (completionTimes.length > 0) {
            const middle = Math.floor(completionTimes.length / 2);

            medianCompletionTime = completionTimes.length % 2 === 0
                ? (completionTimes[middle - 1] + completionTimes[middle]) / 2
                : completionTimes[middle];
        }

        medianCompletionTime = Number(medianCompletionTime.toFixed(2));

        // 8. Group events by step ID
        const eventsByStep = new Map();

        validEvents.forEach(event => {
            const stepId = event.stepId.toString();

            if (!eventsByStep.has(stepId)) {
                eventsByStep.set(stepId, []);
            }

            eventsByStep.get(stepId).push(event);
        });

        // 9. Calculate step statistics
        const stepStats = guide.steps.map(step => {
            const stepEvents =
                eventsByStep.get(step._id.toString()) || [];

            const views = stepEvents.filter(
                event => event.type === 'viewed'
            ).length;

            const completed = stepEvents.filter(
                event => event.type === 'done'
            ).length;

            const stuck = stepEvents.filter(
                event => event.type === 'stuck'
            ).length;

            const interactedSessions = new Set(
                stepEvents.map(event => event.sessionId.toString())
            );

            const stuckSessions = new Set(
                stepEvents
                    .filter(event => event.type === 'stuck')
                    .map(event => event.sessionId.toString())
            );

            const viewedSessions = new Set(
                stepEvents
                    .filter(event => event.type === 'viewed')
                    .map(event => event.sessionId.toString())
            );

            const completedSessionsForStep = new Set(
                stepEvents
                    .filter(event => event.type === 'done')
                    .map(event => event.sessionId.toString())
            );

            const stuckRate = interactedSessions.size > 0
                ? Number(
                    ((stuckSessions.size / interactedSessions.size) * 100).toFixed(2)
                )
                : 0;

            const stepDropOff = [...viewedSessions]
                .filter(sessionId => !completedSessionsForStep.has(sessionId))
                .length;

            const stepDropOffRate = viewedSessions.size > 0
                ? Number(
                    ((stepDropOff / viewedSessions.size) * 100).toFixed(2)
                )
                : 0;

            return {
                stepId: step._id,
                title: step.title,
                order: step.order,
                views,
                completed,
                stuck,
                interactedSessions: interactedSessions.size,
                stuckSessions: stuckSessions.size,
                stuckRate,
                stepDropOff,
                inactiveRate: stepDropOffRate
            };
        });

        // 10. Return analytics
        return res.status(200).json({
            success: true,
            message: 'Analytics fetched successfully',
            analytics: {
                totalSessions,
                completedSessions,
                activeSessions,
                inactiveSessions,
                inactiveRate,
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

