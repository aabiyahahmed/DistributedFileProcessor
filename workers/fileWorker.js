// workers/fileWorker.js
const { Worker } = require('bullmq');
const fs = require('fs');
const { PDFParse } = require('pdf-parse');
const supabase = require('../config/supabase');
const { connection } = require('../config/queue');

const worker = new Worker('file-processing', async (job) => {
  const { jobId, filePath } = job.data;
  console.log(filePath);

  try {
    console.log(`Step 1: Processing Job ${jobId}`);
    
    // 1. Update status to 'processing' in Supabase
    await supabase.from('jobs').update({ status: 'processing', progress: 10 }).eq('id', jobId);

    // 2. Read the file from the local 'uploads' folder
    const fileBuffer = fs.readFileSync(filePath);
    let text = '';

    if (filePath.endsWith('.pdf')) {
        const uint8Array = new Uint8Array(fileBuffer);
      const parser = new PDFParse(uint8Array); // It accepts a buffer too
      const data = await parser.getText();
      text = data.text;
    } else {
      text = fileBuffer.toString('utf-8');
    }

    await job.updateProgress(40); // Update BullMQ internal progress
    await supabase.from('jobs').update({ progress: 40 }).eq('id', jobId);

    // 3. Logic: Word Count, Paragraphs, and Keywords
    const words = text.toLowerCase().match(/\b(\w+)\b/g) || [];
    const wordCount = words.length;
    
    // Paragraphs: count double newlines or single newlines with indent
    const paragraphCount = text.split(/\n\s*\n/).filter(p => p.trim().length > 0).length;

    // Keywords: Count frequencies (ignoring common words like 'the', 'is')
    const stopWords = new Set(['the', 'and', 'is', 'to', 'of', 'in', 'a', 'it', 'for', 'with']);
    const freqMap = {};
    words.forEach(word => {
      if (word.length > 3 && !stopWords.has(word)) {
        freqMap[word] = (freqMap[word] || 0) + 1;
      }
    });

    const topKeywords = Object.entries(freqMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(item => item[0]);

    // 4. Save Results to Supabase
    await supabase.from('results').insert([{
      job_id: jobId,
      word_count: wordCount,
      paragraph_count: paragraphCount,
      keywords: topKeywords
    }]);

    // 5. Final Status Update
    await supabase.from('jobs').update({ status: 'completed', progress: 100 }).eq('id', jobId);
    
    console.log(`✅ Job ${jobId} finished!`);

  } catch (error) {
    console.error(`❌ Job ${jobId} failed:`, error);
    
    // If we've exhausted all retries, mark as failed
    if (job.attemptsMade >= 2) { // 0, 1, 2 = 3 attempts total
      await supabase.from('jobs').update({ status: 'failed' }).eq('id', jobId);
    }
    
    throw error; // Throwing ensures BullMQ knows it failed and triggers a retry
  }
}, { connection });

console.log('Worker is active and waiting for jobs...');