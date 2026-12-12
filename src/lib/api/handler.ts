import { z } from 'zod';
import { requireOrigin, verifiedStaff } from '@/lib/auth/guard';
import { ApiError } from './errors';

type RouteContext = { params: Promise<Record<string, string | undefined>> };
type Handler = (request: Request, context: RouteContext) => Promise<Response>;
const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };

export function result<T>(data: T, status = 200, location?: string) {
  return Response.json({ data }, { status, headers: location ? { ...headers, Location: location } : headers });
}

export function listResult<T>(data: T) {
  return Response.json(data, { headers });
}

export function withErrors(handler: Handler): Handler {
  return async (request, context) => {
    const requestId = crypto.randomUUID();
    try {
      const response = await handler(request, context);
      response.headers.set('X-Request-Id', requestId);
      return response;
    } catch (reason) {
      const error = reason instanceof ApiError ? reason : new ApiError(500, 'INTERNAL_ERROR', 'The request could not be completed.');
      if (error.status >= 500) console.error('API request failed', { requestId, code: error.code, method: request.method });
      return Response.json({ error: { code: error.code, message: error.message, requestId, fieldErrors: error.fieldErrors } },
        { status: error.status, headers: { ...headers, 'X-Request-Id': requestId } });
    }
  };
}

export function librarianRoute(handler: Handler): Handler {
  return withErrors(async (request, context) => {
    if (!['GET', 'HEAD'].includes(request.method)) requireOrigin(request);
    await verifiedStaff();
    return handler(request, context);
  });
}

function validate<T>(schema: z.ZodType<T>, value: unknown, status: 400 | 422): T {
  const parsed = schema.safeParse(value);
  if (parsed.success) return parsed.data;
  const errors = z.flattenError(parsed.error);
  throw new ApiError(status, status === 400 ? 'INVALID_PARAMETERS' : 'VALIDATION_ERROR',
    errors.formErrors[0] ?? 'Check the highlighted fields.', errors.fieldErrors);
}

export function query<T>(request: Request, schema: z.ZodType<T>) {
  const values = new URL(request.url).searchParams;
  if (new Set(values.keys()).size !== values.size) throw new ApiError(400, 'INVALID_PARAMETERS', 'Query parameters cannot be repeated.');
  return validate(schema, Object.fromEntries(values), 400);
}

export async function resourceId(context: RouteContext) {
  return validate(z.uuid(), (await context.params).id, 400);
}

export function mediaType(request: Request) {
  return request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
}

export async function readBody(request: Request, maxBytes: number) {
  const stream = request.body?.getReader();
  if (!stream) return '';
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = '';
  try {
    for (;;) {
      const { done, value } = await stream.read();
      if (done) return text + decoder.decode();
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        await stream.cancel();
        throw new ApiError(422, 'VALIDATION_ERROR', 'The request body is too large.');
      }
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    stream.releaseLock();
  }
}

export async function jsonBody<T>(request: Request, schema: z.ZodType<T>, allowEmpty = false) {
  if (allowEmpty && !mediaType(request) && !await readBody(request, 20_000)) return validate(schema, {}, 422);
  if (mediaType(request) !== 'application/json') throw new ApiError(415, 'JSON_REQUIRED', 'Send an application/json request.');
  const raw = await readBody(request, 20_000);
  if (allowEmpty && !raw) return validate(schema, {}, 422);
  let value: unknown;
  try { value = JSON.parse(raw); }
  catch { throw new ApiError(400, 'INVALID_JSON', 'The request body is not valid JSON.'); }
  return validate(schema, value, 422);
}
