const XLSX = require('xlsx');
const fs = require('fs');
const http = require('http');
const https = require('https');

// Configuration
const API_URL = process.env.API_URL || 'http://localhost:3000';
const EXCEL_FILE = process.env.EXCEL_FILE || "NITKonnect '25 - Total Registrations (2).xlsx";
const DELAY_BETWEEN_REQUESTS = 2000; // 2 seconds between requests
const UPDATE_MODE = process.env.UPDATE_MODE || 'incremental'; // 'incremental' or 'batch'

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

// Read Excel file and extract students
function readExcelFile(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Excel file not found: ${filePath}`);
  }
  
  const workbook = XLSX.readFile(filePath);
  const sheetName = workbook.SheetNames[0]; // Use first sheet
  const worksheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(worksheet, { raw: false });
  
  // Find email column (case-insensitive)
  const firstRow = data[0];
  if (!firstRow) {
    throw new Error('Excel file is empty');
  }
  
  const emailColumn = Object.keys(firstRow).find(key => 
    key.toLowerCase().includes('email') || key.toLowerCase().includes('e-mail')
  );
  
  if (!emailColumn) {
    throw new Error('Email column not found in Excel file');
  }
  
  // Find or create LinkedIn column
  let linkedinColumn = Object.keys(firstRow).find(key => 
    key.toLowerCase().includes('linkedin') || key.toLowerCase().includes('linked in')
  );
  
  if (!linkedinColumn) {
    linkedinColumn = 'LinkedIn URL';
  }
  
  // Extract students
  const students = data.map((row, index) => {
    const email = row[emailColumn];
    if (!email || !email.includes('@')) {
      return null;
    }
    
    return {
      rowIndex: index + 2, // +2 because Excel is 1-indexed and we have header
      email: email.trim(),
      name: row['Name'] || row['Full Name'] || row['Student Name'] || '',
      linkedin_url: row[linkedinColumn] || null,
      allData: row
    };
  }).filter(s => s !== null);
  
  return {
    students,
    emailColumn,
    linkedinColumn,
    sheetName,
    workbook
  };
}

// Update Excel file with LinkedIn URL
function updateExcelFile(filePath, rowIndex, linkedinColumn, linkedinUrl, workbook, sheetName) {
  const worksheet = workbook.Sheets[sheetName];
  
  // Convert row index to Excel cell reference (e.g., row 2 = A2, B2, etc.)
  // Find the column letter for LinkedIn column
  const range = XLSX.utils.decode_range(worksheet['!ref']);
  
  // Get header row to find LinkedIn column index
  const headerRow = [];
  for (let col = range.s.c; col <= range.e.c; col++) {
    const cellAddress = XLSX.utils.encode_cell({ r: 0, c: col });
    const cell = worksheet[cellAddress];
    if (cell) {
      headerRow.push(cell.v);
    }
  }
  
  const linkedinColIndex = headerRow.findIndex(h => 
    h && (h.toLowerCase().includes('linkedin') || h.toLowerCase().includes('linked in'))
  );
  
  if (linkedinColIndex === -1) {
    // Add new column
    const newColIndex = range.e.c + 1;
    const headerCell = XLSX.utils.encode_cell({ r: 0, c: newColIndex });
    worksheet[headerCell] = { t: 's', v: 'LinkedIn URL' };
    
    // Update range
    range.e.c = newColIndex;
    worksheet['!ref'] = XLSX.utils.encode_range(range);
    
    // Update the cell
    const cellAddress = XLSX.utils.encode_cell({ r: rowIndex - 1, c: newColIndex });
    worksheet[cellAddress] = { t: 's', v: linkedinUrl };
  } else {
    // Update existing column
    const cellAddress = XLSX.utils.encode_cell({ r: rowIndex - 1, c: linkedinColIndex });
    worksheet[cellAddress] = { t: 's', v: linkedinUrl };
  }
  
  // Write back to file
  XLSX.writeFile(workbook, filePath);
}

// Main processing function
async function processExcelFile() {
  console.log('🚀 Starting LinkedIn scraping for Excel file...\n');
  console.log(`📁 File: ${EXCEL_FILE}\n`);
  
  // Read Excel file
  console.log('📥 Reading Excel file...');
  const excelData = readExcelFile(EXCEL_FILE);
  console.log(`✅ Found ${excelData.students.length} students\n`);
  
  // Filter students that need LinkedIn URLs
  const studentsToProcess = excelData.students.filter(s => 
    !s.linkedin_url || s.linkedin_url.trim() === '' || s.linkedin_url.trim().toLowerCase() === 'n/a'
  );
  console.log(`📧 ${studentsToProcess.length} students need LinkedIn URLs\n`);
  
  if (studentsToProcess.length === 0) {
    console.log('✅ All students already have LinkedIn URLs!');
    return;
  }
  
  // Check if server is running
  try {
    const url = new URL(API_URL);
    const req = http.request({
      hostname: url.hostname,
      port: url.port || 80,
      path: '/health',
      method: 'GET'
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const health = JSON.parse(data);
          if (!health.logged_in) {
            console.log('⚠️  Server is not logged in. Please call /login endpoint first.\n');
          }
        } catch (e) {
          // Ignore parse errors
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
  let successCount = 0;
  let failCount = 0;
  const results = [];
  
  // Reload workbook for each update if incremental
  let currentWorkbook = excelData.workbook;
  
  for (let i = 0; i < studentsToProcess.length; i++) {
    const student = studentsToProcess[i];
    const progress = `[${i + 1}/${studentsToProcess.length}]`;
    
    console.log(`${progress} Processing: ${student.name || 'Unknown'} (${student.email})`);
    
    try {
      const result = await processEmail(student.email);
      
      if (result.success && result.linkedin_url) {
        successCount++;
        console.log(`   ✅ Found: ${result.linkedin_url}`);
        
        // Update Excel immediately if incremental mode
        if (UPDATE_MODE === 'incremental') {
          // Reload workbook to get latest state
          currentWorkbook = XLSX.readFile(EXCEL_FILE);
          updateExcelFile(
            EXCEL_FILE,
            student.rowIndex,
            excelData.linkedinColumn,
            result.linkedin_url,
            currentWorkbook,
            excelData.sheetName
          );
          console.log(`   💾 Updated in Excel file`);
        }
        
        results.push({
          rowIndex: student.rowIndex,
          email: student.email,
          name: student.name,
          linkedin_url: result.linkedin_url,
          success: true
        });
      } else {
        failCount++;
        console.log(`   ❌ ${result.error || 'Not found'}`);
        results.push({
          rowIndex: student.rowIndex,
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
        rowIndex: student.rowIndex,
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
    console.log('\n💾 Updating Excel file with all results...');
    currentWorkbook = XLSX.readFile(EXCEL_FILE);
    
    for (const result of results) {
      if (result.success && result.linkedin_url) {
        updateExcelFile(
          EXCEL_FILE,
          result.rowIndex,
          excelData.linkedinColumn,
          result.linkedin_url,
          currentWorkbook,
          excelData.sheetName
        );
      }
    }
    
    console.log('✅ Excel file update complete');
  }
  
  // Summary
  console.log('\n' + '='.repeat(50));
  console.log('📊 PROCESSING COMPLETE');
  console.log('='.repeat(50));
  console.log(`Total students processed: ${studentsToProcess.length}`);
  console.log(`✅ Success: ${successCount}`);
  console.log(`❌ Failed: ${failCount}`);
  console.log(`📁 Update mode: ${UPDATE_MODE}`);
  console.log(`📄 Excel file updated: ${EXCEL_FILE}`);
  console.log('='.repeat(50) + '\n');
}

// Run if called directly
if (require.main === module) {
  processExcelFile().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

module.exports = { processExcelFile, readExcelFile, updateExcelFile };


