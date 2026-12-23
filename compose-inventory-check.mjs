import { readdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const names = ['Dockerfile', 'compose.yaml', 'compose.yml', 'docker-compose.yaml', 'docker-compose.yml'];

export function audit(root, report) {
  const config = report?.config_contents;
  if (typeof report?.has_docker !== 'boolean' || !config || typeof config !== 'object' || Array.isArray(config))
    throw new TypeError('Expected has_docker (boolean) and config_contents (object).');

  const local = new Set(readdirSync(root, { withFileTypes: true }).filter(entry => entry.isFile()).map(entry => entry.name));
  const expected = names.filter(name => local.has(name));
  const reported = names.filter(name => Object.hasOwn(config, name));
  return {
    expected, reported,
    missing: expected.filter(name => !reported.includes(name)),
    unexpected: reported.filter(name => !local.has(name)),
    expectedDocker: expected.length > 0,
    reportedDocker: report.has_docker,
  };
}

export function main(args, out = console.log, err = console.error) {
  if (args.length !== 2) {
    err('Usage: node compose-inventory-check.mjs FIXTURE_ROOT REPORT_JSON');
    return 2;
  }
  try {
    const [root, reportPath] = args;
    const result = audit(root, JSON.parse(readFileSync(reportPath, 'utf8')));
    out(JSON.stringify(result, null, 2));
    return result.missing.length || result.unexpected.length || result.expectedDocker !== result.reportedDocker ? 1 : 0;
  } catch (error) {
    err(error.message);
    return 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  process.exitCode = main(process.argv.slice(2));
