# NK Portfolio - servidor local em PowerShell
# Nao requer Python nem instalacao de nada. Usa apenas o .NET do Windows.

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$port = 8080

$mime = @{
  ".html" = "text/html; charset=utf-8"
  ".htm"  = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".svg"  = "image/svg+xml"
  ".png"  = "image/png"
  ".jpg"  = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".webp" = "image/webp"
  ".gif"  = "image/gif"
  ".ico"  = "image/x-icon"
  ".woff" = "font/woff"
  ".woff2" = "font/woff2"
  ".otf"  = "font/otf"
  ".ttf"  = "font/ttf"
  ".mp4"  = "video/mp4"
  ".webm" = "video/webm"
  ".mp3"  = "audio/mpeg"
  ".wav"  = "audio/wav"
  ".pdf"  = "application/pdf"
  ".txt"  = "text/plain; charset=utf-8"
  ".md"   = "text/plain; charset=utf-8"
}

$listener = $null
for ($p = $port; $p -lt ($port + 10); $p++) {
  try {
    $candidate = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $p)
    $candidate.Start()
    $listener = $candidate
    $port = $p
    break
  } catch {
    # Porta ocupada: tenta a proxima.
  }
}

if ($null -eq $listener) {
  Write-Host ""
  Write-Host " Nenhuma porta livre entre 8080 e 8089." -ForegroundColor Red
  Write-Host " Feche o programa que esta usando essas portas e tente de novo."
  Write-Host ""
  exit 1
}

$url = "http://127.0.0.1:$port/"
Write-Host ""
Write-Host "  NK Portfolio - servidor local" -ForegroundColor White
Write-Host "  $url" -ForegroundColor Cyan
Write-Host "  Pasta: $root"
Write-Host "  Feche esta janela ou pressione Ctrl+C para encerrar."
Write-Host ""

try { Start-Process $url } catch { }

function Send-Response($stream, $status, $contentType, [byte[]]$body, $includeBody) {
  $reason = "OK"
  if ($status -eq 404) { $reason = "Not Found" }
  if ($status -eq 500) { $reason = "Internal Server Error" }

  $head = "HTTP/1.1 $status $reason`r`n" +
          "Content-Type: $contentType`r`n" +
          "Content-Length: $($body.Length)`r`n" +
          "Cache-Control: no-store`r`n" +
          "Connection: close`r`n`r`n"

  $headBytes = [System.Text.Encoding]::ASCII.GetBytes($head)
  $stream.Write($headBytes, 0, $headBytes.Length)
  if ($includeBody -and $body.Length -gt 0) {
    $stream.Write($body, 0, $body.Length)
  }
  $stream.Flush()
}

