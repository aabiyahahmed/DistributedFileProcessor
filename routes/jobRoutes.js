const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');

// 1. GET Job Status (Requirement #4)
// URL: http://localhost:3000/jobs/STATUS/:jobId
router.get('/status/:jobId', async (req, res) => {
  const { jobId } = req.params;

  const { data, error } = await supabase
    .from('jobs')
    .select('id, status, progress')
    .eq('id', jobId)
    .single();

  if (error || !data) {
    return res.status(404).json({ error: 'Job not found' });
  }

  res.json({
    jobId: data.id,
    status: data.status,
    progress: data.progress
  });
});

// 2. GET Processed Results (Requirement #5)
// URL: http://localhost:3000/jobs/results/:jobId
router.get('/results/:jobId', async (req, res) => {
  const { jobId } = req.params;

  const { data, error } = await supabase
    .from('results')
    .select('job_id, word_count, paragraph_count, keywords')
    .eq('job_id', jobId)
    .single();

  if (error || !data) {
    return res.status(404).json({ error: 'Results not found. Job may still be processing.' });
  }

  res.json({
    jobId: data.job_id,
    wordCount: data.word_count,
    paragraphCount: data.paragraph_count,
    topKeywords: data.keywords
  });
});

module.exports = router;