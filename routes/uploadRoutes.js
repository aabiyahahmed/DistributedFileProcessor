// routes/uploadRoutes.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const supabase = require('../config/supabase');
const { fileQueue } = require('../config/queue');

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});

const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

router.post('/', upload.single('file'), async (req, res) => {
  try {
    //const { userId } = req.body;
    const userId = req.body.userId ? req.body.userId.trim() : null;
    const file = req.file;

    if (!file || !userId) {
      return res.status(400).json({ error: 'Missing file or userId' });
    }

    // 1. Save File record to Supabase
    const { data: fileRecord, error: fErr } = await supabase
      .from('files')
      .insert([{ user_id: userId, file_path: file.path, file_name: file.originalname }])
      .select().single();

    if (fErr) throw fErr;

    // 2. Save Job record to Supabase (Status: pending)
    const { data: jobRecord, error: jErr } = await supabase
      .from('jobs')
      .insert([{ file_id: fileRecord.id, status: 'pending' }])
      .select().single();

    if (jErr) throw jErr;

    // 3. ADD TO QUEUE: This tells the worker to wake up
    await fileQueue.add('process-text', {
      jobId: jobRecord.id,
      filePath: file.path,
      fileType: file.mimetype // helps the worker know if it's PDF or TXT
    }, {
      attempts: 3, // Retry 3 times if it fails (Assignment requirement!)
      backoff: 5000 // Wait 5 seconds between retries
    });

    // 4. Send Response
    res.status(201).json({
      jobId: jobRecord.id,
      status: jobRecord.status
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

module.exports = router;