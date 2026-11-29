export async function handleAuthPopupRequest(_req: Request): Promise<Response> {
  const html = `<!doctype html>
<html>
  <head><meta charset="utf-8"><title>Sign in</title></head>
  <body>
    <script>
      if (window.opener) {
        window.opener.postMessage({ source: "grok-auth-popup", token: null }, window.location.origin);
      }
      window.close();
    </script>
  </body>
</html>`;
  return new Response(html, {
    status: 200,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}
