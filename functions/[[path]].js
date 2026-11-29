export async function onRequest(context) {
  const url = new URL(context.request.url);

  // 1. Strip legacy /frontend/ prefix if present
  if (url.pathname.startsWith('/frontend')) {
    const cleanPath = url.pathname.replace(/^\/frontend/, '') || '/';
    return Response.redirect(new URL(cleanPath + url.search, url.origin), 302);
  }

  // 2. Fetch the requested asset
  let response = await context.env.ASSETS.fetch(context.request);

  // 3. Prevent any 308 redirect loops on clean HTML routes
  if (response.status === 308 || response.status === 404) {
    if (!url.pathname.includes('.')) {
      const htmlUrl = new URL(url.pathname.replace(/\/$/, '') + '.html' + url.search, url.origin);
      const htmlResponse = await context.env.ASSETS.fetch(new Request(htmlUrl, context.request));
      if (htmlResponse.status === 200) {
        return htmlResponse;
      }
    }
  }

  return response;
}
