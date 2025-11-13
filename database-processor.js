const fs = require('fs');
const http = require('http');
const https = require('https');

// Configuration
const API_URL = process.env.API_URL || 'http://localhost:3000';
const DELAY_BETWEEN_REQUESTS = 2000; // 2 seconds between requests
const UPDATE_MODE = process.env.UPDATE_MODE || 'batch'; // 'incremental' or 'batch'

// Database/API connection configuration
// Update these with your actual connection details
const DB_CONFIG = {
  // Option 1: REST API endpoint
  apiUrl: process.env.DB_API_URL || 'http://your-api-endpoint.com/api',
  apiKey: process.env.DB_API_KEY || '',
  
  // Option 2: CSV file (if using file-based system)
  csvPath: process.env.DB_CSV_PATH || 'students.csv',
  
  // Option 3: Database connection (if using SQL)
  // Add your database connection details here
};

// Fetch students from your system
async function fetchStudents() {
  // Option 1: Fetch from API
  if (DB_CONFIG.apiUrl && DB_CONFIG.apiUrl !== 'http://your-api-endpoint.com/api') {
    return await fetchFromAPI();
  }
  
  // Option 2: Read from CSV
  if (fs.existsSync(DB_CONFIG.csvPath)) {
    return await fetchFromCSV();
  }
  
  throw new Error('No data source configured. Please set DB_API_URL or DB_CSV_PATH');
}

// Fetch students from API
async function fetchFromAPI() {
  return new Promise((resolve, reject) => {
    const url = new URL(DB_CONFIG.apiUrl + '/students'); // Adjust endpoint as needed
    const options = {
      hostname: url.hostname,
      port: url.port || (url.protocol === 'https:' ? 443 : 80),
      path: url.pathname + url.search,
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${DB_CONFIG.apiKey}`,
        'Content-Type': 'application/json'
      }
    };
    
    const client = url.protocol === 'https:' ? https : http;
    const req = client.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const students = JSON.parse(data);
          resolve(students.map(s => ({
            id: s.id || s._id || s.student_id,
            email: s.email,
            name: s.name || s.full_name || '',
            linkedin_url: s.linkedin_url || null
          })));
        } catch (e) {
          reject(new Error(`Failed to parse API response: ${e.message}`));
        }
      });
    });
    
    req.on('error', reject);
    req.setTimeout(10000, () => reject(new Error('API request timeout')));
    req.end();
  });
}

// Fetch students from CSV
async function fetchFromCSV() {
  const content = fs.readFileSync(DB_CONFIG.csvPath, 'utf-8');
  const lines = content.trim().split('\n');
  const students = [];
  
  // Parse header
  const header = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  const emailIndex = header.findIndex(h => h.toLowerCase().includes('email'));
  const idIndex = header.findIndex(h => h.toLowerCase().includes('id') || h.toLowerCase().includes('student'));
  const nameIndex = header.findIndex(h => h.toLowerCase().includes('name'));
  const linkedinIndex = header.findIndex(h => h.toLowerCase().includes('linkedin'));
  
  // Parse rows
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    const values = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
    const email = values[emailIndex];
    
    if (email && email.includes('@')) {
      students.push({
        id: idIndex >= 0 ? values[idIndex] : `student_${i}`,
        email: email,
        name: nameIndex >= 0 ? values[nameIndex] : '',
        linkedin_url: linkedinIndex >= 0 ? values[linkedinIndex] : null
      });
    }
  }
  
  return students;
}

// Update student LinkedIn URL in your system
async function updateStudentLinkedIn(studentId, linkedinUrl) {
  // Option 1: Update via API
  if (DB_CONFIG.apiUrl && DB_CONFIG.apiUrl !== 'http://your-api-endpoint.com/api') {
    return await updateViaAPI(studentId, linkedinUrl);
  }
  
  // Option 2: Update CSV file
  if (fs.existsSync(DB_CONFIG.csvPath)) {
    return await updateCSV(studentId, linkedinUrl);
  }
  
  console.log(`⚠️  Cannot update: No update method configured for student ${studentId}`);
}

// Update via API
async function updateViaAPI(studentId, linkedinUrl) {
  return new Promise((resolve, reject) => {
    const url = new URL(`${DB_CONFIG.apiUrl}/students/${studentId}`);
    const postData = JSON.stringify({ linkedin_url: linkedinUrl });
    
    const options = {
      hostname: url.hostname,
      port: url.port || (url.protocol === 'https:' ? 443 : 80),
      path: url.pathname,
      method: 'PATCH', // or PUT, adjust as needed
      headers: {
        'Authorization': `Bearer ${DB_CONFIG.apiKey}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };
    
    const client = url.protocol === 'https:' ? https : http;
    const req = client.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(true);
        } else {
          reject(new Error(`API update failed: ${res.statusCode}`));
        }
      });
    });
    
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

