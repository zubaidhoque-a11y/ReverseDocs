const mockGroqCompletion = jest.fn();

jest.mock('groq-sdk', () => jest.fn().mockImplementation(() => ({
    chat: {
        completions: {
            create: mockGroqCompletion
        }
    }
})));

jest.mock('../src/services/ai.service', () => ({
    generateStepSuggestions: jest.fn()
}));

const request = require('supertest');
const app = require('../src/app');
const Guide = require('../src/models/guide.model');
const Session = require('../src/models/session.model');
const Event = require('../src/models/event.model');
const Suggestion = require('../src/models/suggestion.model');
const { generateStepSuggestions } = require('../src/services/ai.service');
const {
    generateStepSuggestions: generateActualStepSuggestions
} = jest.requireActual('../src/services/ai.service');

const PASSWORD = 'test-password-123';
const steps = [
    { title: 'First step', body: 'Perform the first action.', order: 1 },
    { title: 'Second step', body: 'Perform the second action.', order: 2 }
];

async function registerUser(username, email) {
    const response = await request(app)
        .post('/api/auth/register')
        .send({ username, email, password: PASSWORD });
    expect(response.status).toBe(201);
    return response.body;
}

async function createGuide(token, title = 'API test guide') {
    return request(app)
        .post('/api/guides')
        .set('Authorization', `Bearer ${token}`)
        .send({ title, steps });
}

async function createReaderSession(guideId) {
    return request(app)
        .post('/api/sessions')
        .send({ guideId });
}

describe('authentication API', () => {
    test('registers, logs in, rejects duplicate email and invalid credentials', async () => {
        const registered = await registerUser('auth-author', 'author@example.com');
        expect(registered.user).toMatchObject({
            username: 'auth-author',
            email: 'author@example.com'
        });
        expect(registered.token).toEqual(expect.any(String));
        expect(registered.user.password).toBeUndefined();

        const duplicate = await request(app)
            .post('/api/auth/register')
            .send({
                username: 'another-name',
                email: 'AUTHOR@example.com',
                password: PASSWORD
            });
        expect(duplicate.status).toBe(409);

        const login = await request(app)
            .post('/api/auth/login')
            .send({ email: 'AUTHOR@example.com', password: PASSWORD });
        expect(login.status).toBe(200);
        expect(login.body.user.email).toBe('author@example.com');

        const invalidLogin = await request(app)
            .post('/api/auth/login')
            .send({ email: 'author@example.com', password: 'wrong-password' });
        expect(invalidLogin.status).toBe(401);
    });

    test('protects /me and authenticated guide creation', async () => {
        const unauthenticatedProfile = await request(app).get('/api/auth/me');
        expect(unauthenticatedProfile.status).toBe(401);

        const unauthenticatedGuide = await request(app)
            .post('/api/guides')
            .send({ title: 'Private author guide', steps });
        expect(unauthenticatedGuide.status).toBe(401);

        const { token } = await registerUser('me-author', 'me@example.com');
        const profile = await request(app)
            .get('/api/auth/me')
            .set('Authorization', `Bearer ${token}`);
        expect(profile.status).toBe(200);
        expect(profile.body.user.email).toBe('me@example.com');
    });
});

