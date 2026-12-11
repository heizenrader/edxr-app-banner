import { readFileSync, readdirSync } from "fs";
import { join } from "path";
import {
  detectPlatform,
  isIosSafari,
  isHeadsetBrowser,
  androidOpenUrl,
  bannerCta,
  ANDROID_PACKAGE,
  EDXR_TARGETS,
  getDismissed,
  setDismissed,
} from "./core";

const UA = {
  iphoneSafari:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
  iphoneChrome:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/125.0.6422.80 Mobile/15E148 Safari/604.1",
  ipad:
    "Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
  // iPadOS "Request Desktop Site" masquerades as a Mac; touch points reveal it.
  ipadDesktopUA:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15",
  macSafari:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15",
  macChrome:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
  windowsChrome:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
  androidChrome:
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.6422.81 Mobile Safari/537.36",
  linuxFirefox: "Mozilla/5.0 (X11; Linux x86_64; rv:126.0) Gecko/20100101 Firefox/126.0",
  googlebot:
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Googlebot/2.1; +http://www.google.com/bot.html) Chrome/125.0.0.0 Safari/537.36",
  androidSamsung:
    "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36",
};

// Headset browsers (the same samples as the admin's LMS launch choice tests).
const HEADSETS = [
  ["Meta Quest 3", "Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/35.2.0.4.48 SamsungBrowser/4.0 Chrome/126.0.6478.122 VR Safari/537.36"],
  ["Meta Quest 2 (older)", "Mozilla/5.0 (Linux; Android 10; Quest 2) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/23.0.0.6.12.453541467 SamsungBrowser/4.0 Chrome/104.0.5112.97 Mobile VR Safari/537.36"],
  ["Pico 4", "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) PicoBrowser/3.3.38 Chrome/105.0.5195.68 VR Safari/537.36"],
  ["Pico Neo 3", "Mozilla/5.0 (Linux; Android 10; Pico Neo 3 Link) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/96.0.4664.92 Mobile Safari/537.36"],
  ["Wolvic", "Mozilla/5.0 (Android 10; Mobile VR; rv:121.0) Gecko/121.0 Firefox/121.0 Wolvic/1.6"],
  ["Firefox Reality", "Mozilla/5.0 (Android 7.1.1; Mobile VR; rv:65.0) Gecko/65.0 Firefox/65.0"],
  ["HTC VIVE Focus", "Mozilla/5.0 (Linux; Android 10; VIVE Focus 3) AppleWebKit/537.36 (KHTML, like Gecko) VRBrowser/1.0 Chrome/91.0 Mobile VR Safari/537.36"],
  ["Magic Leap", "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.114 Helio/0.98.20 Safari/537.36"],
  ["Samsung Internet for Gear VR", "Mozilla/5.0 (Linux; Android 7.0; SAMSUNG SM-G935F) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/5.0 Chrome/51.0.2704.106 Mobile VR Safari/537.36"],
] as const;

describe("detectPlatform", () => {
  it.each([
    [UA.iphoneSafari, 5, "ios"],
    [UA.iphoneChrome, 5, "ios"],
    [UA.ipad, 5, "ios"],
    [UA.ipadDesktopUA, 5, "ios"], // Mac UA + touch = iPadOS
    [UA.macSafari, 0, "macos"],
    [UA.macChrome, 0, "macos"],
    [UA.windowsChrome, 0, "windows"],
    [UA.androidChrome, 5, "android"],
    [UA.linuxFirefox, 0, "other"],
    [UA.googlebot, 0, "other"],
  ] as const)("ua=%s touch=%d -> %s", (ua, touch, expected) => {
    expect(detectPlatform(ua, touch)).toBe(expected);
  });

  it("defaults maxTouchPoints to 0 (Mac UA stays macos)", () => {
    expect(detectPlatform(UA.macSafari)).toBe("macos");
  });
});

describe("isIosSafari", () => {
  it("is true for real Safari on iPhone/iPad, incl. iPadOS desktop UA", () => {
    expect(isIosSafari(UA.iphoneSafari, 5)).toBe(true);
    expect(isIosSafari(UA.ipad, 5)).toBe(true);
    expect(isIosSafari(UA.ipadDesktopUA, 5)).toBe(true);
  });

  it("is false for other browsers on iOS and for non-iOS Safari", () => {
    expect(isIosSafari(UA.iphoneChrome, 5)).toBe(false); // CriOS
    expect(isIosSafari(UA.macSafari, 0)).toBe(false); // desktop Safari
    expect(isIosSafari(UA.androidChrome, 5)).toBe(false);
  });
});

