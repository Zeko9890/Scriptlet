Add-Type -AssemblyName System.Drawing
$imagePath = "C:\Users\Admin\.gemini\antigravity\brain\77b1b1fb-c6b7-421d-b74b-588b87ebeccc\scriptlet_icon_1776188178067.png"
$img = [System.Drawing.Image]::FromFile($imagePath)
$sizes = @(16, 48, 128)
foreach ($size in $sizes) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.DrawImage($img, 0, 0, $size, $size)
    $path = "C:\Users\Admin\OneDrive\Apps\Scriptlet\assets\icon$size.png"
    $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose()
    $bmp.Dispose()
}
$img.Dispose()
