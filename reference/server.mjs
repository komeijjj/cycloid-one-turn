import http from 'node:http';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { render } from './encode.mjs';
const types = {
  '/':['index.html','text/html; charset=utf-8'],
  '/style.css':['style.css','text/css; charset=utf-8'],
  '/app.mjs':['app.mjs','text/javascript; charset=utf-8'],
  '/scene.mjs':['scene.mjs','text/javascript; charset=utf-8'],
  '/radii.json':['../inputs/radii.json','application/json'],
  '/fonts/NotoSansSC-Regular.ttf':['fonts/NotoSansSC-Regular.ttf','font/ttf'],
  '/fonts/NotoSansSC-Bold.ttf':['fonts/NotoSansSC-Bold.ttf','font/ttf']
};
let rendering=false;
const server=http.createServer(async (req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'");
  function end(status,message){
    if (!res.headersSent) res.writeHead(status,{'Content-Type':'text/plain; charset=utf-8'});
    res.end(message);
  }
  const host='127.0.0.1:'+server.address().port;
  if (req.headers.host!==host) return end(403,'请使用控制台显示的地址。');
  try {
    const url=new URL(req.url,'http://'+host);
    if (req.method==='GET' && Object.hasOwn(types,url.pathname)){
      const [file,mime]=types[url.pathname];
      const data=await readFile(new URL(file,import.meta.url));
      res.writeHead(200,{'Content-Type':mime});
      return res.end(data);
    }
    if (url.pathname!=='/export') return end(404,'未找到资源');
    if (req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['x-lesson']!=='cycloid') return end(403,'请在本页导出');
    const [radius,show]=['r','show'].map(k=>url.searchParams.get(k));
    if (!['50','100','150'].includes(radius)||!['0','1'].includes(show)||url.searchParams.size!==2)
      return end(400,'请核对半径与答案设置');
    if (rendering) return end(409,'另一个视频正在生成，请稍后重试');
    rendering=true;
    let dir;
    try {
      dir=await mkdtemp(join(tmpdir(),'cycloid-'));
      const file='cycloid-'+radius+(show==='0'?'-hidden':'')+'.mp4';
      const output=join(dir,file);
      await render({radius:Number(radius),showAnswer:show==='1',output});
      const data=await readFile(output);
      res.writeHead(200,{'Content-Type':'video/mp4','Content-Length':data.length,'Content-Disposition':'attachment; filename="'+file+'"'});
      res.end(data);
    } finally {
      rendering=false;
      if(dir) await rm(dir,{recursive:true,force:true});
    }
  }catch(error){
    console.error('本地服务错误',error.message);
    end(500,'生成失败。请确认 FFmpeg 可执行且包含 libx264，再查看终端。');
  }
});
const port=Number(process.env.PORT??4173);
if (!Number.isInteger(port)||port<0||port>65535) throw RangeError('端口号无效');
server.listen(port,'127.0.0.1',()=>console.log('摆线的一圈  http://127.0.0.1:'+server.address().port+'/'));