describe("EDXR_TARGETS", () => {
  it("has the exact registry values", () => {
    expect(EDXR_TARGETS.ios).toEqual({
      href: "https://apps.apple.com/us/app/educationxr/id1479104639",
      label: "Get the EducationXR app",
    });
    expect(EDXR_TARGETS.android).toEqual({
      href: "https://play.google.com/store/apps/details?id=com.heizenrader.educationxr",
      label: "Get the EducationXR app",
    });
    expect(EDXR_TARGETS.macos).toEqual({
      href: "https://apps.apple.com/us/app/educationxr/id1479104639",
      label: "Get EducationXR for Mac",
    });
    expect(EDXR_TARGETS.windows).toEqual({
      href: "https://admin.educationxr.com/download/links",
      label: "Get EducationXR for Windows",
    });
    expect(EDXR_TARGETS.other).toBeNull();
  });
});

describe("isHeadsetBrowser", () => {
  it.each(HEADSETS)("%s is a headset", (_name, ua) => {
    expect(isHeadsetBrowser(ua)).toBe(true);
  });

  it.each([
    ["an Android phone in Chrome", UA.androidChrome],
    ["an Android phone in Samsung Internet", UA.androidSamsung],
    ["an iPhone", UA.iphoneSafari],
    ["a Mac", UA.macSafari],
    ["Windows Chrome", UA.windowsChrome],
    ["nothing", ""],
  ])("%s is not", (_name, ua) => {
    expect(isHeadsetBrowser(ua)).toBe(false);
  });
});

describe("androidOpenUrl", () => {
  it("opens our package by the edxr scheme and falls back to the store listing", () => {
    expect(androidOpenUrl(EDXR_TARGETS.android!.href)).toBe(
      "intent://#Intent;scheme=edxr;package=com.heizenrader.educationxr;" +
        "S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dcom.heizenrader.educationxr;end"
    );
    expect(ANDROID_PACKAGE).toBe("com.heizenrader.educationxr");
  });
});

describe("bannerCta", () => {
  it("offers Open on Android phones, in the same tab, by the package link", () => {
    for (const ua of [UA.androidChrome, UA.androidSamsung]) {
      expect(bannerCta(ua, 5, EDXR_TARGETS)).toEqual({
        href: androidOpenUrl(EDXR_TARGETS.android!.href),
        label: "Open",
        newTab: false,
      });
    }
  });

  it("offers Get with the store link elsewhere, in a new tab", () => {
    expect(bannerCta(UA.iphoneChrome, 5, EDXR_TARGETS)).toEqual({ href: EDXR_TARGETS.ios!.href, label: "Get", newTab: true });
    expect(bannerCta(UA.macSafari, 0, EDXR_TARGETS)).toEqual({ href: EDXR_TARGETS.macos!.href, label: "Get", newTab: true });
    expect(bannerCta(UA.windowsChrome, 0, EDXR_TARGETS)).toEqual({ href: EDXR_TARGETS.windows!.href, label: "Get", newTab: true });
  });

  it.each(HEADSETS)("shows nothing in %s's browser", (_name, ua) => {
    expect(bannerCta(ua, 5, EDXR_TARGETS)).toBeNull();
  });

  it("shows nothing on iOS Safari (Apple's own banner), unknown platforms, or a platform without a target", () => {
    expect(bannerCta(UA.iphoneSafari, 5, EDXR_TARGETS)).toBeNull();
    expect(bannerCta(UA.linuxFirefox, 0, EDXR_TARGETS)).toBeNull();
    expect(bannerCta(UA.googlebot, 0, EDXR_TARGETS)).toBeNull();
    expect(bannerCta(UA.windowsChrome, 0, { ...EDXR_TARGETS, windows: null })).toBeNull();
  });

  it("uses a consumer's own Android store link as the fallback", () => {
    const targets = { ...EDXR_TARGETS, android: { href: "https://example.test/get", label: "Get" } };
    expect(bannerCta(UA.androidChrome, 5, targets)?.href).toBe(androidOpenUrl("https://example.test/get"));
  });
});

// The VIVE Browser closes the tab when a page calls this (2026-12-11), and no
// check or try/catch in the page can stop it. Nothing in the package may call it.
describe("no installed-app check", () => {
  it("never calls navigator.getInstalledRelatedApps in any source file", () => {
    const dir = __dirname;
    const sources = readdirSync(dir).filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f));
    expect(sources.length).toBeGreaterThan(0);
    for (const file of sources) {
      const code = readFileSync(join(dir, file), "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/\/\/.*$/gm, "");
      expect({ file, calls: code.includes("getInstalledRelatedApps") }).toEqual({ file, calls: false });
    }
  });
});

describe("dismissal", () => {
  beforeEach(() => sessionStorage.clear());

  it("round-trips through sessionStorage", () => {
    expect(getDismissed()).toBe(false);
    setDismissed();
    expect(getDismissed()).toBe(true);
    expect(sessionStorage.getItem("eab-dismissed")).toBe("1");
  });

  it("fails closed when storage throws (private mode)", () => {
    const spy = jest
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new Error("denied");
      });
    expect(getDismissed()).toBe(false);
    spy.mockRestore();
  });
});
