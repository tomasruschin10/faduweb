import type { APIRoute } from "astro";

// OG image dinámica en SVG.
// Convención de URL:
//   /og/blog/<título>  → card para posts del blog
//   /og/carrera/<título> → card para carreras
//   /og/materia/<título> → card para materias
//   /og/<cualquier cosa> → card genérica
// El título llega como parte de la ruta, URL-encoded (space → %20, acentos ok).

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// Envuelve texto en múltiples líneas de un ancho máximo aproximado.
function wrapText(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    if ((current + " " + w).trim().length > maxChars) {
      if (current) lines.push(current.trim());
      current = w;
      if (lines.length >= maxLines - 1) break;
    } else {
      current = (current + " " + w).trim();
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current.trim());
  }
  // Si hay más texto, indicar con elipsis
  if (lines.length === maxLines && current && words.indexOf(current.split(" ").pop() || "") < words.length - 1) {
    lines[lines.length - 1] = lines[lines.length - 1] + "…";
  }
  return lines;
}

export const GET: APIRoute = ({ params }) => {
  const slugParam = params.slug || "";
  const parts = (Array.isArray(slugParam) ? slugParam.join("/") : slugParam).split("/");
  const type = parts[0] || "pagina";
  const rawTitle = decodeURIComponent(parts.slice(1).join("/") || "Muy App");
  const title = rawTitle.replace(/-/g, " ");

  const typeLabel: Record<string, string> = {
    blog: "GUÍA · BLOG MUY APP",
    carrera: "CARRERA UBA · MUY APP",
    materia: "MATERIA UBA · MUY APP",
    facultad: "FACULTAD UBA · MUY APP",
    universidad: "UNIVERSIDAD · MUY APP",
    herramienta: "HERRAMIENTA GRATIS · MUY APP",
    calculadora: "CALCULADORA · MUY APP",
    simulador: "SIMULADOR · MUY APP",
    comparador: "COMPARADOR · MUY APP",
    ranking: "RANKING · MUY APP",
    carrera_hub: "GUÍA DE CARRERA · MUY APP",
    pagina: "MUY APP · UBA",
  };
  const label = typeLabel[type] ?? typeLabel.pagina;

  const titleLines = wrapText(title, 26, 4);
  const titleTspans = titleLines
    .map((line, i) => `<tspan x="80" dy="${i === 0 ? 0 : 88}">${escapeXml(line)}</tspan>`)
    .join("");

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#EB5E29"/>
      <stop offset="1" stop-color="#D85A30"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1120" height="550" x="40" y="40" rx="32" fill="white"/>
  <text x="80" y="140" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="22" font-weight="600" fill="#EB5E29" letter-spacing="2">${escapeXml(label)}</text>
  <text x="80" y="260" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="76" font-weight="800" fill="#1a1a1a" letter-spacing="-1.5">${titleTspans}</text>
  <g transform="translate(80, 540)">
    <rect width="48" height="48" rx="10" fill="#EB5E29"/>
    <text x="24" y="33" text-anchor="middle" font-family="-apple-system, sans-serif" font-size="24" font-weight="800" fill="white">M</text>
    <text x="68" y="34" font-family="-apple-system, sans-serif" font-size="26" font-weight="700" fill="#1a1a1a">Muy App</text>
    <text x="68" y="60" font-family="-apple-system, sans-serif" font-size="18" fill="#6b7280">muyapp.com · 20 mil estudiantes UBA</text>
  </g>
</svg>`;

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400, immutable",
    },
  });
};
