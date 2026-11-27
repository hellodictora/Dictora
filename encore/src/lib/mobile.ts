import { Capacitor } from "@capacitor/core";
import { encoreMobile } from "./mobile-config";

export const isNativeEncore = () => Capacitor.isNativePlatform();

export async function shareEncore(title: string, path: string) {
  const url = new URL(path, encoreMobile.origin);
  if (url.origin !== encoreMobile.origin) throw new Error("Only Encore links can be shared.");
  if (isNativeEncore()) {
    const { Share } = await import("@capacitor/share");
    await Share.share({ title, url: url.href });
    return "Shared";
  }
  if (navigator.share) {
    await navigator.share({ title, url: url.href });
    return "Shared";
  }
  await navigator.clipboard.writeText(url.href);
  return "Link copied";
}

export async function pickNativePhoto(source: "camera" | "photos"): Promise<File | null> {
  if (!isNativeEncore()) return null;
  const { Camera, CameraResultType, CameraSource } = await import("@capacitor/camera");
  const photo = await Camera.getPhoto({
    source: source === "camera" ? CameraSource.Camera : CameraSource.Photos,
    resultType: CameraResultType.Uri,
    quality: 90,
    correctOrientation: true,
    saveToGallery: false,
  });
  if (!photo.webPath) throw new Error("Photo could not be opened.");
  const blob = await (await fetch(photo.webPath)).blob();
  return new File([blob], `encore-photo.${photo.format}`, {
    type: blob.type || `image/${photo.format}`,
  });
}

export async function nativeHaptic() {
  if (!isNativeEncore()) return;
  const { Haptics, ImpactStyle } = await import("@capacitor/haptics");
  await Haptics.impact({ style: ImpactStyle.Light });
}
