@echo off
setlocal EnableExtensions EnableDelayedExpansion

set "WRAPPER_DIR=%~dp0.mvn\wrapper"
set "WRAPPER_JAR=%WRAPPER_DIR%\maven-wrapper.jar"
set "WRAPPER_PROPERTIES=%WRAPPER_DIR%\maven-wrapper.properties"
set "MAVEN_PROJECTBASEDIR=%~dp0"
set "MAVEN_PROJECTBASEDIR=%MAVEN_PROJECTBASEDIR:~0,-1%"

if not defined MAVEN_PROJECTBASEDIR (
  echo Unable to determine the Maven project base directory.
  exit /b 1
)

if not exist "%WRAPPER_JAR%" (
  if not exist "%WRAPPER_PROPERTIES%" (
    echo Maven wrapper properties file is missing: "%WRAPPER_PROPERTIES%"
    exit /b 1
  )

  set "WRAPPER_URL="
  for /f "usebackq tokens=1,* delims==" %%A in ("%WRAPPER_PROPERTIES%") do (
    if /i "%%A"=="wrapperUrl" set "WRAPPER_URL=%%B"
  )
  if not defined WRAPPER_URL (
    echo Unable to read wrapperUrl from maven-wrapper.properties.
    exit /b 1
  )
  if not exist "%WRAPPER_DIR%" mkdir "%WRAPPER_DIR%"

  set "CURL_EXE="
  if exist "%SystemRoot%\System32\curl.exe" set "CURL_EXE=%SystemRoot%\System32\curl.exe"
  if not defined CURL_EXE (
    for /f "delims=" %%I in ('where curl.exe 2^>nul') do if not defined CURL_EXE set "CURL_EXE=%%I"
  )

  if defined CURL_EXE (
    "!CURL_EXE!" -fsSL -o "%WRAPPER_JAR%" "!WRAPPER_URL!"
  ) else (
    set "POWERSHELL_EXE="
    if exist "%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" (
      set "POWERSHELL_EXE=%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe"
    )
    if not defined POWERSHELL_EXE (
      for /f "delims=" %%I in ('where powershell.exe 2^>nul') do if not defined POWERSHELL_EXE set "POWERSHELL_EXE=%%I"
    )
    if defined POWERSHELL_EXE (
      "!POWERSHELL_EXE!" -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; Invoke-WebRequest -Uri '!WRAPPER_URL!' -OutFile '%WRAPPER_JAR%'"
    ) else (
      echo Unable to download Maven Wrapper: curl.exe or powershell.exe is required.
      exit /b 1
    )
  )
  if errorlevel 1 (
    echo Unable to download Maven Wrapper.
    exit /b 1
  )
)

java "-Dmaven.multiModuleProjectDirectory=%MAVEN_PROJECTBASEDIR%" "-Dmaven.projectbasedir=%MAVEN_PROJECTBASEDIR%" -cp "%WRAPPER_JAR%" org.apache.maven.wrapper.MavenWrapperMain %*
exit /b %errorlevel%
