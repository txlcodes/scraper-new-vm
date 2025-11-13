const fs = require('fs');
const path = require('path');
const http = require('http');

// Configuration
const API_URL = process.env.API_URL || 'http://localhost:3000';
const INPUT_CSV = process.env.INPUT_CSV || 'emails.csv';
const OUTPUT_CSV = process.env.OUTPUT_CSV || 'results.csv';
const DELAY_BETWEEN_REQUESTS = 2000; // 2 seconds between requests

// Parse CSV file
function parseCSV(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const lines = content.trim().split('\n');
    
    // Remove header if exists
    const emails = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      
      // Check if it's a header row
      if (i === 0 && (line.toLowerCase().includes('email') || line.toLowerCase().includes('linkedin'))) {
        continue;
      }
      
      // Extract email from line (handle CSV format)
      const parts = line.split(',');
      const email = parts[0].trim().replace(/^"|"$/g, ''); // Remove quotes if present
      
      if (email && email.includes('@')) {
        emails.push(email);
      }
    }
    
    return emails;
  } catch (error) {
    console.error('Error reading CSV file:', error.message);
    return [];
  }
}

// Process single email via API
function processEmail(email) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({ email });
    
    const options = {
      hostname: new URL(API_URL).hostname,
      port: new URL(API_URL).port || (API_URL.startsWith('https') ? 443 : 80),
      path: '/process-email',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };
    
    const req = http.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          resolve({
            email,
            success: result.success,
            linkedin_url: result.linkedin_url || null,
            error: result.error || null,
            timestamp: result.timestamp || new Date().toISOString()
          });
        } catch (error) {
          reject(new Error(`Failed to parse response: ${error.message}`));
        }
      });
    });
    
    req.on('error', (error) => {
      reject(error);
    });
    
    req.write(postData);
    req.end();
  });
}

// Write results to CSV
function writeResultsToCSV(results, outputPath) {
  const header = 'Email,LinkedIn URL,Status,Error,Timestamp\n';
  const rows = results.map(result => {
    const email = `"${result.email}"`;
    const linkedinUrl = result.linkedin_url ? `"${result.linkedin_url}"` : '';
    const status = result.success ? 'Success' : 'Failed';
    const error = result.error ? `"${result.error.replace(/"/g, '""')}"` : '';
    const timestamp = `"${result.timestamp}"`;
    
    return `${email},${linkedinUrl},${status},${error},${timestamp}`;
  });
  
  const csvContent = header + rows.join('\n');
  fs.writeFileSync(outputPath, csvContent, 'utf-8');
  console.log(`\n✅ Results written to ${outputPath}`);
}

// Main batch processing function
async function processBatch() {
  console.log('🚀 Starting batch processing...\n');
  
  // Check if input file exists
  if (!fs.existsSync(INPUT_CSV)) {
    console.error(`❌ Input file not found: ${INPUT_CSV}`);
    console.log('Please create a CSV file with emails (one per line)');
    process.exit(1);
  }
  
  // Parse emails from CSV
  const emails = parseCSV(INPUT_CSV);
  
  if (emails.length === 0) {
    console.error('❌ No emails found in CSV file');
    process.exit(1);
  }
  
  console.log(`📧 Found ${emails.length} emails to process\n`);
  
  // Check if server is running
  try {
    const healthCheck = await new Promise((resolve, reject) => {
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
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            reject(e);
          }
        });
      });
      req.on('error', reject);
      req.setTimeout(5000, () => reject(new Error('Timeout')));
      req.end();
    });
    
    if (!healthCheck.logged_in) {
      console.log('⚠️  Server is not logged in. Please call /login endpoint first.');
      console.log(`   Run: curl ${API_URL}/login\n`);
    }
  } catch (error) {
    console.error(`❌ Cannot connect to server at ${API_URL}`);
    console.error('   Make sure the server is running!\n');
    process.exit(1);
  }
  
  // Process emails one by one
  const results = [];
  let successCount = 0;
  let failCount = 0;
  
  for (let i = 0; i < emails.length; i++) {
    const email = emails[i];
    const progress = `[${i + 1}/${emails.length}]`;
    
    console.log(`${progress} Processing: ${email}`);
    
    try {
      const result = await processEmail(email);
      results.push(result);
      
      if (result.success) {
        successCount++;
        console.log(`   ✅ Found: ${result.linkedin_url}`);
      } else {
        failCount++;
        console.log(`   ❌ ${result.error || 'Not found'}`);
      }
      
      // Save progress after each email (in case of interruption)
      if ((i + 1) % 10 === 0 || i === emails.length - 1) {
        writeResultsToCSV(results, OUTPUT_CSV);
        console.log(`   💾 Progress saved (${i + 1}/${emails.length} completed)\n`);
      }
      
      // Delay between requests (except for last one)
      if (i < emails.length - 1) {
        await new Promise(resolve => setTimeout(resolve, DELAY_BETWEEN_REQUESTS));
      }
    } catch (error) {
      failCount++;
      console.log(`   ❌ Error: ${error.message}`);
      results.push({
        email,
        success: false,
        linkedin_url: null,
        error: error.message,
        timestamp: new Date().toISOString()
      });
      
      // Save progress even on error
      writeResultsToCSV(results, OUTPUT_CSV);
    }
  }
  
  // Final summary
  console.log('\n' + '='.repeat(50));
  console.log('📊 BATCH PROCESSING COMPLETE');
  console.log('='.repeat(50));
  console.log(`Total emails: ${emails.length}`);
  console.log(`✅ Success: ${successCount}`);
  console.log(`❌ Failed: ${failCount}`);
  console.log(`📁 Results saved to: ${OUTPUT_CSV}`);
  console.log('='.repeat(50) + '\n');
}

// Run the batch processor
if (require.main === module) {
  processBatch().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

module.exports = { processBatch, processEmail, parseCSV, writeResultsToCSV };

