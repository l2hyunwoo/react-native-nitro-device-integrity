import { createServer } from 'node:http';

const MAX_BODY_BYTES = 64 * 1024;

async function readJson(request) {
  let body = '';
  for await (const chunk of request.setEncoding('utf8')) {
    body += chunk;
    if (body.length > MAX_BODY_BYTES)
      throw new SyntaxError('Body is too large');
  }
  const value = JSON.parse(body || '{}');
  if (typeof value !== 'object' || value === null)
    throw new SyntaxError('Not an object');
  return value;
}

/** Serves each route as `POST` with a JSON body and a JSON answer. */
export function createHttpServer(routes) {
  return createServer(async (request, response) => {
    const send = (status, body) => {
      response.writeHead(status, { 'content-type': 'application/json' });
      response.end(JSON.stringify(body));
    };
    const route = request.method === 'POST' && routes[request.url];
    if (!route) return send(404, { error: 'Not found' });
    try {
      const reply = await route(await readJson(request));
      send(reply.ok === false ? 403 : 200, reply);
    } catch (error) {
      if (error instanceof SyntaxError)
        return send(400, { error: error.message });
      console.error(error);
      send(500, { error: 'Server error' });
    }
  });
}

export const routesOf = (service) => ({
  '/challenge': service.issueChallenge,
  '/app-attest/challenge': service.issueKeyChallenge,
  '/app-attest/keys': service.registerKey,
  '/protected': service.protectedRequest,
});
