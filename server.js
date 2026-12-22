const express = require('express');
const app = express();
app.use(express.json());

let riders = [];
let orders = [];
let queue = []; // Queue - Order line lo untundi
let sseClients = {}; // Live tracking clients

function getDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2)*Math.sin(dLat/2) + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)*Math.sin(dLon/2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function notifyClients(orderId, data) {
  if (sseClients[orderId]) {
    sseClients[orderId].forEach(res => {
      try { res.write(`data: ${JSON.stringify(data)}\n\n`); } catch(e) {}
    });
  }
}

// DISPATCH WORKER - Background lo prathi 1 sec ki nadustundi
setInterval(() => {
  if (queue.length === 0) return;
  let order = queue.shift();
  if (order.status !== 'ready') return;

  let freeRiders = riders.filter(r => r.current_load < r.max_load);
  freeRiders.sort((a,b) =>
    getDistance(order.restaurant_lat, order.restaurant_lng, a.lat, a.lng) -
    getDistance(order.restaurant_lat, order.restaurant_lng, b.lat, b.lng)
  );

  if (freeRiders.length === 0) { queue.push(order); return; }

  let selected = freeRiders[0];
  selected.current_load += 1;
  if (selected.current_load >= selected.max_load) selected.status = 'busy';
  order.status = 'assigned';
  order.rider_id = selected.id;
  console.log(`Order ${order.id} -> Rider ${selected.id}`);
  notifyClients(order.id, order);
}, 1000);

// APIs
app.get('/', (req, res) => res.json({ message: "Tomato Live Backend Running!" }));

app.post('/riders', (req, res) => {
  const rider = { ...req.body, status: 'free', current_load: 0, max_load: 2 };
  riders.push(rider);
  res.json(rider);
});

app.post('/riders/:id/location', (req, res) => {
  const rider = riders.find(r => r.id === req.params.id);
  if (rider) { rider.lat = req.body.lat; rider.lng = req.body.lng; }
  let order = orders.find(o => o.rider_id === req.params.id && o.status !== 'delivered');
  if (order && rider) notifyClients(order.id, { rider_location: { lat: rider.lat, lng: rider.lng }, status: order.status });
  res.json({ ok: true });
});

app.post('/orders', (req, res) => {
  const order = { ...req.body, status: 'created' };
  orders.push(order);
  res.json({ message: "Order received", order });
});

app.post('/orders/:id/ready', (req, res) => {
  const order = orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: "Order not found" });
  order.status = 'ready';
  queue.push(order);
  res.json({ message: "Order in dispatch queue", order });
});

app.get('/orders/:id/tracking', (req, res) => {
  const order = orders.find(o => o.id === req.params.id);
  const rider = riders.find(r => r.id === order?.rider_id);
  if (!order || !rider) return res.json({ message: "Not assigned yet", order });
  const distance = getDistance(rider.lat, rider.lng, order.customer_lat, order.customer_lng);
  const etaMinutes = Math.round((distance / 30) * 60);
  res.json({ order_id: order.id, status: order.status, rider_location: { lat: rider.lat, lng: rider.lng }, distance_km: distance.toFixed(2), eta_minutes: etaMinutes });
});

app.get('/orders/:id/tracking/stream', (req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'Connection': 'keep-alive' });
  const id = req.params.id;
  if (!sseClients[id]) sseClients[id] = [];
  sseClients[id].push(res);
  req.on('close', () => { sseClients[id] = sseClients[id].filter(r => r !== res); });
});

// PORT FIX - Render kosam idi compulsory
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("Server running on " + PORT));
