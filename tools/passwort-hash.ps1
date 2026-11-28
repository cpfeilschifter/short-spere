# Erzeugt den Hash für die Richtlinie. Aufruf: powershell -File passwort-hash.ps1
$pw = Read-Host "Eltern-Passwort" -AsSecureString
$plain = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($pw))
$bytes = [Text.Encoding]::UTF8.GetBytes("shorts-sperre:" + $plain)
$hash = [Security.Cryptography.SHA256]::Create().ComputeHash($bytes)
($hash | ForEach-Object { $_.ToString("x2") }) -join ""
