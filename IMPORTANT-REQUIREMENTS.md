# ⚠️ CRITICAL REQUIREMENTS - READ FIRST

## Browser Requirements

### ✅ REQUIRED:
- **Browser window MUST be visible** (`headless: false`)
- **Chromium MUST open** - you must see the browser window
- **Manual login required** - you need to see and interact with the browser

### ❌ DOES NOT WORK:
- `headless: true` - **WILL NOT WORK**
- No visible browser window - **WILL NOT WORK**
- Virtual display only (Xvfb) without visible access - **WILL NOT WORK**

## Why?
Our scraper interacts with Outlook web interface which requires:
- Visible browser window
- User interaction for login
- Real display (not just virtual)

## Deployment Options

### ✅ Option 1: Windows VM with GUI (REQUIRED)
- **MUST BE**: Windows Server with Desktop Experience
- **NOT**: Windows Server Core (no GUI - won't work!)
- **Image to choose**: "Windows Server 2022 Datacenter Azure Edition" or "Windows Server 2019 Datacenter"
- **MUST have**: Desktop Experience (GUI)
- RDP in to see desktop
- Browser opens visibly in RDP session
- Manual login works
- **THIS IS THE ONLY RELIABLE OPTION**

### ❌ Option 2: Linux VM
- **DOES NOT WORK** for manual login
- No GUI = can't see browser
- Can't login manually
- **DON'T USE FOR THIS SCRAPER**

### ⚠️ Option 3: Linux VM + Saved Session
- Might work if you upload `auth.json` from local login
- But browser still needs to be "visible" (even if virtual)
- **UNRELIABLE - NOT RECOMMENDED**

## Summary
**ONLY USE WINDOWS VM WITH GUI FOR THIS SCRAPER**

