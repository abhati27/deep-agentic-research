// Minimal Server-Sent Events writer. One of these wraps each streaming
// response so the rest of the code can just call stream.send('activity', {...}).

export function createStream(req, res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    // Disable proxy buffering so events actually flush as they're written.
    'X-Accel-Buffering': 'no',
  });
  // Prime the connection.
  res.write(': connected\n\n');

  let closed = false;
  const controller = new AbortController();

  const onClose = () => {
    if (closed) return;
    closed = true;
    controller.abort();
    clearInterval(keepAlive);
  };
  // Listen on the RESPONSE, not the request: for a POST, `req` emits 'close'
  // as soon as its body has been read (~immediately), which would abort the
  // stream before it starts. `res` 'close' fires only when the client actually
  // disconnects.
  res.on('close', onClose);

  // Comment pings keep intermediaries from dropping an idle connection.
  const keepAlive = setInterval(() => {
    if (!closed) res.write(': ping\n\n');
  }, 15000);

  return {
    signal: controller.signal,
    get closed() {
      return closed;
    },
    send(event, data) {
      if (closed) return;
      res.write(`event: ${event}\n`);
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    },
    close() {
      if (closed) return;
      clearInterval(keepAlive);
      closed = true;
      res.end();
    },
  };
}
