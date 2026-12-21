# Deterministic PNG exports of TabFlow's master icon (branding/tabflow-icon-master.png).
# Uses Windows System.Drawing to apply a smooth rounded-square mask, subtle specular rim,
# and high-quality downsampling at 16, 24, 32, 48, 128, 256, and 512 px.
# Also outputs Chrome Web Store assets (store-assets/icon-128.png & store-assets/promo-small-440x280.png).
param(
  [string]$SourceImage = ''
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$projectRoot = Split-Path -Parent $PSScriptRoot
$brandingDir = Join-Path $projectRoot 'branding'
$iconDirectory = Join-Path $projectRoot 'public/icons'
$storeDir = Join-Path $projectRoot 'store-assets'
New-Item -ItemType Directory -Force -Path $brandingDir, $iconDirectory, $storeDir | Out-Null

$masterPath = Join-Path $brandingDir 'tabflow-icon-master.png'
if ($SourceImage -and (Test-Path -LiteralPath $SourceImage)) {
  $srcImg = [System.Drawing.Image]::FromFile((Resolve-Path -LiteralPath $SourceImage).Path)
  try {
    $srcImg.Save($masterPath, [System.Drawing.Imaging.ImageFormat]::Png)
  } finally {
    $srcImg.Dispose()
  }
}

if (-not (Test-Path -LiteralPath $masterPath)) {
  throw "Master icon not found at $masterPath. Pass -SourceImage <path> to initialize it."
}

function RoundedBox([single]$x, [single]$y, [single]$width, [single]$height, [single]$radius) {
  $shape = [System.Drawing.Drawing2D.GraphicsPath]::new()
  $diameter = 2 * $radius
  $shape.AddArc($x, $y, $diameter, $diameter, 180, 90)
  $shape.AddArc(($x + $width - $diameter), $y, $diameter, $diameter, 270, 90)
  $shape.AddArc(($x + $width - $diameter), ($y + $height - $diameter), $diameter, $diameter, 0, 90)
  $shape.AddArc($x, ($y + $height - $diameter), $diameter, $diameter, 90, 90)
  $shape.CloseFigure()
  return ,$shape
}

$master = [System.Drawing.Bitmap]::FromFile($masterPath)
try {
  # Render high-resolution masked icon once (1024x1024) for crisp downsampling.
  $canvasSize = 1024
  $pad = 28
  $tileSize = $canvasSize - (2 * $pad)
  $radius = [single]($tileSize * 0.225)
  $hi = [System.Drawing.Bitmap]::new($canvasSize, $canvasSize, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($hi)
  try {
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $g.Clear([System.Drawing.Color]::Transparent)

    $tilePath = RoundedBox $pad $pad $tileSize $tileSize $radius
    try {
      $g.SetClip($tilePath)
      $g.DrawImage($master, [System.Drawing.Rectangle]::new($pad, $pad, $tileSize, $tileSize), 0, 0, $master.Width, $master.Height, [System.Drawing.GraphicsUnit]::Pixel)
      $g.ResetClip()

      # Subtle glass specular edge highlight for realism.
      $rimBrush = [System.Drawing.Drawing2D.LinearGradientBrush]::new(
        [System.Drawing.PointF]::new($pad, $pad),
        [System.Drawing.PointF]::new($pad + $tileSize, $pad + $tileSize),
        [System.Drawing.Color]::FromArgb(145, 255, 255, 255),
        [System.Drawing.Color]::FromArgb(30, 56, 189, 248)
      )
      $rimPen = [System.Drawing.Pen]::new($rimBrush, 6)
      try {
        $g.DrawPath($rimPen, $tilePath)
      } finally {
        $rimPen.Dispose()
        $rimBrush.Dispose()
      }
    } finally {
      $tilePath.Dispose()
    }
  } finally {
    $g.Dispose()
  }

  try {
    foreach ($size in @(16, 24, 32, 48, 128, 256, 512)) {
      $result = [System.Drawing.Bitmap]::new($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
      $resizer = [System.Drawing.Graphics]::FromImage($result)
      try {
        $resizer.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceCopy
        $resizer.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
        $resizer.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $resizer.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $resizer.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
        $resizer.Clear([System.Drawing.Color]::Transparent)
        $resizer.DrawImage($hi, [System.Drawing.Rectangle]::new(0, 0, $size, $size), 0, 0, $hi.Width, $hi.Height, [System.Drawing.GraphicsUnit]::Pixel)
        $targetDir = if ($size -gt 128) { $storeDir } else { $iconDirectory }
        $result.Save((Join-Path $targetDir "icon-$size.png"), [System.Drawing.Imaging.ImageFormat]::Png)
      } finally {
        $resizer.Dispose()
        $result.Dispose()
      }
    }

    # Legacy icon.png path remains a genuine 128x128 PNG.
    Copy-Item -LiteralPath (Join-Path $iconDirectory 'icon-128.png') -Destination (Join-Path $projectRoot 'public/icon.png') -Force
    Copy-Item -LiteralPath (Join-Path $iconDirectory 'icon-128.png') -Destination (Join-Path $storeDir 'icon-128.png') -Force

    # Generate Chrome Web Store Small Promo Tile (440x280) with frosted glass framing.
    $promo = [System.Drawing.Bitmap]::new(440, 280, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
    $pg = [System.Drawing.Graphics]::FromImage($promo)
    try {
      $pg.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
      $pg.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit
      $pg.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $pg.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

      $bgBrush = [System.Drawing.Drawing2D.LinearGradientBrush]::new(
        [System.Drawing.Rectangle]::new(0, 0, 440, 280),
        [System.Drawing.Color]::FromArgb(10, 20, 42),
        [System.Drawing.Color]::FromArgb(24, 58, 152),
        35
      )
      $pg.FillRectangle($bgBrush, 0, 0, 440, 280)
      $bgBrush.Dispose()

      # Subtle ambient glow behind icon.
      $glowPath = [System.Drawing.Drawing2D.GraphicsPath]::new()
      $glowPath.AddEllipse(-10, 40, 220, 220)
      $glowBrush = [System.Drawing.Drawing2D.PathGradientBrush]::new($glowPath)
      $glowBrush.CenterColor = [System.Drawing.Color]::FromArgb(95, 56, 189, 248)
      $glowBrush.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 56, 189, 248))
      $pg.FillPath($glowBrush, $glowPath)
      $glowBrush.Dispose()
      $glowPath.Dispose()

      # Frosted card backing.
      $cardPath = RoundedBox 22 22 396 236 22
      $cardBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(30, 255, 255, 255))
      $cardPen = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(72, 255, 255, 255), 1.5)
      $pg.FillPath($cardBrush, $cardPath)
      $pg.DrawPath($cardPen, $cardPath)
      $cardPen.Dispose()
      $cardBrush.Dispose()
      $cardPath.Dispose()

      # Draw crisp icon.
      $pg.DrawImage($hi, [System.Drawing.Rectangle]::new(44, 78, 124, 124), 0, 0, $hi.Width, $hi.Height, [System.Drawing.GraphicsUnit]::Pixel)

      # Crisp typography (local Windows system fonts only).
      $titleFont = [System.Drawing.Font]::new('Segoe UI', 30, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
      $subFont = [System.Drawing.Font]::new('Segoe UI', 14, [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
      $pillFont = [System.Drawing.Font]::new('Segoe UI', 11, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
      $whiteBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::White)
      $mutedBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(205, 224, 255))
      $pillBg = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(46, 125, 166, 255))
      $pillPen = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(90, 147, 197, 253), 1)
      $pillText = 'LOCAL-FIRST PRIVACY'
      $pillSize = $pg.MeasureString($pillText, $pillFont)
      $pillW = [single]([Math]::Ceiling($pillSize.Width) + 22)
      $pillH = [single]26
      $pillX = [single]186
      $pillY = [single]172
      $pillPath = RoundedBox $pillX $pillY $pillW $pillH 13

      $pg.DrawString('TabFlow', $titleFont, $whiteBrush, 184, 82)
      $pg.DrawString("Keyboard tab switcher`n& local workspaces", $subFont, $mutedBrush, 186, 122)
      $pg.FillPath($pillBg, $pillPath)
      $pg.DrawPath($pillPen, $pillPath)
      $pg.DrawString($pillText, $pillFont, $whiteBrush, ($pillX + 11), ($pillY + 6))

      $pillPath.Dispose()
      $pillPen.Dispose()
      $pillBg.Dispose()
      $mutedBrush.Dispose()
      $whiteBrush.Dispose()
      $pillFont.Dispose()
      $subFont.Dispose()
      $titleFont.Dispose()

      $promo.Save((Join-Path $storeDir 'promo-small-440x280.png'), [System.Drawing.Imaging.ImageFormat]::Png)
    } finally {
      $pg.Dispose()
      $promo.Dispose()
    }
  } finally {
    $hi.Dispose()
  }
} finally {
  $master.Dispose()
}

Write-Output 'Exported TabFlow realistic PNG icons (16, 24, 32, 48, 128, 256, 512, icon.png) and store-assets/promo-small-440x280.png.'
