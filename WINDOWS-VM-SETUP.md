# Windows Azure VM Setup Guide

## ⚠️ CRITICAL REQUIREMENTS

### ✅ MUST HAVE:
- **Windows Server with Desktop Experience** (GUI)
- **NOT Windows Server Core** (no GUI)
- **RDP enabled** (port 3389)
- **Visible desktop** - you must be able to see the browser window

## Step-by-Step: Create Windows VM

### 1. Create VM in Azure Portal
- **Image**: Windows Server 2022 Datacenter **Azure Edition - x64 Gen2**
  - OR: Windows Server 2019 Datacenter **with Desktop Experience**
  - ⚠️ **DO NOT** choose "Core" version (no GUI)
  
### 2. VM Size
- Minimum: **Standard_B2s** (2 vCPU, 4 GB RAM)
- Recommended: **Standard_B4ms** (4 vCPU, 16 GB RAM) for better performance

### 3. Networking - REQUIRED PORTS
- **Port 3389 (RDP)** - Allow from Any → Required to connect and see desktop
- **Port 3000 (API)** - Allow from Any → For API access
- **Port 22 (SSH)** - Optional (not needed for Windows)

### 4. Authentication
- Choose: **Password** or **SSH public key**
- If password: Create strong password
- Save credentials securely!

### 5. After VM Creation

#### Enable RDP (if not auto-enabled):
1. Go to VM → Networking
2. Add inbound rule:
   - **Name**: `Allow-RDP`
   - **Port**: `3389`
   - **Protocol**: `TCP`
   - **Source**: `Any` (or your IP for security)
   - **Action**: `Allow`
   - **Priority**: `1000`

#### Connect via RDP:
1. Get Public IP from VM overview
2. On Windows: Use Remote Desktop Connection
3. On Mac: Use Microsoft Remote Desktop app
4. Connect with username/password

## Installation Steps (After RDP Connection)

### 1. Install Node.js
```powershell
# Download Node.js 18+ LTS from nodejs.org
# Or use Chocolatey:
choco install nodejs -y
```

### 2. Install Git
```powershell
# Download from git-scm.com
# Or use Chocolatey:
choco install git -y
```

### 3. Clone Repository
```powershell
cd C:\Users\YourUsername
git clone https://github.com/txlcodes/linkedin-scraper.git
cd linkedin-scraper
```

### 4. Install Dependencies
```powershell
npm install
npx playwright install chromium
```

### 5. Start Server
```powershell
npm start
```

### 6. Login
- Open browser in RDP session
- Go to: `http://localhost:3000/login`
- **You will see the browser window** (this is why we need GUI!)
- Login to Outlook manually
- Browser stays open and processes emails

## Verification Checklist

- [ ] Windows Server with Desktop Experience (GUI)
- [ ] RDP port 3389 open
- [ ] API port 3000 open
- [ ] Can connect via RDP
- [ ] Can see desktop in RDP session
- [ ] Node.js installed
- [ ] Server running
- [ ] Browser opens visibly when calling /login
- [ ] Can login manually in browser

## Why GUI is Required

Our scraper uses:
- `headless: false` - browser must be visible
- Manual login - you must see and interact with browser
- Outlook web interface - requires visible browser

**Without GUI = Won't Work!**

