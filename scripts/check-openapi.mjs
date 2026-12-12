import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

const document = parse(readFileSync('docs/openapi.yaml', 'utf8'));
assert.match(document.openapi, /^3\.1\./);
assert.equal(document.servers[0].url, '/api/v1');

function references(value) {
  if (Array.isArray(value)) return value.forEach(references);
  if (!value || typeof value !== 'object') return;
  if (value.$ref) {
    const pieces = value.$ref.split('/');
    assert.equal(pieces.shift(), '#');
    assert.notEqual(pieces.reduce((node, part) => node?.[part], document), undefined, 'Unresolved ' + value.$ref);
  }
  Object.values(value).forEach(references);
}

references(document);
const routes = new Map();
for (const file of readdirSync('src/app/api/v1', { recursive: true }).filter(name => /(^|[\\/])route\.ts$/.test(name))) {
  const suffix = file.split(/[\\/]/).slice(0, -1).map(segment => segment.replace(/^\[(.+)\]$/, '{$1}')).join('/');
  const content = readFileSync(join('src/app/api/v1', file), 'utf8');
  routes.set('/' + suffix, [...content.matchAll(/export (?:const|function) (GET|POST|PATCH|DELETE)\b/g)].map(match => match[1].toLowerCase()).sort());
}

assert.deepEqual([...routes.keys()].sort(), Object.keys(document.paths).sort());
for (const [path, methods] of routes) {
  const definitions = document.paths[path];
  assert.deepEqual(Object.keys(definitions).sort(), methods, path);
  for (const method of methods) {
    const operation = definitions[method];
    assert.ok(operation.summary && Object.keys(operation.responses).length > 0, method + ' ' + path);
    if (path.includes('{id}')) assert.ok(operation.parameters.some(param => param.name === 'id' && param.in === 'path' && param.required));
  }
}
console.log('OpenAPI 3.1 references and route methods validated (' + routes.size + ' paths).');
