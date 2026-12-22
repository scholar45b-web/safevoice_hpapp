# Prints the address a phone on the same Wi-Fi should type in SafeVoice.
# Skips virtual network cards (Docker, WSL, Hyper-V, VirtualBox, VMware) that a phone can't reach.
$skip = 'vEthernet|WSL|Docker|VirtualBox|VMware|Hyper-V|Loopback|Bluetooth|Tailscale|ZeroTier|VPN|Local Area Connection\*'
$real = Get-NetIPConfiguration | Where-Object {
  $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' -and $_.InterfaceAlias -notmatch $skip
}
$wifi = @($real | Where-Object { $_.InterfaceAlias -match 'Wi-?Fi|Wireless|WLAN' })
if ($wifi.Count -gt 0) { $real = $wifi }
if (-not $real) { Write-Output 'No Wi-Fi connection found. Use the USB cable instead.'; exit }
foreach ($c in $real) {
  Write-Output ('http://' + $c.IPv4Address[0].IPAddress + ':4000   (' + $c.InterfaceAlias + ')')
}
