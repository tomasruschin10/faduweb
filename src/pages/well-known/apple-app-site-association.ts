import type { APIRoute } from "astro";

export const prerender = false;

const APPLE_TEAM_ID = "D9446CQ8S2";
const IOS_BUNDLE_ID = "dev.millionsolutions.faduapp";

/**
 * Universal links descriptor. Apple looks this up at
 * https://muyapp.com/.well-known/apple-app-site-association (no extension,
 * must be application/json) — the middleware rewrites that canonical URL
 * to this endpoint.
 */
export const GET: APIRoute = () => {
  const body = {
    applinks: {
      apps: [],
      details: [
        {
          appID: `${APPLE_TEAM_ID}.${IOS_BUNDLE_ID}`,
          paths: [
            "/opinion/*",
            "/materia/*",
            "/subject/*",
            "/oferta/*",
            "/job/*",
            "/download",
            "/abrir",
          ],
        },
      ],
    },
  };

  return new Response(JSON.stringify(body), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
