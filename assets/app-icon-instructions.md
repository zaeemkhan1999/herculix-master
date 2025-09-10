# App Icon Update Instructions

## New Herculix Logo Integration

### Logo Files Needed:
1. `logo-white.png` - White logo with transparent background (for dark themes)
2. `logo-dark.png` - Dark logo with black background (for light themes)

### App Icon Files to Replace:
1. `icon.png` - Main app icon (1024x1024)
2. `adaptive-icon.png` - Android adaptive icon foreground (1024x1024)
3. `splash.png` - Splash screen image (1284x2778 or larger)
4. `favicon.png` - Web favicon (32x32 or 64x64)

### Instructions:
1. Use the provided Herculix logo images to create properly sized app icons
2. For app icons, use the logo on a dark background (#0B0B0E) to match the app theme
3. Ensure proper padding around the logo for icon requirements
4. The logo should be clearly visible and recognizable at small sizes

### Current Implementation:
- LoginScreen now uses the white logo image
- SplashScreen displays the logo instead of text
- AppLoader shows the white logo during loading
- All "FILLER" branding has been updated to "HERCULIX"

### Color Scheme:
- Primary: Ocean Blue (#0EA5E9) 
- Background: Dark (#0B0B0E)
- Logo should maintain high contrast for visibility 