describe('guides API', () => {
    test('validates creation and exposes only reader-visible guide fields', async () => {
        const { token } = await registerUser('guide-author', 'guide@example.com');

        const invalidGuide = await request(app)
            .post('/api/guides')
            .set('Authorization', `Bearer ${token}`)
            .send({ title: 'Empty guide', steps: [] });
        expect(invalidGuide.status).toBe(400);

        const created = await createGuide(token);
        expect(created.status).toBe(201);
        expect(created.body.guide.ownerId).toBeDefined();

        const response = await request(app).get(`/api/guides/${created.body.guide.slug}`);
        expect(response.status).toBe(200);
        expect(Object.keys(response.body.guide).sort()).toEqual([
            'slug',
            'steps',
            'title',
            'version'
        ]);
        expect(response.body.guide.ownerId).toBeUndefined();
        expect(response.body.guide.versions).toBeUndefined();
        expect(response.body.guide.steps).toHaveLength(2);
        expect(Object.keys(response.body.guide.steps[0]).sort()).toEqual([
            '_id',
            'body',
            'order',
            'title'
        ]);
    });

    test('prevents another author from generating a suggestion for the guide', async () => {
        const owner = await registerUser('guide-owner', 'guide-owner@example.com');
        const otherUser = await registerUser('guide-other', 'guide-other@example.com');
        const guide = await createGuide(owner.token, 'Owned guide');

        const denied = await request(app)
            .post(`/api/guides/${guide.body.guide._id}/suggest`)
            .set('Authorization', `Bearer ${otherUser.token}`)
            .send({ stepId: guide.body.guide.steps[0]._id });

        expect(denied.status).toBe(403);
        expect(generateStepSuggestions).not.toHaveBeenCalled();
    });
});

describe('anonymous reader session and event APIs', () => {
    test('creates an anonymous session and requires its token for completion', async () => {
        const { token } = await registerUser('session-author', 'session@example.com');
        const guide = await createGuide(token);
        const created = await createReaderSession(guide.body.guide._id);

        expect(created.status).toBe(201);
        expect(created.body.sessionToken).toEqual(expect.any(String));
        expect(created.body.session.sessionToken).toBeUndefined();

        const otherSession = await createReaderSession(guide.body.guide._id);
        const tokenForDifferentSession = await request(app)
            .patch(`/api/sessions/${otherSession.body.session._id}/complete`)
            .set('x-session-token', created.body.sessionToken);
        expect(tokenForDifferentSession.status).toBe(401);

        const missingToken = await request(app)
            .patch(`/api/sessions/${created.body.session._id}/complete`);
        expect(missingToken.status).toBe(401);

        const invalidToken = await request(app)
            .patch(`/api/sessions/${created.body.session._id}/complete`)
            .set('x-session-token', 'invalid');
        expect(invalidToken.status).toBe(401);

        const completed = await request(app)
            .patch(`/api/sessions/${created.body.session._id}/complete`)
            .set('x-session-token', created.body.sessionToken);
        expect(completed.status).toBe(200);
        expect(completed.body.session.completedAt).toBeTruthy();
    });

    test('accepts valid events, rejects invalid inputs and blocks completed sessions', async () => {
        const { token } = await registerUser('event-author', 'event@example.com');
        const guideResponse = await createGuide(token);
        const guide = guideResponse.body.guide;
        const sessionResponse = await createReaderSession(guide._id);
        const { session, sessionToken } = sessionResponse.body;
        const eventBody = {
            sessionId: session._id,
            stepId: guide.steps[0]._id,
            type: 'stuck',
            errorText: 'The first instruction is unclear.'
        };

        const missingToken = await request(app).post('/api/events').send(eventBody);
        expect(missingToken.status).toBe(401);

        const invalidType = await request(app)
            .post('/api/events')
            .set('x-session-token', sessionToken)
            .send({ ...eventBody, type: 'other' });
        expect(invalidType.status).toBe(400);

        const invalidId = await request(app)
            .post('/api/events')
            .set('x-session-token', sessionToken)
            .send({ ...eventBody, stepId: 'not-an-object-id' });
        expect(invalidId.status).toBe(400);

        const invalidToken = await request(app)
            .post('/api/events')
            .set('x-session-token', 'invalid')
            .send(eventBody);
        expect(invalidToken.status).toBe(401);

        const longFeedback = await request(app)
            .post('/api/events')
            .set('x-session-token', sessionToken)
            .send({ ...eventBody, errorText: 'x'.repeat(2001) });
        expect(longFeedback.status).toBe(400);

        const validEvent = await request(app)
            .post('/api/events')
            .set('x-session-token', sessionToken)
            .send(eventBody);
        expect(validEvent.status).toBe(201);
        expect(await Event.countDocuments({ sessionId: session._id })).toBe(1);

        const completed = await request(app)
            .patch(`/api/sessions/${session._id}/complete`)
            .set('x-session-token', sessionToken);
        expect(completed.status).toBe(200);

        const eventAfterCompletion = await request(app)
            .post('/api/events')
            .set('x-session-token', sessionToken)
            .send(eventBody);
        expect(eventAfterCompletion.status).toBe(409);
    });

    test('enforces the per-session event limit', async () => {
        const { token } = await registerUser('event-limit-author', 'event-limit@example.com');
        const guideResponse = await createGuide(token);
        const guide = guideResponse.body.guide;
        const sessionResponse = await createReaderSession(guide._id);
        const { session, sessionToken } = sessionResponse.body;

        await Event.insertMany(Array.from({ length: 250 }, (_, index) => ({
            sessionId: session._id,
            stepId: guide.steps[0]._id,
            type: 'viewed',
            createdAt: new Date(Date.now() - index)
        })));

        const limited = await request(app)
            .post('/api/events')
            .set('x-session-token', sessionToken)
            .send({
                sessionId: session._id,
                stepId: guide.steps[0]._id,
                type: 'viewed'
            });
        expect(limited.status).toBe(429);
        expect(await Event.countDocuments({ sessionId: session._id })).toBe(250);
    });
});

