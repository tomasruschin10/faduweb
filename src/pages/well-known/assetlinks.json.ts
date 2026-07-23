import type { APIRoute } from "astro";

export const prerender = false;

const ANDROID_PACKAGE = "dev.millionsolutions.faduapp";

/**
 * Android App Links descriptor. Served at
 * https://muyapp.com/.well-known/assetlinks.json via the middleware
 * rewrite. Replace REPLACE_WITH_PRODUCTION_SHA256 with the SHA-256
 * fingerprint of the production signing keystore before shipping.
 */
export const GET: APIRoute = () => {
  const body = [
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: ANDROID_PACKAGE,
        sha256_cert_fingerprints: ["1B:49:66:AD:6D:1F:D8:F0:06:C6:62:3F:0B:F6:07:5D:98:F6:E8:6F:CE:A7:37:F9:AD:1B:30:0D:A5:F2:2D:95"],
      },
    },
  ];

  return new Response(JSON.stringify(body), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
