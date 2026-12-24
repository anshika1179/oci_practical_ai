let app = null;
let bootError = null;

try {
  const mod = await import('../server/src/index.js');
  app = mod.default;
} catch (error) {
  bootError = error;
}

export default function handler(req, res) {
  if (bootError) {
    res.statusCode = 500;
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({
      message: String(bootError && bootError.message),
      stack: String(bootError && bootError.stack).slice(0, 3000)
    }));
    return;
  }
  return app(req, res);
}
