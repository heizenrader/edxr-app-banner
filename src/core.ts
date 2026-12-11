export type Platform = "ios" | "android" | "macos" | "windows" | "other";

export type BannerTarget = { href: string; label: string };

/**
 * Shared link registry — the single source of truth both EducationXR web
 * properties stay in sync through. One Apple listing covers iOS AND Mac.
 */
export const EDXR_TARGETS: Record<Platform, BannerTarget | null> = {
  ios: {
    href: "https://apps.apple.com/us/app/educationxr/id1479104639",
    label: "Get the EducationXR app",
  },
  android: {
    href: "https://play.google.com/store/apps/details?id=com.heizenrader.educationxr",
    label: "Get the EducationXR app",
  },
  macos: {
    href: "https://apps.apple.com/us/app/educationxr/id1479104639",
    label: "Get EducationXR for Mac",
  },
  windows: {
    href: "https://admin.educationxr.com/download/links",
    label: "Get EducationXR for Windows",
  },
  other: null,
};

/**
 * UA-based platform detection. iPadOS's "desktop site" mode sends a Mac UA;
 * a Mac that reports multitouch is actually an iPad.
 */
export function detectPlatform(ua: string, maxTouchPoints = 0): Platform {
  if (/iPhone|iPod|iPad/.test(ua)) return "ios";
  if (/Android/.test(ua)) return "android";
  if (/Macintosh/.test(ua)) return maxTouchPoints > 1 ? "ios" : "macos";
  if (/Windows/.test(ua)) return "windows";
  return "other";
}

/**
 * True only for real Safari on iOS/iPadOS — where Apple's native Smart App
 * Banner shows and our custom banner must stay out of the way. Third-party
 * iOS browsers ship their own UA markers (CriOS/FxiOS/EdgiOS/OPiOS).
 */
export function isIosSafari(ua: string, maxTouchPoints = 0): boolean {
  if (detectPlatform(ua, maxTouchPoints) !== "ios") return false;
  if (!/Safari\//.test(ua)) return false;
  return !/CriOS|FxiOS|EdgiOS|OPiOS|OPT\//.test(ua);
}

/**
 * Why there is no "is the app installed?" check (2026-12-11): HTC's VIVE
 * Browser 2.6 has navigator.getInstalledRelatedApps() but nothing behind it,
 * and the browser closes the tab when a page calls it (a white page during a
 * customer's sign-in). Feature checks and try/catch can't catch that, and any
 * other browser could have the same gap. So nothing here asks; Android
 * resolves "open or install" itself when the visitor taps (androidOpenUrl).
 */

/** The Android app's package. */
export const ANDROID_PACKAGE = "com.heizenrader.educationxr";

/**
 * One Android link that opens the EducationXR app when it is installed and
 * goes to `storeHref` when it isn't, decided by Android at tap time. It names
 * the package, so another app that also claims edxr:// never gets it and no
 * "open with" chooser appears.
 */
export function androidOpenUrl(storeHref: string): string {
  return `intent://#Intent;scheme=edxr;package=${ANDROID_PACKAGE};S.browser_fallback_url=${encodeURIComponent(storeHref)};end`;
}

/**
 * A headset's own browser (Meta Quest's, Pico's, Wolvic and HTC's VIVE
 * Browser, Magic Leap's Helio, Samsung Internet's VR mode, Firefox Reality).
 * Headsets have their own stores, so the phone listing is the wrong link
 * there. Same list as the admin's LMS launch choice
 * (edxr-react-admin src/view/lms-learner/launch-choice.js).
 */
const HEADSET_AGENT = new RegExp(
  [
    "OculusBrowser",
    "\\bQuest\\b",
    "\\bPico",
    "PicoBrowser",
    "Wolvic",
    "Firefox Reality",
    "Mobile VR",
    "VRBrowser",
    "Vive ?Browser",
    "HTC VIVE",
    "VIVE (Focus|XR)",
    "Helio/",
    "Magic ?Leap",
    "SamsungBrowser/[\\d.]+ .*\\bVR\\b",
  ].join("|"),
  "i"
);

export function isHeadsetBrowser(ua: string): boolean {
  return HEADSET_AGENT.test(ua || "");
}

/** The banner's button: where it goes, its word, and whether it opens a new tab. */
export type BannerCta = { href: string; label: "Open" | "Get"; newTab: boolean };

/**
 * What the banner offers on this browser, or null for no banner: nothing on
 * unknown platforms or headsets, nothing on iOS Safari (Apple's own banner),
 * "Open" on Android (opens the app, or its store listing when it isn't
 * installed) and "Get" with the store link everywhere else.
 */
export function bannerCta(
  ua: string,
  maxTouchPoints: number,
  targets: Record<Platform, BannerTarget | null>
): BannerCta | null {
  const platform = detectPlatform(ua, maxTouchPoints);
  if (platform === "other") return null;
  if (isHeadsetBrowser(ua)) return null;
  if (isIosSafari(ua, maxTouchPoints)) return null;
  const target = targets[platform];
  if (!target) return null;
  if (platform === "android") return { href: androidOpenUrl(target.href), label: "Open", newTab: false };
  return { href: target.href, label: "Get", newTab: true };
}

const DISMISS_KEY = "eab-dismissed";

export function getDismissed(): boolean {
  try {
    return sessionStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

export function setDismissed(): void {
  try {
    sessionStorage.setItem(DISMISS_KEY, "1");
  } catch {
    /* private mode — banner just reappears next page */
  }
}
