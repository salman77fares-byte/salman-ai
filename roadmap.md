# Logo and app icon
- [x] Generate safe-area Android launcher icons from the official logo during GitHub builds.
- [x] Preserve the full logo proportions inside the app and refresh favicon/PWA derivatives.
- [x] Validate generated sizes, masks and mobile display (APK/device installation not performed).

# Assistant context and professional images
- [x] Add accurate app context with explicit greeting/help boundaries.
- [x] Add optional session-only OpenAI key and high-quality image generation, preserving free models and gallery controls.
- [x] Verify routing, generation handling and policy tests.

# Voice, chat reliability and unified images
- [x] Use built-in dictation with direct text updates and no AI transcription fallback.
- [x] Add provider fallback, shorten external-provider waits and remove embedded credentials.
- [x] Unify image creation and regeneration without API-key input; retain old gallery entries.
- [x] Verify voice behavior, four provider paths, image controls and gallery retention.

# Android native experience
- [x] Add native camera/gallery selection with browser fallback and restored image results.
- [x] Reduce repeated page scanning and preload navigation on intent.
- [x] Add immersive native activity to generated Android builds.
- [x] Add opt-in quiet local notifications and settings controls.
- [x] Verify image attachment/send with a real reply, notification policy tests, mobile/desktop pages and gallery retention.
- [ ] Verify native camera/gallery, immersive bars and notification delivery on a physical Android device (requires a rebuilt APK and device).
