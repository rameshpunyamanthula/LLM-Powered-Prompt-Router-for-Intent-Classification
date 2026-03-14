import fs from 'fs';
import path from 'path';

const LOG_FILE = path.resolve('route_log.jsonl');

export function logRouteEvent(event) {
  const line = JSON.stringify(event) + '\n';
  fs.appendFile(LOG_FILE, line, (err) => {
    if (err) {
      console.error('Failed to write to route_log.jsonl:', err.message);
    }
  });
}
