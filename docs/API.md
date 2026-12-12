# REST API

Use the same-origin `/api/v1` API and [OpenAPI contract](openapi.yaml). JSON uses camelCase. Successful data operations return `data`. List operations add `meta` with page, pageSize, total, and totalPages. A 400 identifies malformed JSON, path or query. A 422 identifies parsed input that fails field or business checks. A 409 is a conflict with persisted state. Private API responses include `Cache-Control: private, no-store` and `X-Request-Id`.

```json
{"error":{"code":"BOOK_ALREADY_BORROWED","message":"This copy already has an active loan.","requestId":"<request-id>"}}
```

1. Start the isolated local Supabase stack and Next.js using the README.
2. Use the browser login form with a provisioned local staff account. For Postman, send a local `POST /api/v1/auth/sign-in` as `x-www-form-urlencoded` with `email` and `password`. Set the exact configured local Origin and use the Postman cookie jar on the same hostname. Disable syncing of collections or variables that carry credentials. Use cookie-jar storage for all response cookies, including chunked session cookies.
3. Use that cookie jar for data requests. For POST, PATCH and DELETE use the same Origin as the application. JSON writes set `Content-Type: application/json`. `POST /loans/{id}/return` accepts an empty body or `{}`.
4. Sign out with a POST to `/api/v1/auth/sign-out`. The local session cookies expire. Discard the cookie jar once testing is finished.

Public liveness example:

```sh
curl http://localhost:3000/api/v1/health
```

Authenticated example paths include `GET /api/v1/books?q=harbor&year=2021&availability=available&page=1` and `GET /api/v1/loans?status=active`. Active includes overdue. Archived book detail returns 404. Its dedicated history URI remains available. Use the stored book and borrower IDs to create a loan; omit dueDate to use the default. Backend processing does not consume a borrower portal identity.

Sample write body:

```json
{"accessionCode":"LH-3010","title":"A Field Guide to Cloud Gardens","author":"Tarin Moss","publicationYear":2018,"category":"Science"}
```
