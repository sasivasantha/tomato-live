const express=require('express');
const crypto=require('crypto');
const jwt=require('jsonwebtoken');
const cors=require('cors');
const app=express();
const PORT=process.env.PORT||10000;
const JWT_SECRET=process.env.JWT_SECRET||'tomato-secret-dev';
const WEBHOOK_SECRET=process.env.WEBHOOK_SECRET||'whsec_aiopen_r2_test';
app.use(cors());
app.use('/api/payments/webhook',express.raw({type:'*/*'}));
app.use(express.json());
const users=new Map(),orders=new Map(),riders=new Map(),offers=new Map(),idemp=new Map(),processedPayments=new Set(),sseClients=new Map();
let seq=1;
const uid=()=> 'id_'+Date.now().toString(36)+'_'+(seq++).toString(36)+Math.random().toString(36).slice(2,6);
const err=(res,code,msg)=>res.status(code).json({error:{code,message:msg}});
const hav=(a,b)=>{const R=6371,dLat=(b.lat-a.lat)*Math.PI/180,dLng=(b.lng-a.lng)*Math.PI/180,x=Math.sin(dLat/2)**2+Math.cos(a.lat*Math.PI/180)*Math.cos(b.lat*Math.PI/180)*Math.sin(dLng/2)**2;return 2*R*Math.asin(Math.sqrt(x))};
const etaMin=(km)=>Math.max(2,Math.round(km/0.5));
function sign(u){return jwt.sign({id:u.id,role:u.role,email:u.email},JWT_SECRET,{expiresIn:'7d'})}
function auth(req,res,next){const h=req.headers.authorization;if(!h) return err(res,401,'Missing token');try{req.user=jwt.verify(h.replace('Bearer ',''),JWT_SECRET);next()}catch{err(res,401,'Invalid token')}}
function optAuth(req,res,next){const h=req.headers.authorization;if(h){try{req.user=jwt.verify(h.replace('Bearer ',''),JWT_SECRET)}catch{}}next()}
function requireRole(...roles){return(req,res,next)=>{if(!req.user||!roles.includes(req.user.role))return err(res,403,'Forbidden');next()}}
app.post('/api/auth/register',(req,res)=>{const{email,password,role,name}=req.body||{};if(!email||!password||!role)return err(res,400,'email, password, role required');const id=uid();const u={id,email,password,role,name:name||email};users.set(id,u);res.status(201).json({id,token:sign(u),role,email})});
app.post('/api/auth/login',(req,res)=>{const{email,password}=req.body||{};for(const u of users.values()){if(u.email===email&&u.password===password)return res.json({id:u.id,token:sign(u),role:u.role})}return err(res,401,'Invalid credentials')});
app.get('/',(req,res)=>res.json({message:'Tomato Live Backend Running!',docs:'/docs'}));
app.get('/health',(req,res)=>res.json({ok:true,orders:orders.size,riders:riders.size}));
app.post('/api/eval/actors',(req,res)=>{if(process.env.EVAL_ENABLED==='false')return err(res,403,'Eval disabled');const{riders:nR=0,restaurants:nRe=0,customers:nC=0,near={lat:17.385,lng:78.4867},rider_capacity=2}=req.body||{};const mk=(role,lat,lng,cap)=>{const id=uid();const u={id,email:`${role}_${id}@test.com`,password:'test',role};users.set(id,u);const t=sign(u);if(role==='rider'){riders.set(id,{id,capacity:cap,activeOrders:0,location:{lat:lat+(Math.random()-0.5)*0.02,lng:lng+(Math.random()-0.5)*0.02},lastSeen:Date.now(),online:true})}return{id,token:t,capacity:role==='rider'?cap:undefined}};const out={riders:[],restaurants:[],customers:[]};for(let i=0;i<nR;i++)out.riders.push(mk('rider',near.lat,near.lng,rider_capacity));for(let i=0;i<nRe;i++)out.restaurants.push(mk('restaurant',near.lat,near.lng));for(let i=0;i<nC;i++)out.customers.push(mk('customer',near.lat,near.lng));res.json(out)});
