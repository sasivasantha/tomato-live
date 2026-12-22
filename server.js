const express = require('express');
const app = express();
const PORT = process.env.PORT || 10000;

app.get('/', (req, res) => {
  res.send(`
  <html><head><title>Tomato Live - Gajwel</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>body{font-family:sans-serif;background:#fff5f5;text-align:center;padding:20px} .card{background:white;padding:20px;border-radius:15px;box-shadow:0 4px 15px #00000020;max-width:400px;margin:auto} h1{color:#e53935} .price{font-size:48px;color:green;font-weight:bold} button{background:#e53935;color:white;border:none;padding:12px 25px;border-radius:25px;font-size:16px}</style>
  </head><body>
  <div class="card"><h1>🍅 Tomato Live - Gajwel</h1>
  <p>Today Mandi Price</p><div class="price">₹ 18 / kg</div>
  <p>📍 Gajwel Mandi, Telangana</p>
  <p>🕒 Updated: Just Now</p>
  <button onclick="alert('Order Received!')">Order Now</button>
  <p style="margin-top:20px;color:green">✅ Backend Live Running</p>
  </div></body></html>`);
});
app.get('/api', (req, res) => res.json({message:"Tomato Live Backend Running!"}));
app.listen(PORT, ()=> console.log('Running on '+PORT));
