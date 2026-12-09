/**
 * meta-schema (hard): sample.meta.yml has the right shape.
 * Shape only. The portfolio owns the allowed tag values (K23).
 * Also fails a published sample that still has TODO-PLACEHOLDER values,
 * and a generator that has no profile.
 */
import {readFileSync} from 'node:fs';
import {Ajv2020} from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const schema = JSON.parse(readFileSync(new URL('./sample.meta.schema.json', import.meta.url), 'utf8'));
const ajv = new Ajv2020({allErrors: true, strict: false});
addFormats.default ? addFormats.default(ajv) : addFormats(ajv);
const validate = ajv.compile(schema);

function describe(err) {
  const where = err.instancePath ? err.instancePath.slice(1).replace(/\//g, '.') : 'the file';
  switch (err.keyword) {
    case 'required':
      return `Missing required field \`${err.params.missingProperty}\`${err.instancePath ? ` in ${where}` : ''}.`;
    case 'additionalProperties':
      return `Unknown field \`${err.params.additionalProperty}\`${err.instancePath ? ` in ${where}` : ''}. Check the spelling; scores and grades never go in this file.`;
    case 'enum':
      return `\`${where}\` must be one of: ${err.params.allowedValues.join(', ')}.`;
    default:
      return `\`${where}\` ${err.message}.`;
  }
}

/** Validate an already-parsed metadata object. Returns {failures, warnings}. */
export function checkMeta(meta, knownGenerators) {
  const failures = [];
  const warnings = [];
  if (meta === null || typeof meta !== 'object' || Array.isArray(meta)) {
    return {failures: ['sample.meta.yml must be a YAML mapping (key: value pairs).'], warnings};
  }
  if (!validate(meta)) failures.push(...validate.errors.map(describe));
  if (typeof meta.generator === 'string' && !knownGenerators.includes(meta.generator)) {
    failures.push(
      `Unknown generator \`${meta.generator}\`. The kit supports: ${knownGenerators.join(', ')}. A new generator needs a profile before samples can use it.`
    );
  }
  const placeholders = Object.entries(flatten(meta)).filter(([, v]) => typeof v === 'string' && v.includes('TODO-PLACEHOLDER'));
  for (const [k] of placeholders) {
    const msg = `\`${k}\` still holds a TODO-PLACEHOLDER value.`;
    if (meta.status === 'published') failures.push(`${msg} A published sample cannot have placeholders.`);
    else warnings.push(msg);
  }
  return {failures, warnings};
}

function flatten(obj, prefix = '') {
  const out = {};
  for (const [k, v] of Object.entries(obj ?? {})) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) Object.assign(out, flatten(v, key));
    else if (Array.isArray(v)) v.forEach((x, i) => (out[`${key}[${i}]`] = x));
    else out[key] = v;
  }
  return out;
}

export default {
  id: 'meta-schema',
  title: 'sample.meta.yml has the right shape',
  tier: 'hard',
  needs: [],
  async run(ctx) {
    if (ctx.metaErrors.length) return {failures: ctx.metaErrors, warnings: []};
    return checkMeta(ctx.meta, ctx.knownGenerators);
  },
};
