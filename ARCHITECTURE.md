# Architecture

## Diagram
Customer/Restaurant/Rider -> Express API -> In-memory stores (users, orders, riders, offers)
READY order -> Async dispatch queue (setImmediate, never in HTTP request) -> Nearest rider offer (30s expiry) -> Accept checks capacity + no double assignment
Rider ping every 5s -> Location store -> SSE gateway -> Customer tracking + ETA
Payment provider -> Signed webhook (HMAC SHA256) -> Idempotent processing -> Order paid

## Data model
User: id, email, role (customer/restaurant/rider/admin)
Order: id, customer_id, restaurant_id, status, total, items, pickup, drop, rider_id, paid
Rider: id, capacity, activeOrders, location {lat,lng}, lastSeen, online
Offer: id, order_id, rider_id, expires, status

## Trade-offs
In-memory Maps for one deployable and fast tests; production would use Postgres + Redis GEO for locations and a real queue (BullMQ/SQS).
Haversine for nearest rider; ETA from distance / avg speed.
Double assignment prevented by checking rider_id and offer status synchronously before assigning, and capacity check on accept.
Rider silent 60s is treated offline in dispatch filter.
Late accept after timeout is rejected with 409 because offer is EXPIRED.
Location writes scale by keeping only latest ping per rider, not history.
