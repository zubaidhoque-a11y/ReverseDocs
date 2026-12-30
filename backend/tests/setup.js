const os = require('node:os');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');

let mongoReplicaSet;

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-jwt-secret-with-at-least-thirty-two-characters';
delete process.env.MONGODB_URI;

beforeAll(async () => {
    mongoReplicaSet = await MongoMemoryReplSet.create({
        replSet: { count: 1 }
    });

    const mongoUri = mongoReplicaSet.getUri('reversedocs_test');
    const mongoHost = new URL(mongoUri).hostname;
    if (!['127.0.0.1', 'localhost', '::1'].includes(mongoHost)) {
        throw new Error('Tests must connect only to the local MongoDB Memory Server.');
    }

    process.env.MONGODB_URI = mongoUri;
    await mongoose.connect(mongoUri, {
        runtimeAdapters: { os },
        serverSelectionTimeoutMS: 15000
    });

    await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}, 120000);

afterEach(async () => {
    if (mongoose.connection.readyState !== 1) {
        return;
    }

    await Promise.all(
        Object.values(mongoose.connection.collections).map((collection) =>
            collection.deleteMany({})
        )
    );
});

afterAll(async () => {
    if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
    }
    if (mongoReplicaSet) {
        await mongoReplicaSet.stop();
    }
});
