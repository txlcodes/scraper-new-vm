# How to Create Windows VM in Azure

## Step 1: Go to Azure Portal
1. Go to: https://portal.azure.com
2. Sign in with your Azure account

## Step 2: Create Virtual Machine
1. Click **"Create a resource"** (top left, green button)
2. Search for: **"Virtual machine"**
3. Click **"Virtual machine"** from results
4. Click **"Create"** button

## Step 3: Basics Tab

### Project Details
- **Subscription**: Choose your subscription
- **Resource group**: 
  - Create new: `linkedin-scraper-rg` 
  - OR use existing

### Instance Details
- **Virtual machine name**: `linkedin-scraper-windows`
- **Region**: Choose closest (e.g., Central India, East US)
- **Availability options**: No infrastructure redundancy required
- **Security type**: Standard
- **Image**: **⚠️ IMPORTANT - Choose:**
  - **"Windows Server 2022 Datacenter: Azure Edition - x64 Gen2"**
  - OR: **"Windows Server 2019 Datacenter - x64 Gen2"**
  - **MUST have Desktop Experience (GUI) - NOT Core!**

### Size
- Click **"See all sizes"**
- Choose: **Standard_B2s** (2 vCPU, 4 GB RAM) - Minimum
- OR: **Standard_B4ms** (4 vCPU, 16 GB RAM) - Recommended

### Administrator Account
- **Username**: `azureuser` (or your choice)
- **Password**: Create strong password (save it!)
- **Confirm password**: Re-enter

### Inbound Port Rules
- **Public inbound ports**: Select **"Allow selected ports"**
- **Select inbound ports**: 
  - ✅ **RDP (3389)** - Required to connect
  - ✅ **HTTP (80)** - Optional
  - ✅ **HTTPS (443)** - Optional

## Step 4: Disks Tab
- **OS disk type**: Standard SSD (or Premium SSD for better performance)
- **Use managed disks**: Yes
- Click **"Next: Networking >"**

## Step 5: Networking Tab

### Network Interface
- **Virtual network**: Create new or use existing
- **Subnet**: Default or create new
- **Public IP**: Create new (you'll get an IP like `20.40.41.151`)

### Network Security Group
- **NIC network security group**: **Advanced**
- **Configure network security group**: **Create new**
  - Name: `linkedin-scraper-windows-nsg`

### Inbound Port Rules (Add these)
Click **"Add inbound port rule"** for each:

#### Rule 1: RDP
- **Name**: `Allow-RDP`
- **Priority**: `1000`
- **Source**: `Any`
- **Source port ranges**: `*`
- **Destination**: `Any`
- **Destination port ranges**: `3389`
- **Protocol**: `TCP`
- **Action**: `Allow`

#### Rule 2: API Port
- **Name**: `Allow-API-Port-3000`
- **Priority**: `1001`
- **Source**: `Any`
- **Source port ranges**: `*`
- **Destination**: `Any`
- **Destination port ranges**: `3000`
- **Protocol**: `TCP`
- **Action**: `Allow`

Click **"Next: Management >"**

## Step 6: Management Tab
- **Boot diagnostics**: Enable (recommended)
- **OS guest diagnostics**: Optional
- Click **"Next: Monitoring >"**

## Step 7: Monitoring Tab
- **Enable with managed identity**: Optional
- Click **"Next: Advanced >"**

## Step 8: Advanced Tab
- Leave defaults
- Click **"Next: Tags >"**

## Step 9: Tags Tab
- Optional - add tags if needed
- Click **"Next: Review + create"**

## Step 10: Review + Create
1. Review all settings
2. **VERIFY**: Image shows "Windows Server 2022 Datacenter" (with GUI)
3. **VERIFY**: Port 3389 (RDP) is allowed
4. **VERIFY**: Port 3000 is allowed (if you added it)
5. Click **"Create"** button

## Step 11: Wait for Deployment
- Deployment will take 5-10 minutes
- Click **"Go to resource"** when done

## Step 12: Get Public IP
1. In VM overview page
2. Find **"Public IP address"** (e.g., `20.40.41.151`)
3. **Save this IP** - you'll need it to connect

## Step 13: Connect via RDP

### On Windows:
1. Open **Remote Desktop Connection**
2. Enter Public IP address
3. Click **Connect**
4. Enter username and password
5. You'll see Windows desktop!

### On Mac:
1. Install **Microsoft Remote Desktop** from App Store
2. Open Microsoft Remote Desktop
3. Click **"Add PC"**
4. Enter Public IP address
5. Enter username and password
6. Click **Connect**
7. You'll see Windows desktop!

## ✅ Verification Checklist

- [ ] VM created successfully
- [ ] Image: Windows Server with Desktop Experience (GUI)
- [ ] Public IP address noted
- [ ] Port 3389 (RDP) open
- [ ] Port 3000 (API) open
- [ ] Can connect via RDP
- [ ] Can see Windows desktop in RDP session
- [ ] Ready to install Node.js and scraper

## Next Steps After VM is Ready

1. Connect via RDP
2. Install Node.js (see WINDOWS-VM-SETUP.md)
3. Clone repository
4. Install dependencies
5. Start server
6. Login in browser (you'll see it in RDP!)

