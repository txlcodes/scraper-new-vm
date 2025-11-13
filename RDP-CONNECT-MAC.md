# How to Connect to Windows VM via RDP on Mac

## Step 1: Install Microsoft Remote Desktop

1. Open **App Store** on your Mac
2. Search for: **"Microsoft Remote Desktop"**
3. Click **"Get"** or **"Install"**
4. Wait for installation to complete

## Step 2: Open Microsoft Remote Desktop

1. Open **Microsoft Remote Desktop** app (from Applications or Spotlight)
2. You'll see the main screen

## Step 3: Add the VM Connection

1. Click the **"+"** button (top left) or **"Add PC"**
2. A dropdown menu appears - select **"Add PC"**

## Step 4: Enter Connection Details

A form will appear. Fill in:

### PC name:
- Enter: `20.197.42.233`
- This is your VM's Public IP address

### User account:
- Click the dropdown next to "User account"
- Select **"Add User Account"**
- Enter:
  - **User name**: `azureuser`
  - **Password**: (enter the password you created when setting up the VM)
- Click **"Add"**

### Optional Settings:
- **Friendly name**: `LinkedIn Scraper VM` (optional, for your reference)
- Leave other settings as default

## Step 5: Save and Connect

1. Click **"Add"** button (bottom right)
2. You'll see your VM in the list
3. **Double-click** on the VM name to connect
4. OR click the VM and then click **"Connect"** button

## Step 6: Accept Security Certificate (First Time)

1. A security warning may appear
2. Click **"Continue"** or **"Accept"**
3. This is normal for first connection

## Step 7: You're Connected!

1. You should see the **Windows Server desktop**
2. You can now see and interact with the Windows VM
3. The browser will be visible here when we start the scraper!

## Troubleshooting

### Can't connect?
- Check that the VM is **Running** (not Stopped) in Azure portal
- Verify Public IP: `20.197.42.233`
- Make sure RDP port 3389 is open (we already did this)

### Connection times out?
- Go to Azure portal → VM → Check status is "Running"
- Try restarting the VM if needed

### Wrong password?
- Make sure you're using the password you created during VM setup
- Username should be: `azureuser`

## Next Steps After Connecting

Once you see the Windows desktop:
1. Open **Command Prompt** or **PowerShell**
2. We'll install Node.js
3. Clone the repository
4. Start the scraper

