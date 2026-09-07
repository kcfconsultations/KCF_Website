param(
  [string]$OutputPath = (Join-Path $PSScriptRoot '..\public\kcf-social-card.png')
)

Add-Type -AssemblyName System.Drawing

$projectRoot = Split-Path -Parent $PSScriptRoot
$logoPath = Join-Path $projectRoot 'public\kcf-logo.png'
$resolvedOutput = [System.IO.Path]::GetFullPath($OutputPath)
$bitmap = New-Object System.Drawing.Bitmap 1200, 630
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$logo = [System.Drawing.Image]::FromFile($logoPath)

try {
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $graphics.Clear([System.Drawing.ColorTranslator]::FromHtml('#070709'))

  # Subtle grid and red halo match the site's existing visual language.
  $gridPen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(22, 161, 161, 170)), 1
  for ($x = 0; $x -le 1200; $x += 60) { $graphics.DrawLine($gridPen, $x, 0, $x, 630) }
  for ($y = 0; $y -le 630; $y += 60) { $graphics.DrawLine($gridPen, 0, $y, 1200, $y) }

  $haloBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(36, 220, 38, 38))
  $graphics.FillEllipse($haloBrush, 260, -250, 900, 900)
  $graphics.DrawImage($logo, 180, 35, 840, 560)

  $accentPen = New-Object System.Drawing.Pen ([System.Drawing.ColorTranslator]::FromHtml('#dc2626')), 6
  $graphics.DrawLine($accentPen, 0, 3, 1200, 3)

  $bitmap.Save($resolvedOutput, [System.Drawing.Imaging.ImageFormat]::Png)
} finally {
  if ($null -ne $accentPen) { $accentPen.Dispose() }
  if ($null -ne $haloBrush) { $haloBrush.Dispose() }
  if ($null -ne $gridPen) { $gridPen.Dispose() }
  $logo.Dispose()
  $graphics.Dispose()
  $bitmap.Dispose()
}
