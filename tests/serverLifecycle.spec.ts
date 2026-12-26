/**
 * Responsibility: pin the server startup lifecycle contract (CAL-20).
 *
 * Pedagogical decision: a pure lifecycle test at the bottom of the pyramid —
 * no HTTP requests — proving `listen()` rejects a failed bind instead of leaking
 * an uncaught 'error' event. It uses an OS-assigned ephemeral port (port 0) to
 * avoid colliding with the shared webServer or a fixed port.
 */
import { connect, type AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { expect, test } from '@playwright/test';
import { createCalculatorServer } from '../src/calculatorHttpServer.js';

function sendRawHttpRequest(port: number, rawRequest: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const socket = connect(port, '127.0.0.1', () => {
      socket.write(rawRequest);
    });
    socket.setTimeout(2_000, () => {
      socket.destroy(new Error('Raw HTTP request timed out waiting for server response.'));
    });
    let response = '';
    socket.setEncoding('utf8');
    socket.on('data', (chunk) => {
      response += chunk;
    });
    socket.on('end', () => resolve(response));
    socket.on('error', reject);
  });
}

test.describe('CalculatorServer lifecycle', () => {
  test('listen() resolves on a successful bind and close() releases the port', async () => {
    const server = createCalculatorServer({ host: '127.0.0.1', port: 0 });

    await expect(server.listen()).resolves.toBeUndefined();
    expect(server.server.listening).toBe(true);

    await server.close();
    expect(server.server.listening).toBe(false);
  });

  test('listen() rejects when the port is already in use, without leaking a server', async () => {
    const first = createCalculatorServer({ host: '127.0.0.1', port: 0 });
    await first.listen();
    const { port } = first.server.address() as AddressInfo;

    // A second server bound to the same host/port must reject (EADDRINUSE)
    // rather than emit an uncaught 'error' — the promise owns the failure.
    const second = createCalculatorServer({ host: '127.0.0.1', port });
    await expect(second.listen()).rejects.toThrow(/EADDRINUSE/);

    // The failed second server never started listening (no leak), and the
    // first is still the sole owner of the port until we release it.
    expect(second.server.listening).toBe(false);
    expect(first.server.listening).toBe(true);

    await first.close();
  });

  test('returns 400 for a malformed request URL without crashing the server', async () => {
    const server = createCalculatorServer({ host: '127.0.0.1', port: 0 });
    await server.listen();
    const { port } = server.server.address() as AddressInfo;

    try {
      const rawResponse = await sendRawHttpRequest(
        port,
        'GET http://[::1 HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n',
      );
      const [headerSection = '', bodySection = ''] = rawResponse.split('\r\n\r\n');

      expect(headerSection.split('\r\n')[0]).toContain('400');
      expect(JSON.parse(bodySection)).toEqual({
        error: 'Bad Request',
        details: ['Request URL is malformed.'],
      });

      const health = await fetch(`http://127.0.0.1:${port}/health`);
      expect(health.status).toBe(200);
      expect(await health.json()).toEqual({ status: 'ok' });
    } finally {
      await server.close();
    }
  });

  test('serves static assets regardless of process.cwd()', async () => {
    const originalCwd = process.cwd();
    const server = createCalculatorServer({ host: '127.0.0.1', port: 0 });
    await server.listen();
    const { port } = server.server.address() as AddressInfo;

    try {
      process.chdir(tmpdir());

      const htmlResponse = await fetch(`http://127.0.0.1:${port}/`);
      expect(htmlResponse.status).toBe(200);
      expect(await htmlResponse.text()).toContain('<title>Calculator Screenplay BDD</title>');

      const scriptResponse = await fetch(`http://127.0.0.1:${port}/uiController.js`);
      expect(scriptResponse.status).toBe(200);
      expect(await scriptResponse.text()).toContain('submitCalculation');

      const cssResponse = await fetch(`http://127.0.0.1:${port}/styles.css`);
      expect(cssResponse.status).toBe(200);
    } finally {
      process.chdir(originalCwd);
      await server.close();
    }
  });
});