describe('analytics API', () => {
    test('returns empty analytics to the owner and rejects another owner', async () => {
        const owner = await registerUser('analytics-owner', 'analytics-owner@example.com');
        const otherUser = await registerUser('analytics-other', 'analytics-other@example.com');
        const guide = await createGuide(owner.token, 'Analytics empty guide');

        const emptyStats = await request(app)
            .get(`/api/analytics/${guide.body.guide._id}/stats`)
            .set('Authorization', `Bearer ${owner.token}`);
        expect(emptyStats.status).toBe(200);
        expect(emptyStats.body.analytics).toMatchObject({
            totalSessions: 0,
            completedSessions: 0,
            activeSessions: 0,
            inactiveSessions: 0,
            inactiveRate: 0,
            medianCompletionTime: 0
        });
        expect(emptyStats.body.analytics.stepStats).toHaveLength(2);

        const unauthorizedStats = await request(app)
            .get(`/api/analytics/${guide.body.guide._id}/stats`)
            .set('Authorization', `Bearer ${otherUser.token}`);
        expect(unauthorizedStats.status).toBe(403);

        const invalidGuideId = await request(app)
            .get('/api/analytics/not-an-object-id/stats')
            .set('Authorization', `Bearer ${owner.token}`);
        expect(invalidGuideId.status).toBe(400);
    });

    test('ignores future activity and invalid completion durations', async () => {
        const { token } = await registerUser('timestamp-owner', 'timestamp@example.com');
        const guideResponse = await createGuide(token, 'Timestamp edge guide');
        const guide = guideResponse.body.guide;
        const now = Date.now();

        const futureSession = await Session.create({
            guideId: guide._id,
            version: guide.version,
            startedAt: new Date(now + 60 * 60 * 1000)
        });
        const negativeDurationSession = await Session.create({
            guideId: guide._id,
            version: guide.version,
            startedAt: new Date(now - 2 * 60 * 60 * 1000),
            completedAt: new Date(now - 3 * 60 * 60 * 1000)
        });
        await Session.create({
            guideId: guide._id,
            version: guide.version,
            startedAt: new Date(now - 2 * 60 * 60 * 1000),
            completedAt: new Date(now - 115 * 60 * 1000)
        });
        await Event.create({
            sessionId: futureSession._id,
            stepId: guide.steps[0]._id,
            type: 'viewed',
            createdAt: new Date(now + 90 * 60 * 1000)
        });

        const analytics = await request(app)
            .get(`/api/analytics/${guide._id}/stats`)
            .set('Authorization', `Bearer ${token}`);

        expect(analytics.status).toBe(200);
        expect(analytics.body.analytics).toMatchObject({
            totalSessions: 3,
            completedSessions: 1,
            activeSessions: 0,
            inactiveSessions: 2,
            inactiveRate: 100,
            medianCompletionTime: 5
        });
        expect(analytics.body.analytics.stepStats[0].views).toBe(0);
        expect(negativeDurationSession.completedAt.getTime())
            .toBeLessThan(negativeDurationSession.startedAt.getTime());
    });
});