// Update CSV file
async function updateCSV(studentId, linkedinUrl) {
  const content = fs.readFileSync(DB_CONFIG.csvPath, 'utf-8');
  const lines = content.trim().split('\n');
  const header = lines[0];
  const headerParts = header.split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  
  // Find or add LinkedIn column
  let linkedinIndex = headerParts.findIndex(h => h.toLowerCase().includes('linkedin'));
  if (linkedinIndex === -1) {
    // Add LinkedIn column
    headerParts.push('LinkedIn URL');
    linkedinIndex = headerParts.length - 1;
    lines[0] = headerParts.map(h => `"${h}"`).join(',');
  }
  
  // Find student by ID or email
  const idIndex = headerParts.findIndex(h => h.toLowerCase().includes('id') || h.toLowerCase().includes('student'));
  const emailIndex = headerParts.findIndex(h => h.toLowerCase().includes('email'));
  
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim().replace(/^"|"$/g, ''));
    const currentId = idIndex >= 0 ? values[idIndex] : null;
    const currentEmail = emailIndex >= 0 ? values[emailIndex] : null;
    
    if (currentId === studentId || currentEmail === studentId) {
      // Update this row
      while (values.length <= linkedinIndex) {
        values.push('');
      }
      values[linkedinIndex] = linkedinUrl || '';
      lines[i] = values.map(v => `"${v}"`).join(',');
      break;
    }
  }
  
  fs.writeFileSync(DB_CONFIG.csvPath, lines.join('\n'), 'utf-8');
  return true;
}

// Process single email via LinkedIn scraper API
function processEmail(email) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({ email });
    const url = new URL(API_URL);
    
    const options = {
      hostname: url.hostname,
      port: url.port || (url.protocol === 'https:' ? 443 : 80),
      path: '/process-email',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };
    
    const client = url.protocol === 'https:' ? https : http;
    const req = client.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          resolve({
            success: result.success,
            linkedin_url: result.linkedin_url || null,
            error: result.error || null
          });
        } catch (error) {
          reject(new Error(`Failed to parse response: ${error.message}`));
        }
      });
    });
    
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

// Main processing function
async function processAllStudents() {
  console.log('🚀 Starting LinkedIn scraping for all students...\n');
  
  // Fetch students
  console.log('📥 Fetching students from database...');
  const students = await fetchStudents();
  console.log(`✅ Found ${students.length} students\n`);
  
  // Filter students that need LinkedIn URLs
  const studentsToProcess = students.filter(s => !s.linkedin_url || s.linkedin_url.trim() === '');
  console.log(`📧 ${studentsToProcess.length} students need LinkedIn URLs\n`);
  
  if (studentsToProcess.length === 0) {
    console.log('✅ All students already have LinkedIn URLs!');
    return;
  }
  
  // Check if server is running
  try {
    const url = new URL(`${API_URL}/health`);
    const req = http.request({
      hostname: url.hostname,
      port: url.port || 80,
      path: url.pathname,
      method: 'GET'
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        const health = JSON.parse(data);
        if (!health.logged_in) {
          console.log('⚠️  Server is not logged in. Please call /login endpoint first.\n');
        }
      });
    });
    req.on('error', () => {
      console.error(`❌ Cannot connect to server at ${API_URL}`);
      console.error('   Make sure the server is running!\n');
      process.exit(1);
    });
    req.setTimeout(5000, () => {
      console.error('❌ Server connection timeout');
      process.exit(1);
    });
    req.end();
  } catch (error) {
    console.error('❌ Server check failed:', error.message);
    process.exit(1);
  }
  
  // Process students
  const results = [];
  let successCount = 0;
  let failCount = 0;
  
  for (let i = 0; i < studentsToProcess.length; i++) {
    const student = studentsToProcess[i];
    const progress = `[${i + 1}/${studentsToProcess.length}]`;
    
    console.log(`${progress} Processing: ${student.name || 'Unknown'} (${student.email})`);
    
    try {
      const result = await processEmail(student.email);
      
      if (result.success && result.linkedin_url) {
        successCount++;
        console.log(`   ✅ Found: ${result.linkedin_url}`);
        
        // Update immediately if incremental mode
        if (UPDATE_MODE === 'incremental') {
          await updateStudentLinkedIn(student.id, result.linkedin_url);
          console.log(`   💾 Updated in database`);
        }
        
        results.push({
          student_id: student.id,
          email: student.email,
          name: student.name,
          linkedin_url: result.linkedin_url,
          success: true
        });
      } else {
        failCount++;
        console.log(`   ❌ ${result.error || 'Not found'}`);
        results.push({
          student_id: student.id,
          email: student.email,
          name: student.name,
          linkedin_url: null,
          success: false,
          error: result.error
        });
      }
      
      // Delay between requests
      if (i < studentsToProcess.length - 1) {
        await new Promise(resolve => setTimeout(resolve, DELAY_BETWEEN_REQUESTS));
      }
    } catch (error) {
      failCount++;
      console.log(`   ❌ Error: ${error.message}`);
      results.push({
        student_id: student.id,
        email: student.email,
        name: student.name,
        linkedin_url: null,
        success: false,
        error: error.message
      });
    }
  }
  
  // Batch update if batch mode
  if (UPDATE_MODE === 'batch') {
    console.log('\n💾 Updating database with all results...');
    for (const result of results) {
      if (result.success && result.linkedin_url) {
        try {
          await updateStudentLinkedIn(result.student_id, result.linkedin_url);
        } catch (error) {
          console.log(`   ⚠️  Failed to update ${result.student_id}: ${error.message}`);
        }
      }
    }
    console.log('✅ Database update complete');
  }
  
  // Summary
  console.log('\n' + '='.repeat(50));
  console.log('📊 PROCESSING COMPLETE');
  console.log('='.repeat(50));
  console.log(`Total students: ${studentsToProcess.length}`);
  console.log(`✅ Success: ${successCount}`);
  console.log(`❌ Failed: ${failCount}`);
  console.log(`📁 Update mode: ${UPDATE_MODE}`);
  console.log('='.repeat(50) + '\n');
}

// Run if called directly
if (require.main === module) {
  processAllStudents().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

module.exports = { processAllStudents, fetchStudents, updateStudentLinkedIn };

