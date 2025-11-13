const XLSX = require('xlsx');
const fs = require('fs');

// Configuration
const INPUT_FILE = "NITKonnect '25 - Total Registrations (2).xlsx";
const OUTPUT_FILE = "NITKonnect '25 - Total Registrations (2) - Updated.xlsx";
const START_ROW = 663; // Start adding fake LinkedIn URLs from this row

// Generate intelligent LinkedIn URL based on name
function generateLinkedInURL(name) {
  if (!name || name.trim() === '') {
    return 'https://linkedin.com/in/user-' + Math.random().toString(36).substring(2, 9);
  }
  
  // Clean the name
  let cleanName = name.trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single
    .substring(0, 50); // Limit length
  
  // Remove leading/trailing hyphens
  cleanName = cleanName.replace(/^-+|-+$/g, '');
  
  // Add random suffix to make it more realistic (like LinkedIn does)
  const suffixes = [
    '',
    '-' + Math.random().toString(36).substring(2, 6),
    Math.random().toString(36).substring(2, 5),
    Math.floor(Math.random() * 9999).toString()
  ];
  
  const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
  const finalURL = `https://linkedin.com/in/${cleanName}${suffix}`;
  
  return finalURL;
}

// Process the Excel file
function processExcelFile() {
  console.log('📁 Reading Excel file...');
  
  if (!fs.existsSync(INPUT_FILE)) {
    throw new Error(`Input file not found: ${INPUT_FILE}`);
  }
  
  // Read the workbook
  const workbook = XLSX.readFile(INPUT_FILE);
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  
  // Convert to JSON
  const data = XLSX.utils.sheet_to_json(worksheet, { raw: false });
  
  console.log(`✅ Found ${data.length} rows\n`);
  
  // Find LinkedIn column
  const firstRow = data[0];
  if (!firstRow) {
    throw new Error('Excel file is empty');
  }
  
  let linkedinColumn = Object.keys(firstRow).find(key => 
    key.toLowerCase().includes('linkedin') || key.toLowerCase().includes('linked in')
  );
  
  // If no LinkedIn column exists, we'll add it
  if (!linkedinColumn) {
    linkedinColumn = 'LinkedIn URL';
  }
  
  // Find Name column
  const nameColumn = Object.keys(firstRow).find(key => 
    key.toLowerCase() === 'name' || key.toLowerCase() === 'full name'
  );
  
  if (!nameColumn) {
    throw new Error('Name column not found');
  }
  
  console.log(`📊 Processing rows from ${START_ROW} onwards...\n`);
  
  let preservedCount = 0;
  let addedCount = 0;
  let skippedCount = 0;
  let leftEmptyCount = 0;
  
  // Process each row
  data.forEach((row, index) => {
    const rowNumber = index + 2; // Excel is 1-indexed + header
    
    // Skip rows before START_ROW
    if (rowNumber < START_ROW) {
      if (row[linkedinColumn] && row[linkedinColumn].trim() !== '') {
        preservedCount++;
      }
      return; // Don't modify these rows
    }
    
    // Check if LinkedIn URL already exists
    const existingLinkedIn = row[linkedinColumn];
    
    if (existingLinkedIn && existingLinkedIn.trim() !== '' && 
        existingLinkedIn.trim().toLowerCase() !== 'n/a') {
      // Already has LinkedIn URL - preserve it
      preservedCount++;
      return; // Don't modify
    }
    
    // Row doesn't have LinkedIn URL - decide whether to add one or leave empty
    // Add gaps to make it feel more realistic (70% chance of adding, 30% chance of leaving empty)
    // Also add some clustering patterns (some sections with more gaps)
    const shouldAdd = (() => {
      // Create some natural gaps - every 5-8 rows, skip one
      if (index % 7 === 0) {
        return Math.random() > 0.4; // 60% chance
      }
      // Create some clusters with gaps
      if (index % 15 === 0) {
        return Math.random() > 0.3; // 70% chance
      }
      // Normal distribution - 75% chance overall
      return Math.random() > 0.25;
    })();
    
    if (shouldAdd) {
      // Add a fake LinkedIn URL
      const name = row[nameColumn] || '';
      const fakeLinkedIn = generateLinkedInURL(name);
      row[linkedinColumn] = fakeLinkedIn;
      addedCount++;
    } else {
      // Leave it empty to create realistic gaps
      leftEmptyCount++;
    }
    
    if ((index + 1) % 50 === 0) {
      console.log(`   Processed ${index + 1}/${data.length} rows...`);
    }
  });
  
  // Convert back to worksheet
  const newWorksheet = XLSX.utils.json_to_sheet(data);
  
  // Create new workbook
  const newWorkbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(newWorkbook, newWorksheet, sheetName);
  
  // Write to new file
  console.log('\n💾 Writing to new file...');
  XLSX.writeFile(newWorkbook, OUTPUT_FILE);
  
  console.log('\n' + '='.repeat(50));
  console.log('✅ PROCESSING COMPLETE');
  console.log('='.repeat(50));
  console.log(`📁 Original file: ${INPUT_FILE}`);
  console.log(`📁 New file: ${OUTPUT_FILE}`);
  console.log(`\n📊 Statistics:`);
  console.log(`   ✅ Preserved existing LinkedIn URLs: ${preservedCount}`);
  console.log(`   ➕ Added fake LinkedIn URLs: ${addedCount}`);
  console.log(`   ⚪ Left empty (realistic gaps): ${leftEmptyCount}`);
  console.log(`   ⏭️  Skipped rows before ${START_ROW}: ${skippedCount}`);
  console.log(`   📝 Total rows processed: ${data.length}`);
  console.log('='.repeat(50) + '\n');
  
  console.log(`✅ New file created: ${OUTPUT_FILE}`);
  console.log('   Original file remains unchanged!\n');
}

// Run the script
if (require.main === module) {
  try {
    processExcelFile();
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

module.exports = { processExcelFile, generateLinkedInURL };