describe('suggestions API', () => {
    beforeEach(() => {
        generateStepSuggestions.mockResolvedValue({
            reason: 'Feedback points out a missing detail.',
            newBody: 'Revised step content.'
        });
    });

    async function createSuggestion(token, guide) {
        const response = await request(app)
            .post(`/api/guides/${guide._id}/suggest`)
            .set('Authorization', `Bearer ${token}`)
            .send({ stepId: guide.steps[0]._id });
        expect(response.status).toBe(201);
        return response.body.suggestion;
    }

    test('generates and approves a suggestion, saving the previous guide version', async () => {
        const { token } = await registerUser('suggest-author', 'suggest@example.com');
        const guideResponse = await createGuide(token, 'Suggestion approval guide');
        const guide = guideResponse.body.guide;
        const suggestion = await createSuggestion(token, guide);

        expect(generateStepSuggestions).toHaveBeenCalledWith(expect.objectContaining({
            stepBody: steps[0].body,
            errorList: []
        }));

        const approved = await request(app)
            .patch(`/api/guides/suggestion/${suggestion._id}`)
            .set('Authorization', `Bearer ${token}`)
            .send({ status: 'approved' });
        expect(approved.status).toBe(200);

        const updatedGuide = await Guide.findById(guide._id);
        expect(updatedGuide.version).toBe(2);
        expect(updatedGuide.steps[0].body).toBe('Revised step content.');
        expect(updatedGuide.versions[0].version).toBe(1);
    });

    test('rejects a suggestion without changing the guide and detects version conflicts', async () => {
        const { token } = await registerUser('suggest-reviewer', 'reviewer@example.com');
        const guideResponse = await createGuide(token, 'Suggestion rejection guide');
        const guide = guideResponse.body.guide;

        const rejectedSuggestion = await createSuggestion(token, guide);
        const rejected = await request(app)
            .patch(`/api/guides/suggestion/${rejectedSuggestion._id}`)
            .set('Authorization', `Bearer ${token}`)
            .send({ status: 'rejected' });
        expect(rejected.status).toBe(200);
        expect((await Suggestion.findById(rejectedSuggestion._id)).status).toBe('rejected');
        expect((await Guide.findById(guide._id)).version).toBe(1);

        const conflictedSuggestion = await createSuggestion(token, guide);
        await Guide.updateOne({ _id: guide._id }, { $inc: { version: 1 } });

        const errorLog = jest.spyOn(console, 'error').mockImplementation(() => {});
        let conflict;
        try {
            conflict = await request(app)
                .patch(`/api/guides/suggestion/${conflictedSuggestion._id}`)
                .set('Authorization', `Bearer ${token}`)
                .send({ status: 'approved' });
        } finally {
            errorLog.mockRestore();
        }
        expect(conflict.status).toBe(409);
        expect((await Suggestion.findById(conflictedSuggestion._id)).status).toBe('pending');
    });

    test('selects the most recent feedback and does not store invalid AI output', async () => {
        const { token } = await registerUser('feedback-author', 'feedback@example.com');
        const guideResponse = await createGuide(token, 'Feedback selection guide');
        const guide = guideResponse.body.guide;
        const session = await Session.create({
            guideId: guide._id,
            version: guide.version
        });
        const feedbackDate = Date.now() - 60 * 60 * 1000;

        await Event.insertMany(Array.from({ length: 21 }, (_, index) => ({
            sessionId: session._id,
            stepId: guide.steps[0]._id,
            type: 'stuck',
            errorText: `feedback-${index}`,
            createdAt: new Date(feedbackDate + index)
        })));

        const generated = await request(app)
            .post(`/api/guides/${guide._id}/suggest`)
            .set('Authorization', `Bearer ${token}`)
            .send({ stepId: guide.steps[0]._id });
        expect(generated.status).toBe(201);
        expect(generateStepSuggestions.mock.calls[0][0].errorList).toEqual(
            Array.from({ length: 20 }, (_, index) => `feedback-${20 - index}`)
        );

        generateStepSuggestions.mockResolvedValueOnce({
            reason: '',
            newBody: 'An invalid response'
        });
        const errorLog = jest.spyOn(console, 'error').mockImplementation(() => {});
        let invalidOutput;
        try {
            invalidOutput = await request(app)
                .post(`/api/guides/${guide._id}/suggest`)
                .set('Authorization', `Bearer ${token}`)
                .send({ stepId: guide.steps[0]._id });
        } finally {
            errorLog.mockRestore();
        }
        expect(invalidOutput.status).toBe(502);
        expect(await Suggestion.countDocuments({ guideId: guide._id })).toBe(1);

        generateStepSuggestions.mockResolvedValueOnce({
            reason: 'access_token=generated-private-value',
            newBody: 'api_key=generated-api-key-value'
        });
        const redactedOutput = await request(app)
            .post(`/api/guides/${guide._id}/suggest`)
            .set('Authorization', `Bearer ${token}`)
            .send({ stepId: guide.steps[0]._id });
        expect(redactedOutput.status).toBe(201);
        expect(redactedOutput.body.suggestion.reason).not.toContain('generated-private-value');
        expect(redactedOutput.body.suggestion.newBody).not.toContain('generated-api-key-value');
    });
});

