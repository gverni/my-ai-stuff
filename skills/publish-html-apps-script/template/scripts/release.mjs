/**
 * Push the code and publish it to the SAME web app URL every time.
 *
 * First run:  creates a deployment and stores its ID in .webapp-deployment.json.
 * Later runs: redeploys to that stored ID, so the URL never changes.
 *
 * Usage: npm run release
 */
import fs from 'node:fs';
import {
  STATE_FILE, CLASP_FILE, die, readState, runClasp, parseDeploymentId, webAppUrl,
} from './lib.mjs';

if (!fs.existsSync(CLASP_FILE)) die('Missing .clasp.json. Run the publish-html-apps-script scaffold, or `npx clasp create --type standalone`.');

const description = process.argv[2] || `Release ${new Date().toISOString()}`;
const state = readState();

console.log('\n-> Pushing code...\n');
runClasp(['push', '-f']);

let deploymentId = state?.deploymentId;
if (deploymentId) {
  console.log(`\n-> Updating existing deployment ${deploymentId}...\n`);
  runClasp(['deploy', '--deploymentId', deploymentId, '--description', description]);
} else {
  console.log('\n-> Creating the deployment (first release)...\n');
  const out = runClasp(['deploy', '--description', description]);
  deploymentId = parseDeploymentId(out);
  if (!deploymentId) die('Could not parse the deployment ID from clasp output. Run `npx clasp deployments`, then write it to .webapp-deployment.json by hand.');
  fs.writeFileSync(STATE_FILE, JSON.stringify({
    deploymentId, createdAt: new Date().toISOString(),
  }, null, 2) + '\n');
  console.log('Deployment ID saved to .webapp-deployment.json. Keep this file: it keeps the URL stable.');
}

console.log('\n---------------------------------------------');
console.log('  URL:', webAppUrl(deploymentId));
console.log('---------------------------------------------\n');
