// Prueba de escritorio. Una pestaña aislada del chat público por visitante local.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {chromium} = require(require.resolve('playwright', {paths:[__dirname,'/private/tmp/hornero-test']}));
const host = '127.0.0.1:4186';
const chatURL = 'https://convers.ar/embed/w-a52ace6f0b5a479eb0f4f3c468a203fe?view=page';
const sessions = new Map();
const binary = path.join(os.homedir(),'Library/Caches/ms-playwright/chromium_headless_shell-1223/chrome-headless-shell-mac-arm64/chrome-headless-shell');
let browser;
async function newChat() {
  if (!browser) browser = chromium.launch(fs.existsSync(binary)?{executablePath:binary}:{}).catch(e=>{browser=null;throw e});
  const page = await (await browser).newPage({locale:'es-AR'});
  page.setDefaultTimeout(12000);
  try {
    await page.goto(chatURL,{waitUntil:'domcontentloaded'});
    await page.locator('textarea').waitFor();
    const title = await page.locator('h1').innerText();
    if (!/Hornero Labs/i.test(title)) throw Error('No se pudo confirmar el chat de Hornero Labs');
    return page;
  } catch(e){ await page.close(); throw e }
}
setInterval(()=>{
  for (const [id,s] of sessions) if (Date.now()-s.last>20*60000 && !s.busy) {
    sessions.delete(id);
    s.page.then(p=>p.close()).catch(()=>{});
  }
},60000).unref();
async function chat({id,action,text,choice}) {
  if (!/^[a-f0-9-]{36}$/.test(id)||!['open','read','send','end'].includes(action)) return {error:'Petición inválida.'};
  let s=sessions.get(id);
  if(!s && action==='open' && sessions.size<8){
    s={page:newChat().catch(e=>{sessions.delete(id); throw e}),last:Date.now()};
    sessions.set(id,s);
  }
  if(!s) return {error:'La sesión terminó. Recargá la página para empezar otra.'};
  s.last=Date.now();
  const p=await s.page;
  if(action==='end'){
    sessions.delete(id);
    await p.close();
    return {};
  }
  const messages=p.locator('article.visitor,article.answer:not([aria-hidden])');
  const alerts=p.locator('footer [role=alert]');
  if(action==='send'){
    if(s.busy || typeof text!=='string' || !text.trim() || text.length>2000) return {error:'Revisá tu mensaje.'};
    s.busy=true;
    try{
      const visitors=p.locator('article.visitor');
      const n=await visitors.count();
      if(choice) await messages.last().getByRole('button',{name:text,exact:true}).click();
      else{
        await p.locator('textarea').fill(text);
        await p.getByRole('button',{name:'Enviar',exact:true}).click();
      }
      await visitors.nth(n).or(alerts).first().waitFor({timeout:30000});
    } finally {s.busy=false}
  }
  const error=(await alerts.allInnerTexts()).join(' ');
  const items=[];
  for(const row of await messages.all()){
    const own=(await row.getAttribute('class')).includes('visitor');
    const body=(await row.locator('p').allInnerTexts()).join('\n');
    const options=await row.locator('button:enabled').allInnerTexts();
    if(body||options.length)items.push({own,body,options});
  }
  const status=(await p.locator('footer [role=status]').allInnerTexts()).join(' ');
  return {items,error,status};
}
const contentTypes={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg'};
const assets=new Set(['styles.css','icon.svg','cabecera.webp','firma-arcilla.png','nido.webp','convers-esquina.webp','convers.svg','canto-hornero.mp3','canto-hornero-2.mp3','canto-hornero-3.mp3','canto-hornero-4.mp3']);
http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Security-Policy',"frame-ancestors 'none'; connect-src 'self'; script-src 'self'");
  const fail=code=>{res.writeHead(code);res.end()};
  if(req.headers.host!==host)return fail(403);
  if(req.method==='POST'&&req.url==='/chat'){
    if(req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return fail(403);
    res.setHeader('Content-Type','application/json');
    try{
      let raw='';req.setEncoding('utf8');
      for await(const chunk of req){raw+=chunk;if(raw.length>12000)return fail(413)}
      res.end(JSON.stringify(await chat(JSON.parse(raw))));
    }catch(e){
      console.error(e.name,e.message.split('\n')[0].slice(0,100));
      res.end(JSON.stringify({error:'No pude confirmar la conexión con convers.ar. Revisá la charla antes de reenviar.'}));
    }
    return;
  }
  if(req.method!=='GET')return fail(405);
  const name=req.url.split('?')[0].slice(1)||'index.html';
  const file=['index.html','charla.js','charla.css'].includes(name)?path.join(__dirname,name):assets.has(name)?path.join(__dirname,'../..',name):null;
  if(!file||!fs.existsSync(file))return fail(404);
  res.setHeader('Content-Type',contentTypes[path.extname(name)]);
  fs.createReadStream(file).pipe(res);
}).listen(4186,'127.0.0.1',()=>console.log('http://'+host+'/'));
