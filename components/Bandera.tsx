// SVG flags: emoji flags render as two letters or empty boxes on Windows and in headless Chrome
// (PROVEN in a screenshot, 2026-12-08), so the three countries get drawn flags.

type Props = { code: string; className?: string; title?: string };

const ESTRELLA = "M0,-1 L0.2245,-0.309 L0.951,-0.309 L0.363,0.118 L0.588,0.809 L0,0.382 L-0.588,0.809 L-0.363,0.118 L-0.951,-0.309 L-0.2245,-0.309 Z";

export function Bandera({ code, className = "h-6 w-9", title }: Props) {
  const etiqueta = title ?? ({ VE: "Bandera de Venezuela", CO: "Bandera de Colombia", AR: "Bandera de Argentina" }[code] || code);
  return (
    <svg viewBox="0 0 30 20" className={`${className} shrink-0 overflow-hidden rounded-[4px] shadow-[0_0_0_1px_rgb(11_37_69/0.15)]`} role="img" aria-label={etiqueta}>
      {code === "CO" && (
        <>
          <rect width="30" height="10" fill="#FCD116" />
          <rect y="10" width="30" height="5" fill="#003893" />
          <rect y="15" width="30" height="5" fill="#CE1126" />
        </>
      )}
      {code === "VE" && (
        <>
          <rect width="30" height="6.67" fill="#FFCC00" />
          <rect y="6.67" width="30" height="6.67" fill="#00247D" />
          <rect y="13.33" width="30" height="6.67" fill="#CF142B" />
          {Array.from({ length: 8 }, (_, i) => {
            const a = Math.PI * (0.9 - (0.8 * i) / 7);
            return (
              <path key={i} d={ESTRELLA} fill="#fff" transform={`translate(${15 + 5.2 * Math.cos(a)} ${13.6 - 5.2 * Math.sin(a)}) scale(0.62)`} />
            );
          })}
        </>
      )}
      {code === "AR" && (
        <>
          <rect width="30" height="20" fill="#74ACDF" />
          <rect y="6.67" width="30" height="6.67" fill="#fff" />
          <circle cx="15" cy="10" r="2.1" fill="#F6B40E" stroke="#85340A" strokeWidth="0.3" />
        </>
      )}
    </svg>
  );
}
