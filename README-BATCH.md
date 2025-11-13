# Batch Email Processing

This script processes multiple emails from a CSV file and finds their LinkedIn profiles.

## Usage

1. **Create a CSV file** with emails (one per line):
   ```
   Email
   email1@example.com
   email2@example.com
   email3@example.com
   ```

2. **Make sure the server is running and logged in**:
   ```bash
   npm start
   # In another terminal:
   curl http://localhost:3000/login
   ```

3. **Run the batch processor**:
   ```bash
   npm run batch
   ```

   Or with custom files:
   ```bash
   INPUT_CSV=my-emails.csv OUTPUT_CSV=my-results.csv npm run batch
   ```

   Or with custom API URL (for remote server):
   ```bash
   API_URL=http://your-vm-ip:3000 npm run batch
   ```

## Configuration

Environment variables:
- `INPUT_CSV` - Input CSV file path (default: `emails.csv`)
- `OUTPUT_CSV` - Output CSV file path (default: `results.csv`)
- `API_URL` - API server URL (default: `http://localhost:3000`)

## Output Format

The results CSV will have the following columns:
- Email
- LinkedIn URL
- Status (Success/Failed)
- Error (if any)
- Timestamp

## Features

- ✅ Processes emails one by one with delays
- ✅ Saves progress every 10 emails (resume-friendly)
- ✅ Handles errors gracefully
- ✅ Shows progress and statistics
- ✅ Creates CSV with headers automatically

