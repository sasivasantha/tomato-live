# Tomato Live Backend
Live: https://tomato-live-2.onrender.com
Docs: https://tomato-live-2.onrender.com/docs

## Setup
npm install
cp .env.example .env
npm start

## Env
PORT=10000
JWT_SECRET=tomato-secret-123
WEBHOOK_SECRET=whsec_aiopen_r2_test
EVAL_ENABLED=true

## Test logins
Use POST /api/eval/actors to create riders/restaurants/customers with tokens.
Or POST /api/auth/register {email,password,role}

## Endpoints
POST /api/orders (Idempotency-Key header)
POST /api/orders/:id/status
GET /api/orders/:id
GET /api/orders/:id/track (SSE)
POST /api/riders/:id/location
GET /api/riders/:id/offers
POST /api/riders/:id/offers/:offerId/accept
POST /api/payments/webhook (X-Signature HMAC)
POST /api/support/ask
POST /api/eval/actors

## Features
M1 Auth JWT roles, M2 State machine + idempotency, M3 Location + 60s offline, M4 Async dispatch queue, nearest rider, 30s offer expiry, capacity, no double assignment, M5 SSE tracking + ETA, M6 Signed idempotent webhook, M7 Grounded AI support from real order data.

## AI usage log
Used AI to help write and debug backend code. I tested health, orders, dispatch and tracking myself and understand the flow.
