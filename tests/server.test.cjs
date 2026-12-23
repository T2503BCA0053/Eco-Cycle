const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const net=require('node:net');
const {spawn}=require('node:child_process');
const {DatabaseSync}=require('node:sqlite');

async function getPort(){
  const server=net.createServer();await new Promise((r,j)=>server.listen(0,'127.0.0.1',r).once('error',j));
  const port=server.address().port;await new Promise(r=>server.close(r));return port;
}
test('secure demo API: authentication, isolation, server points, rollback and input validation',async(t)=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'eco-api-test-'));
 const dbPath=path.join(tmp,'synthetic.db'),port=await getPort();
 const proc=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'..'),env:{...process.env,NODE_ENV:'production',ECO_ALLOW_INSECURE_LOCAL:'1',ECO_DB_PATH:dbPath,PORT:String(port),HOST:'127.0.0.1'},stdio:['ignore','pipe','pipe']});
 let stderr='';proc.stderr.on('data',b=>stderr+=b);
 t.after(async()=>{proc.kill();await new Promise(r=>{if(proc.exitCode!==null||proc.signalCode!==null)r();else proc.once('exit',r);});fs.rmSync(tmp,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+port;
 let ready=false;
 for(let i=0;i<100;i++){try{ready=(await fetch(base+'/api/ping')).ok;if(ready)break;}catch{}await new Promise(r=>setTimeout(r,50));}
 assert.ok(ready,stderr);
 const page=await fetch(base+'/');assert.equal(page.status,200);const markup=await page.text();assert.match(markup,/id="root"/);const asset=markup.match(/src="(\/assets\/[^"]+)"/)?.[1];assert.ok(asset);assert.equal((await fetch(base+asset)).status,200);
 async function request(route,method='GET',body,cookie,origin){
   const headers={};if(body!==undefined)headers['Content-Type']='application/json';if(cookie)headers.Cookie=cookie;if(origin)headers.Origin=origin;
   const resp=await fetch(base+route,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
   return {status:resp.status,body:await resp.json().catch(()=>null),cookie:resp.headers.get('set-cookie'),headers:resp.headers};
 }
 const pass='Test-only-Pass-123!';
 const signupA=await request('/api/auth/signup','POST',{name:'Synthetic A',username:'synthetic_a',email:'a@example.invalid',password:pass});
 const signupB=await request('/api/auth/signup','POST',{name:'Synthetic B',username:'synthetic_b',email:'b@example.invalid',password:pass});
 assert.equal(signupA.status,201);assert.equal(signupB.status,201);assert.ok(/HttpOnly/i.test(signupA.cookie));assert.ok(/SameSite=Strict/i.test(signupA.cookie));
 const cookieA=signupA.cookie.split(';')[0],cookieB=signupB.cookie.split(';')[0],idA=signupA.body.id,idB=signupB.body.id;
 assert.equal(signupA.body.password_hash,undefined);
 const auditDb=new DatabaseSync(dbPath,{readOnly:true});const hashRows=auditDb.prepare("SELECT password_hash FROM users").all();auditDb.close();
 assert.equal(hashRows.length,2);assert.ok(hashRows.every(x=>x.password_hash.startsWith('scrypt$')&&!x.password_hash.includes(pass)));assert.notEqual(hashRows[0].password_hash,hashRows[1].password_hash);
 assert.equal((await request('/api/auth/me')).status,401);
 assert.equal((await request('/api/auth/login','POST',{email:'a@example.invalid',password:'wrong'})).status,401);
 assert.equal((await request('/api/auth/me','GET',undefined,cookieA)).body.id,idA);
 assert.equal((await request('/api/history?userId='+idB,'GET',undefined,cookieA)).status,403);
 assert.equal((await request('/api/history','POST',{userId:idB,item:'Mobile Phone',condition:'working'},cookieA)).status,403);
 assert.equal((await request('/api/history','POST',{item:'unrecognized',condition:'working'},cookieA)).status,400);
 const first=await request('/api/history','POST',{item:'Mobile Phone',condition:'damaged',points:999999},cookieA);
 assert.equal(first.status,201);assert.equal(first.body.points,35);assert.equal(first.body.balance,35);
 assert.equal((await request('/api/history','GET',undefined,cookieB)).body.length,0);
 assert.equal((await request('/api/history','POST',{item:'Laptop',condition:'working'},cookieA,'https://another.example')).status,403);
 assert.equal((await request('/api/coupons/redeem','POST',{couponId:'amazon10'},cookieA)).status,409);
 for(let i=0;i<2;i++)assert.equal((await request('/api/history','POST',{item:'Laptop',condition:'working'},cookieA)).body.points,120);
 const redeem=await request('/api/coupons/redeem','POST',{couponId:'amazon10',points:1},cookieA);
 assert.equal(redeem.status,200);assert.equal(redeem.body.balance,75);assert.match(redeem.body.couponCode,/^DEMO-/);
 assert.equal((await request('/api/coupons/redeem','POST',{couponId:'amazon10'},cookieA)).status,409);
 assert.equal((await request('/api/rewards','GET',undefined,cookieA)).body.availablePoints,75);
 assert.deepEqual((await request('/api/rewards','GET',undefined,cookieA)).body.redeemedIds,['amazon10']);
 assert.equal((await request('/api/rewards','GET',undefined,cookieB)).body.availablePoints,0);
 assert.equal((await request('/api/pickup','POST',{address:'Synthetic Lane',slot:'bad'},cookieA)).status,400);
 assert.equal((await request('/api/pickup','POST',{address:'Synthetic Lane',slot:'10:00 AM - 12:00 PM'},cookieA)).status,201);
 assert.equal((await request('/api/pickups','GET',undefined,cookieA)).body.length,1);
 assert.equal((await request('/api/pickups','GET',undefined,cookieB)).body.length,0);
 assert.equal((await request('/api/pickups?userId='+idA,'GET',undefined,cookieB)).status,403);
 assert.equal((await request('/api/centers/nearby?lat=0&lng=0')).status,200);
 assert.equal((await request('/data/synthetic.db')).status,404);
 const logout=await request('/api/auth/logout','POST',{},cookieA);assert.equal(logout.status,200);
 assert.equal((await request('/api/auth/me','GET',undefined,cookieA)).status,401);
 const login=await request('/api/auth/login','POST',{email:'a@example.invalid',password:pass});assert.equal(login.status,200);assert.equal(login.body.points,75);
});
