# Run Scraper as Windows Service (Keeps Running After RDP Closes)

## Problem
When you close RDP, the Command Prompt closes and the server stops. We need to run it as a Windows service.

## Solution: Use PM2 (Process Manager)

### Step 1: Install PM2 globally
In Command Prompt (via RDP):
```cmd
npm install -g pm2
```

### Step 2: Start server with PM2
```cmd
cd C:\Users\azureuser\scraper-new-vm
pm2 start server.js --name linkedin-scraper
```

### Step 3: Save PM2 configuration
```cmd
pm2 save
pm2 startup
```
This will show a command - copy and run it (it sets up auto-start)

### Step 4: Verify it's running
```cmd
pm2 list
pm2 logs linkedin-scraper
```

### Step 5: Test from your Mac
```bash
curl http://20.197.42.233:3000/health
```

### Step 6: Close RDP
- Close Windows App
- Server should keep running!

## PM2 Commands

- **View status**: `pm2 list`
- **View logs**: `pm2 logs linkedin-scraper`
- **Restart**: `pm2 restart linkedin-scraper`
- **Stop**: `pm2 stop linkedin-scraper`
- **Delete**: `pm2 delete linkedin-scraper`

## Alternative: Use NSSM (Windows Service Manager)

If PM2 doesn't work, we can use NSSM to create a proper Windows service.

