// config/supabase.js
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

// This client will be used in our routes and workers
const supabase = createClient(supabaseUrl, supabaseKey);

module.exports = supabase;