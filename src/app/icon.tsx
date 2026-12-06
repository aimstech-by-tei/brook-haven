import { ImageResponse } from "next/og";
import { AppIconArt } from "@/components/brand/AppIconArt";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

/** 512px PNG icon used by the web app manifest (install on phone/desktop). */
export default function Icon() {
  return new ImageResponse(<AppIconArt size={512} />, size);
}
