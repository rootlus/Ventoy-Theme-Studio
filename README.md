# Ventoy Theme Studio

A modern, 100% client-side, zero-dependency Ventoy Theme Generator designed to run directly on **GitHub Pages** or any static web server.

No backend server. No uploads. Every file stays completely on your computer.

## Features

- **Desktop-Class Studio UI**: Dark mode default (with Light & High-Contrast accessibility modes), VS Code/Figma-inspired workspace with Activity Rail, Live Preview Canvas, Properties Inspector, and Status Bar.
- **60 FPS Live Preview Engine**:
  - Instant updates with zero reloads or apply buttons.
  - Interactive boot menu with fake entries (`Windows 11`, `Ubuntu`, `Fedora`, `Arch Linux`, `Linux Mint`, `MemTest86`, `Reboot`, `Power Off`).
  - Arrow key (`↑` / `↓`) navigation and `Enter` boot simulation.
  - Direct drag-to-move and corner-resize on the Boot Menu with alignment grid & coordinates HUD.
  - Animated background FX previews (Ken Burns Pan, Floating Particles, Matrix Digital Rain, Aurora Glow, CRT Scanlines).
- **12 Built-in Presets + Randomizer**: Windows 11, Ubuntu, Arch, Fedora, macOS, Cyberpunk, Matrix, Vaporwave, Minimal, Glass, Terminal, and Classic GRUB.
- **Full Visual Customization**:
  - **Background**: Drag & drop upload (`PNG`, `JPG`, `JPEG`, `WEBP`, `BMP`), Gradient Generator, Blur, Brightness, Contrast, Saturation, Opacity, Position X/Y, Scale, Fit/Fill/Stretch/Center.
  - **Fonts**: Upload custom `TTF`/`OTF` fonts, system fonts, size, bold, italic, shadow, outline, and letter spacing.
  - **Colors**: All 9 theme colors with Color Picker, HEX, R/G/B, and Alpha controls, plus Smart Color Palette Generator.
  - **Icons**: 5 built-in SVG icon packs + custom PNG/SVG icon uploads per OS entry.
  - **Ventoy Options**: Full GRUB2/`theme.txt` & `ventoy.json` support with automatic preservation of unknown/custom properties.
- **Import & Export Engine**:
  - Export Ventoy-compatible `ventoy-theme.zip` (`theme/theme.txt`, `theme/ventoy.json`, rendered `theme/background.png`, `theme/fonts/`, `theme/icons/`).
  - Import existing `.zip`, `theme.txt`, or `.vts.json` studio projects.
  - Share theme configurations via URL hash.
- **Undo/Redo (120 states) & Autosave**: Full LocalStorage autosave recovery and non-blocking pre-export validation.

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+N` | New Theme |
| `Ctrl+O` | Import ZIP / `theme.txt` / JSON |
| `Ctrl+S` | Save Project (JSON) |
| `Ctrl+Shift+E` | Export `ventoy-theme.zip` |
| `Ctrl+Z` / `Ctrl+Y` | Undo / Redo |
| `Delete` | Remove Selected Entry / Asset |
| `↑` / `↓` | Navigate Boot Menu |
| `?` | Toggle Shortcuts Help |

## Installing an Exported Theme on Ventoy USB

1. Click **Export ZIP** in the studio to download `ventoy-theme.zip`.
2. Extract the archive and copy the `theme/` folder to `/ventoy/theme/` on your Ventoy USB drive (first partition where your ISOs live).
3. Copy or merge `theme/ventoy.json` into `/ventoy/ventoy.json` on the USB drive so `theme.file` points to `/ventoy/theme/theme.txt`.
4. Reboot from your Ventoy USB drive to see your theme live.

## Running Locally or on GitHub Pages

Because the app uses native ES Modules (`<script type="module">`), serve it with any static HTTP server:

```bash
python3 -m http.server 8080
```

Or push this repository to GitHub and enable **Settings → Pages → Deploy from branch (`main` / root)**.
