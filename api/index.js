const { createApp } = require('../backend/dist/main');

let handler;
module.exports = async (req, res) => {
  handler ??= createApp().then(async (app) => {
    await app.init();
    return app.getHttpAdapter().getInstance();
  }).catch((error) => {
    handler = undefined;
    throw error;
  });

  let dispatch;
  try {
    dispatch = await handler;
  } catch {
    res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ message: 'Máy chủ chưa sẵn sàng. Hãy thử lại.' }));
    return;
  }
  return dispatch(req, res);
};
