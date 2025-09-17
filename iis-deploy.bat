@echo off
echo Creating IIS deployment folder...

REM Create deployment folder
mkdir "iis-deployment" 2>nul

REM Build the Next.js application (requires Node.js)
call npm run build

REM Copy necessary files to deployment folder
echo Copying .next folder...
xcopy /E /I /Y ".next" "iis-deployment\.next"

echo Copying public folder if it exists...
if exist "public" (
    xcopy /E /I /Y "public" "iis-deployment\public"
)

echo Copying package.json...
copy "package.json" "iis-deployment\package.json"

echo Copying web.config...
copy "web.config" "iis-deployment\web.config"

echo Copying next.config.mjs...
copy "next.config.mjs" "iis-deployment\next.config.mjs"

REM Create a starter script for PM2
echo Creating startup script...
(
echo @echo off
echo REM Install dependencies
echo call npm install --production
echo.
echo REM Install PM2 globally
echo call npm install -g pm2
echo.
echo REM Start the application with PM2
echo call pm2 start npm --name "quiz-app" -- start
echo.
echo REM Set PM2 to start on boot
echo call pm2 startup
echo.
echo REM Save the PM2 process list
echo call pm2 save
echo.
echo echo Your Next.js application is now running with PM2!
echo echo To check the status, run: pm2 status
echo echo To view logs, run: pm2 logs
echo.
echo pause
) > "iis-deployment\start-app.bat"

REM Create a readme file with instructions
echo Creating instructions file...
(
echo # Next.js IIS Deployment
echo.
echo This folder contains a deployment-ready version of your Next.js application for IIS.
echo.
echo ## Setup Instructions:
echo.
echo 1. Copy this entire folder to your server (e.g., C:\inetpub\wwwroot\quiz-app)
echo.
echo 2. Install Node.js on the server if not already installed
echo.
echo 3. Run the 'start-app.bat' script as administrator to:
echo    - Install dependencies
echo    - Set up PM2 for process management
echo    - Start your application
echo.
echo 4. Configure IIS:
echo    - Open IIS Manager
echo    - Create a new Application Pool:
echo      * Name: NextJSAppPool
echo      * .NET CLR version: No Managed Code
echo    - Create a new Website or Application:
echo      * Set the physical path to this folder
echo      * Set the Application Pool to NextJSAppPool
echo.
echo 5. Make sure URL Rewrite Module is installed in IIS
echo.
echo 6. Set proper folder permissions:
echo    - Give IIS_IUSRS group Read & Execute permissions to this folder
echo.
echo Your application should now be accessible through IIS!
) > "iis-deployment\README.txt"

echo Deployment folder created successfully at "iis-deployment"
echo Point your IIS server to this folder after copying it to your server.
echo See the README.txt file for detailed instructions.

pause 