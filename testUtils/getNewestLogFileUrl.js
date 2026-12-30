import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// cwd-relative, the same directory src/logger.js writes to
const LOG_DIR = './logs';

export default function getNewestLogFileUrl () {
  // file names are log-YYYY-MM-DD-HH.log, so they sort chronologically
  const newestLogFile = readdirSync(LOG_DIR)
    .filter((file) => file.endsWith('.log'))
    .sort()
    .at(-1);

  if (!newestLogFile) throw new Error(`no .log file found in ${LOG_DIR}`);

  return pathToFileURL(resolve(LOG_DIR, newestLogFile));
}
