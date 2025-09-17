# PowerShell script to configure IIS for a Next.js application
# Run this as Administrator

# Check if running as administrator
$currentPrincipal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $currentPrincipal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Warning "Please run this script as Administrator"
    exit
}

# Function to check if a Windows feature is installed
function Test-WindowsFeature {
    param (
        [string]$FeatureName
    )
    
    $feature = Get-WindowsOptionalFeature -Online | Where-Object { $_.FeatureName -eq $FeatureName }
    return $feature.State -eq "Enabled"
}

# Install IIS if not already installed
if (-not (Test-WindowsFeature -FeatureName "IIS-WebServerRole")) {
    Write-Host "Installing IIS..." -ForegroundColor Yellow
    Enable-WindowsOptionalFeature -Online -FeatureName IIS-WebServerRole -All -NoRestart
} else {
    Write-Host "IIS is already installed" -ForegroundColor Green
}

# Check if URL Rewrite module is available
$rewriteModule = Get-WebGlobalModule -Name "RewriteModule" -ErrorAction SilentlyContinue
if ($null -eq $rewriteModule) {
    Write-Host "URL Rewrite Module is not installed." -ForegroundColor Yellow
    Write-Host "Please download and install it from: https://www.iis.net/downloads/microsoft/url-rewrite" -ForegroundColor Yellow
}

# Get the deployment path
$defaultPath = Join-Path -Path (Get-Location) -ChildPath "iis-deployment"
$deploymentPath = Read-Host "Enter the full path to your deployment folder (or press Enter to use $defaultPath)"
if ([string]::IsNullOrWhiteSpace($deploymentPath)) {
    $deploymentPath = $defaultPath
}

# Check if the path exists
if (-not (Test-Path $deploymentPath)) {
    Write-Warning "The path $deploymentPath does not exist. Please run the iis-deploy.bat script first."
    exit
}

# Create Application Pool
$appPoolName = "NextJSAppPool"
if (-not (Get-IISAppPool -Name $appPoolName -ErrorAction SilentlyContinue)) {
    Write-Host "Creating Application Pool $appPoolName..." -ForegroundColor Yellow
    New-WebAppPool -Name $appPoolName -Force
    Set-ItemProperty -Path "IIS:\AppPools\$appPoolName" -Name "managedRuntimeVersion" -Value ""
} else {
    Write-Host "Application Pool $appPoolName already exists" -ForegroundColor Green
}

# Ask for website name and port
$siteName = Read-Host "Enter website name (or press Enter to use 'QuizApp')"
if ([string]::IsNullOrWhiteSpace($siteName)) {
    $siteName = "QuizApp"
}

$port = Read-Host "Enter port number (or press Enter to use 8080)"
if ([string]::IsNullOrWhiteSpace($port)) {
    $port = 8080
}

# Check if website already exists
$siteExists = Get-Website -Name $siteName -ErrorAction SilentlyContinue
if ($null -eq $siteExists) {
    # Create new website
    Write-Host "Creating website $siteName on port $port..." -ForegroundColor Yellow
    New-Website -Name $siteName -PhysicalPath $deploymentPath -Port $port -ApplicationPool $appPoolName -Force
} else {
    # Update existing website
    Write-Host "Website $siteName already exists, updating settings..." -ForegroundColor Yellow
    Set-ItemProperty -Path "IIS:\Sites\$siteName" -Name "physicalPath" -Value $deploymentPath
    Set-ItemProperty -Path "IIS:\Sites\$siteName" -Name "applicationPool" -Value $appPoolName
    
    # Update bindings if needed
    $bindings = Get-WebBinding -Name $siteName
    $hasPort = $false
    foreach ($binding in $bindings) {
        if ($binding.bindingInformation -match ":$port:") {
            $hasPort = $true
            break
        }
    }
    
    if (-not $hasPort) {
        New-WebBinding -Name $siteName -Protocol "http" -Port $port
    }
}

# Set folder permissions
Write-Host "Setting folder permissions..." -ForegroundColor Yellow
$acl = Get-Acl $deploymentPath
$accessRule = New-Object System.Security.AccessControl.FileSystemAccessRule("IIS_IUSRS", "ReadAndExecute", "ContainerInherit,ObjectInherit", "None", "Allow")
$acl.SetAccessRule($accessRule)
Set-Acl $deploymentPath $acl

Write-Host "IIS configuration complete!" -ForegroundColor Green
Write-Host "Your Next.js application should be accessible at http://localhost:$port" -ForegroundColor Green
Write-Host "Remember to run the start-app.bat script inside the deployment folder to start the Node.js server" -ForegroundColor Yellow

# Open the site in browser
$openBrowser = Read-Host "Would you like to open the site in your browser? (y/n)"
if ($openBrowser -eq "y") {
    Start-Process "http://localhost:$port"
} 