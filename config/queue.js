// config/queue.js
const { Queue } = require('bullmq');
const IORedis = require('ioredis');
require('dotenv').config();

// Connect to local Redis
const connection = new IORedis({
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: process.env.REDIS_PORT || 6379,
  maxRetriesPerRequest: null, // Required for BullMQ
});

// Create the "file-processing" queue
const fileQueue = new Queue('file-processing', { connection });

module.exports = { fileQueue, connection };