import { defineMiddleware } from "astro:middleware";

/**
 * Astro's dev server and @astrojs/node adapter resolve `.well-known`
 * paths as hidden directories, which prevents putting the Apple/Android
 * app association files in `public/`. We instead serve them from
 * `src/pages/well-known/*` and rewrite the canonical `/.well-known/*`
 * paths here so Apple/Google find them at the standard URL.
 */
export const onRequest = defineMiddleware(async (context, next) => {
  const pathname = context.url.pathname;

  if (pathname === "/.well-known/apple-app-site-association") {
    return context.rewrite("/well-known/apple-app-site-association");
  }
  if (pathname === "/.well-known/assetlinks.json") {
    return context.rewrite("/well-known/assetlinks.json");
  }

  return next();
});
