/**
 * Brand mark rendered by next/og for generated app icons. Mirrors
 * public/favicon.svg: a house on a deep-emerald tile.
 */
export function AppIconArt({ size, rounded = true }: { size: number; rounded?: boolean }) {
  const glyph = Math.round(size * 0.58);
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #059669 0%, #064e3b 100%)",
        borderRadius: rounded ? size * 0.22 : 0,
      }}
    >
      <svg width={glyph} height={glyph} viewBox="0 0 32 32">
        <path d="M16 6L6 14H10V24H14V18H18V24H22V14H26L16 6Z" fill="#ffffff" />
        <circle cx="16" cy="11" r="1.5" fill="#34d399" />
      </svg>
    </div>
  );
}
