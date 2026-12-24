// For "ilike": finds the text anywhere, with % and _ as ordinary characters
const contains = (value) => `%${String(value).trim().replace(/[\\%_]/g, '\\$&')}%`;

const isUuid = (value) =>
  /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);

const trimmed = (value) => (typeof value === 'string' ? value.trim() : value);

const slugify = (value) =>
  String(value)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

const pick = (source, keys) =>
  Object.fromEntries(
    keys.filter((key) => source?.[key] !== undefined).map((key) => [key, source[key]])
  );

const httpError = (statusCode, message) => Object.assign(new Error(message), { statusCode });

const getPaging = (query, defaultLimit = 20) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(5000, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
};

module.exports = { contains, isUuid, trimmed, slugify, pick, httpError, getPaging };
