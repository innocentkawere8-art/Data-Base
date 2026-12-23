'use strict';
require('dotenv').config();
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const scrypt = promisify(crypto.scrypt);
const { Pool } = require('pg');
const { inspectLegacyPayload } = require('./legacy');

const PORT = Number(process.env.PORT || 4000);
const HOST = process.env.HOST || '127.0.0.1';
const TOKEN = process.env.NEXUS_MIGRATION_TOKEN || '';
const SETUP_KEY = process.env.NEXUS_SETUP_KEY || '';
const SESSION_COOKIE = 'nexus_session';
const SESSION_HOURS = Number(process.env.NEXUS_SESSION_HOURS || 8);
const loginAttempts = new Map();
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required.');
const sslMode = (process.env.PGSSLMODE || 'disable').toLowerCase();
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 10, ssl: ['require','verify-ca','verify-full'].includes(sslMode) ? { rejectUnauthorized: sslMode !== 'require' } : false });

function send(res, status, body) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'x-frame-options': 'DENY',
    'referrer-policy': 'no-referrer',
    'content-security-policy': "default-src 'none'; frame-ancestors 'none'"
  });
  res.end(JSON.stringify(body));
}
function authorized(req) {
  const header = req.headers.authorization || '';
  const supplied = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!TOKEN || !supplied) return false;
  const a = Buffer.from(supplied); const b = Buffer.from(TOKEN);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function cookieValue(req, name) {
  const raw = String(req.headers.cookie || '');
  for (const part of raw.split(';')) { const i = part.indexOf('='); if (i > -1 && part.slice(0,i).trim() === name) return decodeURIComponent(part.slice(i+1).trim()); }
  return '';
}
function tokenHash(value) { return crypto.createHash('sha256').update(value).digest('hex'); }
function safeEqual(a,b) { const x=Buffer.from(String(a)); const y=Buffer.from(String(b)); return x.length===y.length && crypto.timingSafeEqual(x,y); }
async function passwordHash(password) {
  const salt=crypto.randomBytes(16).toString('hex');
  const derived=await scrypt(password,salt,64,{N:16384,r:8,p:1});
  return `scrypt$16384$8$1$${salt}$${derived.toString('hex')}`;
}
async function passwordMatches(password, encoded) {
  const parts=String(encoded||'').split('$');
  if(parts.length!==6 || parts[0]!=='scrypt') return false;
  const [,N,r,parallel,salt,expected]=parts;
  try { const actual=await scrypt(password,salt,Buffer.from(expected,'hex').length,{N:Number(N),r:Number(r),p:Number(parallel)}); return safeEqual(actual.toString('hex'),expected); } catch { return false; }
}
function setSessionCookie(res, token, maxAge) {
  const secure=process.env.NODE_ENV==='production' ? '; Secure' : '';
  res.setHeader('set-cookie', `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure}`);
}
function clearSessionCookie(res) {
  const secure=process.env.NODE_ENV==='production' ? '; Secure' : '';
  res.setHeader('set-cookie', `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`);
}
async function currentUser(req) {
  const token=cookieValue(req,SESSION_COOKIE); if(!token) return null;
  const result=await pool.query(`SELECT u.id,u.username,u.full_name,COALESCE(array_agg(DISTINCT r.name) FILTER (WHERE r.name IS NOT NULL),'{}') AS roles,
    COALESCE(array_agg(DISTINCT p.permission_key) FILTER (WHERE p.permission_key IS NOT NULL),'{}') AS permissions
    FROM auth_sessions s JOIN app_users u ON u.id=s.user_id
    LEFT JOIN user_roles ur ON ur.user_id=u.id LEFT JOIN roles r ON r.id=ur.role_id
    LEFT JOIN role_permissions rp ON rp.role_id=r.id LEFT JOIN permissions p ON p.id=rp.permission_id
    WHERE s.token_hash=$1 AND s.revoked_at IS NULL AND s.expires_at>now() AND u.is_active=true
    GROUP BY u.id`,[tokenHash(token)]);
  return result.rows[0] || null;
}
function requireSameOrigin(req) {
  const origin=req.headers.origin;
  if(!origin) return true;
  try { return new URL(origin).host === String(req.headers.host||'').toLowerCase(); } catch { return false; }
}
function limited(ip) {
  const now=Date.now(), item=loginAttempts.get(ip) || {count:0,until:now+15*60*1000};
  if(item.until<=now){item.count=0;item.until=now+15*60*1000;}
  item.count++; loginAttempts.set(ip,item); return item.count>8;
}
async function readJson(req, limit = 10 * 1024 * 1024) {
  const chunks = []; let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error('Request body exceeds 10 MB.'), { status: 413 });
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw Object.assign(new Error('Request body must be valid JSON.'), { status: 400 }); }
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === 'GET' && req.url === '/api/auth/status') {
      const count=await pool.query('SELECT count(*)::int AS count FROM app_users');
      return send(res,200,{setupRequired:count.rows[0].count===0});
    }
    if (req.method === 'POST' && req.url === '/api/auth/setup') {
      if(!requireSameOrigin(req)) return send(res,403,{error:'Request origin rejected.'});
      if(!SETUP_KEY) return send(res,503,{error:'First-time setup is disabled. Configure NEXUS_SETUP_KEY on the server.'});
      if(!safeEqual(req.headers['x-nexus-setup-key']||'',SETUP_KEY)) return send(res,401,{error:'Invalid first-time setup key.'});
      const body=await readJson(req,16384);
      const username=String(body.username||'ceo').trim().toLowerCase();
      const fullName=String(body.fullName||'Company Director').trim();
      const password=String(body.password||'');
      if(username!=='ceo') return send(res,400,{error:'The initial executive username must be ceo.'});
      if(fullName.length<2 || fullName.length>160 || password.length<12 || password.length>200) return send(res,400,{error:'Enter a full name and a password between 12 and 200 characters.'});
      const client=await pool.connect();
      try {
        await client.query('BEGIN');
        const existing=await client.query('SELECT count(*)::int AS count FROM app_users');
        if(existing.rows[0].count!==0){await client.query('ROLLBACK');return send(res,409,{error:'Initial setup has already been completed.'});}
        const hash=await passwordHash(password);
        const user=await client.query('INSERT INTO app_users(username,full_name,password_hash) VALUES($1,$2,$3) RETURNING id,username,full_name',[username,fullName,hash]);
        const role=await client.query("SELECT id FROM roles WHERE name='Director'");
        if(!role.rowCount) throw new Error('Director role is missing; run database migrations first.');
        await client.query('INSERT INTO user_roles(user_id,role_id) VALUES($1,$2)',[user.rows[0].id,role.rows[0].id]);
        await client.query("INSERT INTO audit_log(actor,action,entity_type,entity_id,details) VALUES($1,'initial_ceo_account_created','app_user',$2,'{}'::jsonb)",[username,user.rows[0].id]);
        await client.query('COMMIT');
        return send(res,201,{created:true,user:user.rows[0],message:'CEO account created. Sign in to continue.'});
      } catch(e){await client.query('ROLLBACK');throw e;} finally{client.release();}
    }
    if (req.method === 'POST' && req.url === '/api/auth/login') {
      if(!requireSameOrigin(req)) return send(res,403,{error:'Request origin rejected.'});
      const ip=String(req.socket.remoteAddress||'unknown');
      if(limited(ip)) return send(res,429,{error:'Too many sign-in attempts. Try again in 15 minutes.'});
      const body=await readJson(req,16384);
      const username=String(body.username||'').trim().toLowerCase(); const password=String(body.password||'');
      const found=await pool.query('SELECT id,username,full_name,password_hash FROM app_users WHERE username=$1 AND is_active=true',[username]);
      if(!found.rowCount || !(await passwordMatches(password,found.rows[0].password_hash))) return send(res,401,{error:'Username or password is incorrect.'});
      const token=crypto.randomBytes(32).toString('base64url');
      const expires=new Date(Date.now()+SESSION_HOURS*60*60*1000);
      await pool.query('INSERT INTO auth_sessions(user_id,token_hash,expires_at,ip_address,user_agent) VALUES($1,$2,$3,$4,$5)',[found.rows[0].id,tokenHash(token),expires,req.socket.remoteAddress||null,String(req.headers['user-agent']||'').slice(0,500)]);
      await pool.query("INSERT INTO audit_log(actor,action,entity_type,entity_id,details) VALUES($1,'login','app_user',$2,'{}'::jsonb)",[username,found.rows[0].id]);
      loginAttempts.delete(ip); setSessionCookie(res,token,SESSION_HOURS*3600);
      return send(res,200,{authenticated:true,user:{id:found.rows[0].id,username:found.rows[0].username,fullName:found.rows[0].full_name},expiresAt:expires});
    }
    if (req.method === 'GET' && req.url === '/api/auth/me') {
      const user=await currentUser(req); if(!user) return send(res,401,{authenticated:false});
      return send(res,200,{authenticated:true,user});
    }
    if (req.method === 'POST' && req.url === '/api/auth/logout') {
      if(!requireSameOrigin(req)) return send(res,403,{error:'Request origin rejected.'});
      const token=cookieValue(req,SESSION_COOKIE);
      if(token) await pool.query('UPDATE auth_sessions SET revoked_at=now() WHERE token_hash=$1 AND revoked_at IS NULL',[tokenHash(token)]);
      clearSessionCookie(res); return send(res,200,{loggedOut:true});
    }
    if (req.url.startsWith('/api/admin/users') || req.url === '/api/admin/roles') {
      const actor = await currentUser(req);
      if (!actor) return send(res,401,{error:'Authentication required.'});
      if (!actor.permissions.includes('users.manage')) return send(res,403,{error:'You do not have permission to manage employee accounts.'});
      if (req.method === 'GET' && req.url === '/api/admin/users') {
        const result=await pool.query(`SELECT u.id,u.username,u.full_name,u.is_active,u.created_at,
          COALESCE(array_agg(DISTINCT r.name) FILTER (WHERE r.name IS NOT NULL),'{}') AS roles
          FROM app_users u LEFT JOIN user_roles ur ON ur.user_id=u.id LEFT JOIN roles r ON r.id=ur.role_id
          GROUP BY u.id ORDER BY u.created_at DESC`);
        return send(res,200,{users:result.rows});
      }
      if (req.method === 'GET' && req.url === '/api/admin/roles') {
        const result=await pool.query('SELECT name,description FROM roles ORDER BY CASE name WHEN \'Director\' THEN 1 WHEN \'Administrator\' THEN 2 ELSE 3 END,name');
        return send(res,200,{roles:result.rows});
      }
      if (req.method === 'POST' && req.url === '/api/admin/users') {
        if(!requireSameOrigin(req)) return send(res,403,{error:'Request origin rejected.'});
        const body=await readJson(req,16384);
        const username=String(body.username||'').trim().toLowerCase();
        const fullName=String(body.fullName||'').trim();
        const password=String(body.password||'');
        const roleName=String(body.role||'').trim();
        if(!/^[a-z0-9._-]{3,40}$/.test(username)) return send(res,400,{error:'Username must be 3–40 characters using letters, numbers, dots, underscores or hyphens.'});
        if(fullName.length<2||fullName.length>160||password.length<12||password.length>200) return send(res,400,{error:'Enter a full name and a password between 12 and 200 characters.'});
        if(!['Manager','Accountant','Sales Officer','Storekeeper','HR Officer','Administrator'].includes(roleName)) return send(res,400,{error:'Choose an approved employee role. Director accounts cannot be created here.'});
        const role=await pool.query('SELECT id FROM roles WHERE name=$1',[roleName]);
        if(!role.rowCount) return send(res,400,{error:'Selected role is not configured.'});
        const hash=await passwordHash(password);
        try {
          const client=await pool.connect();
          try {
            await client.query('BEGIN');
            const created=await client.query('INSERT INTO app_users(username,full_name,password_hash) VALUES($1,$2,$3) RETURNING id,username,full_name,is_active,created_at',[username,fullName,hash]);
            await client.query('INSERT INTO user_roles(user_id,role_id) VALUES($1,$2)',[created.rows[0].id,role.rows[0].id]);
            await client.query('INSERT INTO audit_log(actor,action,entity_type,entity_id,details) VALUES($1,\'employee_account_created\',\'app_user\',$2,$3::jsonb)',[actor.username,created.rows[0].id,JSON.stringify({username,role:roleName})]);
            await client.query('COMMIT');
            return send(res,201,{user:{...created.rows[0],roles:[roleName]}});
          } catch(e){await client.query('ROLLBACK');throw e;} finally{client.release();}
        } catch(e){if(e.code==='23505') return send(res,409,{error:'That username is already in use.'});throw e;}
      }
      const match=req.url.match(/^\/api\/admin\/users\/([0-9a-f-]+)\/status$/i);
      if (req.method === 'PATCH' && match) {
        if(!requireSameOrigin(req)) return send(res,403,{error:'Request origin rejected.'});
        const body=await readJson(req,4096); const active=body.active===true;
        const target=await pool.query(`SELECT u.id,u.username,COALESCE(array_agg(r.name) FILTER(WHERE r.name IS NOT NULL),'{}') roles FROM app_users u LEFT JOIN user_roles ur ON ur.user_id=u.id LEFT JOIN roles r ON r.id=ur.role_id WHERE u.id=$1 GROUP BY u.id`,[match[1]]);
        if(!target.rowCount) return send(res,404,{error:'Employee account not found.'});
        if(target.rows[0].roles.includes('Director')) return send(res,403,{error:'The Director account cannot be disabled here.'});
        if(target.rows[0].id===actor.id) return send(res,400,{error:'You cannot disable your own account.'});
        const updated=await pool.query('UPDATE app_users SET is_active=$2 WHERE id=$1 RETURNING id,username,is_active',[match[1],active]);
        await pool.query('INSERT INTO audit_log(actor,action,entity_type,entity_id,details) VALUES($1,$2,\'app_user\',$3,$4::jsonb)',[actor.username,active?'employee_account_activated':'employee_account_deactivated',match[1],JSON.stringify({username:target.rows[0].username})]);
        return send(res,200,{user:updated.rows[0]});
      }
    }

    if (req.method === 'GET' && (req.url === '/api/accounting/settings' || req.url === '/api/accounting/accounts')) {
      const user=await currentUser(req);
      if(!user) return send(res,401,{error:'Authentication required.'});
      if(!user.permissions.includes('finance.view')) return send(res,403,{error:'You do not have permission to view accounting information.'});
      if(req.url === '/api/accounting/settings') {
        const r=await pool.query('SELECT base_currency,fiscal_year_start_month,inventory_cost_method FROM accounting_settings WHERE id=1');
        return send(res,200,r.rows[0]||{});
      }
      const r=await pool.query('SELECT code,name,account_type,normal_balance,parent_code,is_control,is_system,is_active FROM accounts WHERE is_active=true ORDER BY code');
      return send(res,200,{count:r.rowCount,accounts:r.rows});
    }

    if (req.method === 'GET' && req.url === '/health') {
      await pool.query('SELECT 1');
      return send(res, 200, { ok: true, service: 'nexus-accounting-api', database: 'connected' });
    }
    if (req.method === 'POST' && req.url === '/api/migration/legacy-import') {
      if (!authorized(req)) return send(res, 401, { error: 'Migration authorization required.' });
      if (!String(req.headers['content-type'] || '').includes('application/json')) return send(res, 415, { error: 'Content-Type must be application/json.' });
      const payload = await readJson(req);
      const inspection = inspectLegacyPayload(payload);
      const checksum = crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await client.query(
          `INSERT INTO legacy_imports(source_key,sha256,record_counts,payload,status,imported_by)
           VALUES($1,$2,$3::jsonb,$4::jsonb,'staged','legacy-migration-token')
           ON CONFLICT(sha256) DO NOTHING RETURNING id, imported_at`,
          [inspection.sourceKey, checksum, JSON.stringify(inspection.counts), JSON.stringify(payload)]
        );
        if (!result.rowCount) {
          await client.query('ROLLBACK');
          return send(res, 409, { error: 'This exact backup has already been staged. No duplicate copy was created.', sha256: checksum });
        }
        await client.query(`INSERT INTO audit_log(actor,action,entity_type,entity_id,details)
          VALUES('migration-service','legacy_backup_staged','legacy_import',$1,$2::jsonb)`,
          [result.rows[0].id, JSON.stringify({ sha256: checksum, counts: inspection.counts })]);
        await client.query('COMMIT');
        return send(res, 201, { staged: true, importId: result.rows[0].id, importedAt: result.rows[0].imported_at, sha256: checksum, counts: inspection.counts, totalRecords: inspection.totalRecords, nextStep: 'Review and map the staged source records before creating opening balances or journal entries.' });
      } catch (e) { await client.query('ROLLBACK'); throw e; }
      finally { client.release(); }
    }
    // Serve only the public ERP shell and its static assets from this same origin.
    if (req.method === 'GET' || req.method === 'HEAD') {
      let pathname;
      try { pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname); }
      catch { return send(res,400,{error:'Invalid URL.'}); }
      const publicFiles = new Set(['/','/index.html','/app.js','/auth.js','/style.css','/assets-logo.jpg']);
      const isAsset = pathname.startsWith('/assets/') && !pathname.includes('..') && !pathname.includes('\\');
      if (publicFiles.has(pathname) || isAsset) {
        const rootDir=path.resolve(__dirname,'../..');
        const file=path.resolve(rootDir,pathname==='/'?'index.html':'.'+pathname);
        if (!file.startsWith(rootDir+path.sep)) return send(res,403,{error:'Forbidden.'});
        try {
          const stat=fs.statSync(file); if(!stat.isFile()) return send(res,404,{error:'Not found.'});
          const ext=path.extname(file).toLowerCase();
          const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
          res.writeHead(200,{'content-type':types[ext]||'application/octet-stream','cache-control':ext==='.html'?'no-store':'public, max-age=3600','x-content-type-options':'nosniff','x-frame-options':'DENY','referrer-policy':'no-referrer','content-security-policy':"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'"});
          if(req.method==='HEAD') return res.end();
          return fs.createReadStream(file).pipe(res);
        } catch { return send(res,404,{error:'Not found.'}); }
      }
    }
    return send(res, 404, { error: 'Not found.' });
  } catch (e) { return send(res, e.status || 500, { error: e.status ? e.message : 'Server error.' }); }
});
server.listen(PORT, HOST, () => console.log(`NEXUS accounting API listening on http://${HOST}:${PORT}`));
process.on('SIGTERM', async () => { server.close(); await pool.end(); });
