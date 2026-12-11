<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->
- Android app (Capacitor, appId com.salman.ai) loads the published site via server.url and bundles only public/offline.html + logo as errorPath fallback — the SSR app has no static build, so updates ship by publishing.
- Voice input uses browser/system SpeechRecognition only, never paid transcription fallback; unsupported WebViews show keyboard-microphone guidance to avoid AI credit consumption.
- Generate Android launcher and web icon derivatives with scripts/generate_app_icons.py; preserve aspect ratio and use separate adaptive foreground/background layers so system masks never crop the official artwork.
- Android Google sign-in opens /auth/native in a Custom Tab (@capacitor/browser); that page hands tokens back via com.salman.ai://auth deep link caught by NativeAuthBridge — Google blocks OAuth inside WebViews.
- Product knowledge is supplied through a shared app-context module, separate from personal memories, to keep behavioral boundaries consistent across chat providers.
- Image creation and regeneration use one direct Flux engine without user keys; preserve historical gallery records and storage key to avoid losing saved images.

- Chat tries the selected compatible provider first, then fast alternatives; SDK Gateway is terminal and never timed out/replayed to avoid duplicate billed generations.

- Native image attachments use Capacitor Camera Photo Picker and camera with browser input fallback; requesting only camera access avoids broad gallery permissions.
- Optional local reminders use stable owned IDs, inexact quiet schedules and a persisted opt-in; cancel only those IDs to preserve unrelated notifications.
- GitHub Android builds copy the immersive MainActivity after platform generation; hide system bars on resume/focus while leaving keyboard and swipe navigation available.
- Use intent route preloading and CSS badge hiding without periodic whole-DOM scans to keep Android interactions responsive.
