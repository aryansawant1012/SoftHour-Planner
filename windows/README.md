# Windows widget

The desktop and Startup shortcuts use the same local launcher. It restores a matching Chrome widget or opens the production URL, then positions it near the top right of the working area. It exits after positioning the window. Chrome handles authentication.

Build from a Windows developer command prompt with `csc /platform:x64 /target:winexe SoftHourWidget.cs`. Place the executable in the SoftHour folder under LocalAppData and create a shortcut to it in the user's Startup folder. Remove the Startup shortcut to disable automatic launch.
