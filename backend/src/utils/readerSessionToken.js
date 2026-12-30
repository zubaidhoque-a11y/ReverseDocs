const crypto = require('node:crypto');

function getSessionTokenDigest(sessionId) {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error('Session authorization is not configured');
    }

    return crypto
        .createHmac('sha256', secret)
        .update(`reversedocs:reader-session:v1:${sessionId.toString().toLowerCase()}`)
        .digest();
}

function createReaderSessionToken(sessionId) {
    return getSessionTokenDigest(sessionId).toString('base64url');
}

function verifyReaderSessionToken(sessionId, token) {
    if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token)) {
        return false;
    }

    const providedDigest = Buffer.from(token, 'base64url');
    const expectedDigest = getSessionTokenDigest(sessionId);

    return providedDigest.length === expectedDigest.length &&
        crypto.timingSafeEqual(providedDigest, expectedDigest);
}

module.exports = {
    createReaderSessionToken,
    verifyReaderSessionToken
};