while ($true) {
  $client = $null
  try {
    $client = $listener.AcceptTcpClient()
    $client.ReceiveTimeout = 5000
    $client.SendTimeout = 5000
    $stream = $client.GetStream()
    $stream.ReadTimeout = 5000
    $stream.WriteTimeout = 5000

    # Le os cabecalhos byte a byte (sem buffer extra: o corpo de um POST
    # precisa ser lido com precisao de Content-Length logo em seguida).
    $headerLines = New-Object System.Collections.Generic.List[string]
    $lineText = ''
    while ($true) {
      $b = $stream.ReadByte()
      if ($b -lt 0) { break }
      if ($b -eq 10) {
        $t = $lineText.TrimEnd("`r")
        $lineText = ''
        if ($t -eq '') { break }
        $headerLines.Add($t)
      } else {
        $lineText += [char]$b
      }
    }
    if ($headerLines.Count -eq 0) { continue }
    $requestLine = $headerLines[0]
    $contentLength = 0
    foreach ($h in $headerLines) {
      if ($h -match '(?i)^Content-Length:\s*(\d+)\s*$') { $contentLength = [int]$Matches[1] }
    }

    $parts = $requestLine -split " "
    $method = "GET"
    $rawPath = "/"
    if ($parts.Length -ge 2) {
      $method = $parts[0].ToUpperInvariant()
      $rawPath = $parts[1]
    }

    $pathOnly = ($rawPath -split "\?")[0]
    try { $pathOnly = [System.Uri]::UnescapeDataString($pathOnly) } catch { }
    if ($pathOnly -eq "/" -or $pathOnly -eq "") { $pathOnly = "/index.html" }

    $relative = $pathOnly.TrimStart("/").Replace("/", [System.IO.Path]::DirectorySeparatorChar)
    $rootFull = [System.IO.Path]::GetFullPath($root).TrimEnd([System.IO.Path]::DirectorySeparatorChar)
    $full = [System.IO.Path]::GetFullPath((Join-Path $rootFull $relative))

    # --- NK EDITOR: botao "Atualizar site" grava assets/js/site-config.js ---
    if ($method -eq 'POST' -and $pathOnly -eq '/__nk/save') {
      $bodyBytes = New-Object byte[] $contentLength
      $offset = 0
      while ($offset -lt $contentLength) {
        $n = $stream.Read($bodyBytes, $offset, $contentLength - $offset)
        if ($n -le 0) { break }
        $offset += $n
      }
      $bodyText = [System.Text.Encoding]::UTF8.GetString($bodyBytes, 0, $offset)
      try {
        $null = $bodyText | ConvertFrom-Json -ErrorAction Stop
        $cfgPath = Join-Path $rootFull 'assets/js/site-config.js'
        $cfgText = "// Snapshot do site - gravado pelo NK EDITOR (botao Atualizar site).`r`n" +
                   "window.NK_SITE_CONFIG = " + $bodyText.Trim() + ";`r`n"
        [System.IO.File]::WriteAllText($cfgPath, $cfgText, (New-Object System.Text.UTF8Encoding $false))
        # NK EDITOR: o mesmo snapshot em JSON na pasta assets/edit (portfolio-edit.json)
        $editDir = Join-Path $rootFull 'assets/edit'
        if (-not (Test-Path -LiteralPath $editDir)) { New-Item -ItemType Directory -Path $editDir | Out-Null }
        $editPath = Join-Path $editDir 'portfolio-edit.json'
        [System.IO.File]::WriteAllText($editPath, $bodyText.Trim() + "`r`n", (New-Object System.Text.UTF8Encoding $false))
        $okBody = [System.Text.Encoding]::UTF8.GetBytes('{"ok":true}')
        Send-Response $stream 200 'application/json' $okBody $true
      } catch {
        $errBody = [System.Text.Encoding]::UTF8.GetBytes('{"ok":false}')
        Send-Response $stream 400 'application/json' $errBody $true
      }
      continue
    }

    $insideRoot = $full.Equals($rootFull, [System.StringComparison]::OrdinalIgnoreCase) -or
                  $full.StartsWith($rootFull + [System.IO.Path]::DirectorySeparatorChar, [System.StringComparison]::OrdinalIgnoreCase)

    if ($insideRoot -and (Test-Path -LiteralPath $full -PathType Leaf)) {
      $bytes = [System.IO.File]::ReadAllBytes($full)
      $ext = [System.IO.Path]::GetExtension($full).ToLowerInvariant()
      $contentType = $mime[$ext]
      if ([string]::IsNullOrEmpty($contentType)) { $contentType = "application/octet-stream" }
      Send-Response $stream 200 $contentType $bytes ($method -ne "HEAD")
    } else {
      $msg = [System.Text.Encoding]::UTF8.GetBytes("404 - Arquivo nao encontrado")
      Send-Response $stream 404 "text/plain; charset=utf-8" $msg ($method -ne "HEAD")
    }
  } catch {
    # Requisicao interrompida pelo navegador: segue para a proxima.
  } finally {
    if ($null -ne $client) { $client.Close() }
  }
}
