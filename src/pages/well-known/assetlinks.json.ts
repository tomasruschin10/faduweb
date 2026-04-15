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
        sha256_cert_fingerprints: ["REPLACE_WITH_PRODUCTION_SHA256"],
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
