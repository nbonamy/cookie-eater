# Validation

Checked December 17, 2026 on macOS 27.2.1 with Xcode 27.1.

## Consent boundary

Automatic actions require a recognized consent component: OneTrust, Cookiebot, Didomi, TrustArc, Sourcepoint, CookieHub, Tarteaucitron, or an Axeptio widget inside its composed mount. Discovery includes open and nested shadow trees, including roots attached after load. Closed roots remain inaccessible.

Generic dialogs, floating panels, cookie-related prose, and model classifications do not authorize clicks. The same live component check gates rule selection, model candidates, and final click validation. Unrecognized custom banners require a manual choice. Component recognition does not rely on translated button labels. Generic Sourcepoint notice markup additionally requires its vendor-frame origin.

AI retains its enabled default. Disabling AI or pausing a site revokes pending proposals. Scripts injected by older versions receive a paused response and cannot request inference through the updated background; reload existing pages after updating.

## Automated checks

- **44 unit/background tests passed.** Coverage includes fabricated model assessments targeting ordinary UI, live consent-marker removal, quoted consent markup in posts, shadow-host visibility and Axeptio ownership, AI settings, in-flight cancellation, legacy-client rejection, private-window history exclusion, bounded storage, and consent evidence.
- **32 controlled WebKit scenarios passed.** These run the shipped content engine with a mocked extension transport. Negative cases include Space-like controls, video previews, cookie-related news, ordinary rejection controls, and floating panels with a deliberately incorrect model. They assert zero clicks, zero inference requests, unchanged location, and no outcome history. Positive cases cover recognized consent in English, French, German, and Italian, multi-step settings, a banner inserted after 32 seconds, nested shadow trees, late root attachment, navigation, retries, frames, and immediate frame removal.
- Pending model responses cannot click after the consent marker is removed or AI is disabled, including when no storage-change event has arrived yet.

## Live model checks

Fresh isolated WebKit profiles ran the shipped engine and real Swift Foundation Models bridge with AI enabled:

| Site | Observed result |
|---|---|
| Les 3 Vallées | Tarteaucitron: model selected Continue without accepting; banner absent on paused reload. |
| Val Thorens | Axeptio: model selected Continuer sans accepter; rejection request recorded and banner absent on paused reload. |
| M6 | Didomi: opened settings, selected refusal, saved; banner absent on paused reload. |
| ProBikeShop, ZDF, RAI | No consent outcomes were recorded in these visits; inconclusive. |

Rejection requests remain unverified unless fresh Cookiebot category flags confirm optional categories are off. Banner disappearance alone does not prove verified rejection.

## Safari and local build

The installed 0.2.1 build 12 is universal (Apple silicon and Intel), Developer ID signed, notarized, and stapled. Strict signature verification and Gatekeeper assessment passed. Installed extension scripts match the working tree.

Safari confirmed the updated extension and AI enabled. The real Safari → background → Swift → on-device model path rejected a German Tarteaucitron fixture automatically. With AI enabled in the same Safari window, a Space-like panel remained untouched with its navigation control unactivated. Controlled browser regressions reproduce the unsafe authorization path; the reported historical Space and video events were not independently replayed.

Signing material, local logs, installer backups, and build artifacts stay outside Git. Browsing content and inference remain local. Real-site coverage is not exhaustive; older supported macOS versions were not physically tested in this check.