describe('Groq service input safeguards', () => {
    beforeEach(() => {
        process.env.GROQ_API_KEY = 'test-only-groq-key';
        mockGroqCompletion.mockReset();
    });

    test('redacts common credentials and labels model inputs as untrusted', async () => {
        const secrets = [
            'bearer-value-not-for-groq',
            'feedback-password-value',
            'gsk_abcdefghijklmnopqrstuvwxyz012345',
            'sk_live_abcdefghijklmnop123456',
            'ghp_abcdefghijklmnopqrstuvwxyz012345'
        ];
        mockGroqCompletion.mockResolvedValue({
            choices: [{
                message: {
                    content: JSON.stringify({
                        reason: 'Remove password=generated-password-value',
                        newBody: 'Replace token=generated-token-value.'
                    })
                }
            }]
        });

        const result = await generateActualStepSuggestions({
            stepBody: `Authorization: Bearer ${secrets[0]} api_key=sk_live_abcdefghijklmnop123456`,
            previousBody: 'password=feedback-password-value',
            errorList: [
                `Reader supplied ${secrets[2]} and ${secrets[4]}`
            ]
        });

        const [requestPayload] = mockGroqCompletion.mock.calls[0];
        const systemPrompt = requestPayload.messages[0].content;
        const userPrompt = requestPayload.messages[1].content;

        for (const secret of secrets) {
            expect(userPrompt).not.toContain(secret);
        }
        expect(systemPrompt).toContain('trusted system instructions');
        expect(systemPrompt).toContain('untrusted data');
        expect(userPrompt).toContain('[REDACTED]');
        expect(result.reason).not.toContain('generated-password-value');
        expect(result.newBody).not.toContain('generated-token-value');
    });

    test('rejects malformed and oversized AI output', async () => {
        mockGroqCompletion.mockResolvedValue({
            choices: [{ message: { content: '[]' } }]
        });

        const input = {
            stepBody: 'Valid original text',
            previousBody: null,
            errorList: []
        };
        await expect(generateActualStepSuggestions(input))
            .rejects.toThrow('Invalid AI response format');

        mockGroqCompletion.mockResolvedValueOnce({
            choices: [{
                message: {
                    content: JSON.stringify({
                        reason: 'Valid reason',
                        newBody: 'x'.repeat(20001)
                    })
                }
            }]
        });
        await expect(generateActualStepSuggestions(input))
            .rejects.toThrow('Invalid AI response format');
    });
});
