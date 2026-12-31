export async function onRequest(context) {
  const page = await fetch(new URL("/404.html", context.request.url));
  return new Response(page.body, {
    status: 404,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}
