/** Print the stable URL without changing anything. Usage: npm run urls */
import { readState, webAppUrl, die } from './lib.mjs';

const state = readState();
if (!state?.deploymentId) die('No deployment yet. Run `npm run release` first.');
console.log(webAppUrl(state.deploymentId));
