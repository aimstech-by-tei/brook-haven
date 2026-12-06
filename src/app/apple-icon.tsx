import { ImageResponse } from "next/og";
import { AppIconArt } from "@/components/brand/AppIconArt";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** iOS home-screen icon. iOS applies its own rounding, so the tile is square. */
export default function AppleIcon() {
  return new ImageResponse(<AppIconArt size={180} rounded={false} />, size);
}
