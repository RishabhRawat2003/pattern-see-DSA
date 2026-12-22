import { ImageResponse } from "next/og";
import { site } from "@/lib/site";

export const ogSize = { width: 1200, height: 630 };

/** The ∇ mark drawn as a shape, so it never depends on a downloaded font. */
export function LogoMark({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path d="M3 5h18L12 20.5z" fill="none" stroke={color} strokeWidth="2.4" strokeLinejoin="round" />
    </svg>
  );
}

/** Shared 1200×630 share card in the site's dark editorial style. */
export function ogCard({
  kicker,
  title,
  subtitle,
  footer,
}: {
  kicker: string;
  title: string;
  subtitle?: string;
  footer?: string;
}) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#100f0e",
          color: "#f4ece1",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 28, color: "#e8b15a", letterSpacing: 4 }}>
          <LogoMark size={34} color="#e8b15a" />
          {`${site.name.toUpperCase()} · ${kicker.toUpperCase()}`}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: title.length > 48 ? 60 : 72, lineHeight: 1.08, maxWidth: 1000 }}>{title}</div>
          {subtitle ? (
            <div style={{ marginTop: 24, fontSize: 28, lineHeight: 1.4, color: "#b9ab99", maxWidth: 940 }}>
              {subtitle.length > 150 ? `${subtitle.slice(0, 147)}…` : subtitle}
            </div>
          ) : null}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, color: "#8a7f72" }}>
          <div style={{ display: "flex" }}>{footer ?? ""}</div>
          <div style={{ display: "flex" }}>{site.url.replace(/^https?:\/\//, "")}</div>
        </div>
      </div>
    ),
    ogSize,
  );
}
