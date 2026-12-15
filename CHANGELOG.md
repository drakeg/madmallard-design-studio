# Changelog

All notable changes will be documented here. Follow [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- Initial Rust document model and serialization test.
- Tauri 2 + Svelte 5 desktop UI scaffold.
- Sprint planning, contribution instructions, architecture and CI foundation.
- Release policy and release gates.

No release has been published yet.

### Security
- Documented Linux-only Tauri/GTK `glib` 0.18.5 advisory in SECURITY.md and issue #8; upstream remediation remains open.

- Sprint 1 prototype: add selectable rectangle/ellipse layers, canvas creation, property editing and keyboard nudging (pending PR).

- Sprint 1: undo/redo buttons and keyboard shortcuts, bounded shape edit history, undoable inspector edits and drag operations (pending PR).

- Sprint 1: zoom-aware canvas panning with Space/middle-mouse drag and reset view (pending PR).

- Add versioned canvas JSON project download and import with invalid-file rejection.

- Add local branding settings for product name and accent color.

Portable branding increment: versioned JSON import/export of saved product name and accent, bounded validation and explicit apply after import. Logo assets, deployment defaults and native packaging remain open.
