const express = require('express');
const uploadRoutes = require('./routes/uploadRoutes');
const jobRoutes = require('./routes/jobRoutes');
require('dotenv').config();

const app = express();
app.use(express.json());

// Ensure uploads folder exists
const fs = require('fs');
if (!fs.existsSync('./uploads')) fs.mkdirSync('./uploads');

// Use the routes
app.use('/upload', uploadRoutes);
app.use('/jobs', jobRoutes);

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server humming at http://localhost:${PORT}`);
});