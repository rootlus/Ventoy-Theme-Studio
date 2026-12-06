# BLUEPRINT.md

# Ventoy Theme Studio
> A modern, browser-based Ventoy Theme Generator running entirely on GitHub Pages.

---

# Project Goals

Create a fully client-side web application that allows users to visually create, preview, edit, import and export Ventoy themes without requiring any backend server.

The application must work entirely inside the browser.

No user files should ever leave the user's computer.

The generated theme should be compatible with the latest Ventoy theme format.

---

# Target Platform

- GitHub Pages
- HTML5
- CSS3
- Vanilla JavaScript (ES Modules)

Optional Libraries

- JSZip
- Coloris or Pickr
- Interact.js
- SortableJS
- tinycolor2

No frameworks are required.

The project should remain lightweight.

---

# Design Philosophy

The UI should feel like a modern desktop application rather than a traditional website.

Inspirations

- VS Code
- Figma
- Windows 11 Settings
- Material Design 3
- Fluent Design

Dark Mode should be the default.

---

# Core Features

## Project Management

- Create New Theme
- Open Existing Theme
- Import ZIP
- Import theme.txt
- Save Project
- Export Project
- Export Ventoy ZIP

---

## Background

Support

- PNG
- JPG
- JPEG
- WEBP
- BMP

Features

- Drag & Drop Upload
- Image Preview
- Replace Image
- Remove Image
- Blur
- Brightness
- Contrast
- Saturation
- Opacity
- Position
- Scale
- Fit
- Fill
- Stretch

Live Preview Required

---

## Fonts

Support

- TTF
- OTF

Options

- Upload Font
- System Fonts
- Font Size
- Bold
- Italic
- Shadow
- Outline
- Letter Spacing

---

## Colors

Customizable Colors

- Background
- Menu
- Menu Selected
- Menu Border
- Text
- Highlight
- Progress Bar
- Countdown
- Help Text

Every color should have

- Color Picker
- HEX
- RGB
- Alpha

---

## Boot Menu

Visual Editor

User can edit

- Title
- Position
- Width
- Height
- Alignment
- Padding
- Margin

Preview updates instantly.

---

## Menu Preview

Fake boot entries

Example

Windows 11

Ubuntu

Fedora

Arch Linux

Linux Mint

MemTest86

Reboot

Power Off

Selectable using keyboard.

Arrow Keys should move selection.

---

## Theme Options

Support every major Ventoy property.

Examples

- display_mode
- serial
- timeout
- menu_pos
- menu_color
- selected_color
- background
- icon
- font
- language

Future properties should be easy to add.

---

# Live Preview Engine

Everything changes instantly.

No reloads.

No refresh button.

No Apply button.

Every UI interaction updates preview immediately.

---

# Export Engine

Generate

theme/

background.png

theme.txt

fonts/

icons/

Export as ZIP.

Filename

ventoy-theme.zip

---

# Import Engine

Accept

theme.txt

or

ZIP

Automatically parse configuration.

Populate every field.

Missing options use defaults.

Unknown options are preserved.

---

# Presets

Include presets.

Examples

Windows 11

Ubuntu

Arch

Fedora

macOS

Cyberpunk

Matrix

Vaporwave

Minimal

Glass

Terminal

Classic GRUB

---

# Icons

Support icon packs.

Allow custom icons.

Supported

PNG

SVG

---

# Responsive Layout

Desktop First

Minimum width

1200px

Tablet

Supported

Mobile

Read-only preview mode

---

# UI Layout

----------------------------------------------------

Toolbar

----------------------------------------------------

Sidebar

Background

Fonts

Colors

Icons

Menu

Animation

Export

----------------------------------------------------

Center

Live Preview

----------------------------------------------------

Right Panel

Properties

----------------------------------------------------

Status Bar

Ready

Theme Valid

Export Size

----------------------------------------------------

---

# Keyboard Shortcuts

Ctrl+N

New Theme

Ctrl+O

Open

Ctrl+S

Save Project

Ctrl+Shift+E

Export ZIP

Ctrl+Z

Undo

Ctrl+Y

Redo

Delete

Remove Selected

---

# Undo / Redo

Every user action must be reversible.

History should support at least

100 states.

---

# Autosave

Store projects in LocalStorage.

Recover automatically after refresh.

---

# Validation

Before exporting

Check

Missing background

Invalid colors

Missing fonts

Broken image references

Invalid paths

Show warnings.

Never block export.

---

# Performance Goals

Initial load

<2 MB

Preview FPS

60 FPS

Theme generation

<200 ms

ZIP export

<1 second

---

# Accessibility

Keyboard Navigation

Visible Focus

ARIA Labels

High Contrast Mode

Screen Reader Friendly

---

# Browser Support

Chrome

Edge

Firefox

Safari

Latest two versions.

---

# Folder Structure

```text
/
│
├── index.html
├── assets/
│
├── css/
│   ├── app.css
│   ├── layout.css
│   ├── theme.css
│
├── js/
│   ├── app.js
│   ├── state.js
│   ├── preview.js
│   ├── importer.js
│   ├── exporter.js
│   ├── parser.js
│   ├── presets.js
│   ├── history.js
│   ├── storage.js
│   ├── validators.js
│   └── ui.js
│
├── fonts/
├── icons/
├── presets/
└── README.md
```

---

# Nice-to-Have Features

- Theme Gallery
- Import directly from GitHub
- Export as GitHub Repository
- Share Theme via URL
- Random Theme Generator
- AI Color Palette
- Background Gradient Generator
- Animated Background Preview
- Multi-language Support
- Theme Comparison Mode
- Theme Versioning
- JSON Project Format
- Plugin System
- Theme Marketplace (community-ready)

---

# Future Roadmap

## v1.0

Theme Generator

Preview

ZIP Export

Import

Presets

---

## v1.5

Advanced Layout Editor

Font Upload

Undo

Autosave

---

## v2.0

Theme Studio

Animation Support

Plugin API

Cloud Sync (optional)

Theme Sharing

Online Gallery

---

# Success Criteria

The application is considered complete when a user can:

- Create a Ventoy theme from scratch.
- Import an existing theme.
- Modify every major visual property.
- Preview changes instantly.
- Export a fully working Ventoy-compatible ZIP.
- Run the entire application from GitHub Pages without any backend services.
