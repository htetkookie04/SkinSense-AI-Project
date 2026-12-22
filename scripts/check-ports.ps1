# Show which ports are free on this (Windows) machine, so you can pick ports
# for SkinSense. Usage:
#   powershell -ExecutionPolicy Bypass -File scripts\check-ports.ps1
#   powershell -ExecutionPolicy Bypass -File scripts\check-ports.ps1 5000 8000
#
# SkinSense needs: one public port (Express: website + API, default 5000)
# and one private port (AI service, default 8000).

$ports = if ($args.Count -gt 0) { $args } else { 80, 443, 3000, 5000, 5001, 8000, 8001, 8080, 8081, 9000 }

"{0,-7} {1,-8} {2}" -f "PORT", "STATUS", "USED BY"
foreach ($port in $ports) {
  $conn = Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue |
    Select-Object -First 1
  if ($conn) {
    $name = (Get-Process -Id $conn.OwningProcess -ErrorAction SilentlyContinue).ProcessName
    "{0,-7} {1,-8} {2}" -f $port, "IN USE", $name
  } else {
    "{0,-7} {1,-8}" -f $port, "free"
  }
}
