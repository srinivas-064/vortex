import { WebSocketServer, WebSocket } from 'ws';

const PORT = Number(process.env.WS_PORT) || 3001;

const wss = new WebSocketServer({ port: PORT });

console.log(`[random-chat] WebSocket server listening on port ${PORT}`);

// Waiting queue of unpaired connections
const waitingQueue: WebSocket[] = [];

// Map each socket to its partner
const partners = new Map<WebSocket, WebSocket>();

wss.on('connection', (ws) => {
  // Try to pair with someone in the queue
  while (waitingQueue.length > 0) {
    const partner = waitingQueue.shift()!;
    // Make sure the partner is still connected
    if (partner.readyState === WebSocket.OPEN) {
      // Pair them
      partners.set(ws, partner);
      partners.set(partner, ws);

      // Notify both that they are paired
      ws.send(JSON.stringify({ type: 'paired' }));
      partner.send(JSON.stringify({ type: 'paired' }));

      setupRelay(ws, partner);
      return;
    }
  }

  // No one available — add to queue
  waitingQueue.push(ws);
  ws.send(JSON.stringify({ type: 'waiting' }));

  ws.on('close', () => {
    // Remove from queue if still waiting
    const idx = waitingQueue.indexOf(ws);
    if (idx !== -1) {
      waitingQueue.splice(idx, 1);
    }
  });
});

function setupRelay(a: WebSocket, b: WebSocket) {
  a.on('message', (data) => {
    if (b.readyState === WebSocket.OPEN) {
      b.send(JSON.stringify({ type: 'message', text: data.toString() }));
    }
  });

  b.on('message', (data) => {
    if (a.readyState === WebSocket.OPEN) {
      a.send(JSON.stringify({ type: 'message', text: data.toString() }));
    }
  });

  a.on('close', () => {
    partners.delete(a);
    partners.delete(b);
    if (b.readyState === WebSocket.OPEN) {
      b.send(JSON.stringify({ type: 'partner_left' }));
      b.close();
    }
  });

  b.on('close', () => {
    partners.delete(a);
    partners.delete(b);
    if (a.readyState === WebSocket.OPEN) {
      a.send(JSON.stringify({ type: 'partner_left' }));
      a.close();
    }
  });
}
