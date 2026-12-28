import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
const addr=process.argv[2] ?? 'http://127.0.0.1:4173'
assert.match(addr,/^http:\/\/127\.0\.0\.1:\d{1,5}$/,'仅允许本机回环地址与端口')
const post=(key,source=addr)=>fetch(addr+'/export?'+key,{headers:{'X-Lesson':'cycloid',Origin:source},redirect:'error',method:'POST'})
for(const path of ['/','/scene.mjs','/app.mjs','/radii.json','/fonts/NotoSansSC-Regular.ttf','/fonts/NotoSansSC-Bold.ttf','/style.css']){
 const page=await fetch(addr+path,{redirect:'error'});assert.equal(page.status,200)
 console.log('GET '+path,'expected 200, got',page.status,(await page.arrayBuffer()).byteLength+' bytes')
}
for(const [key,source,code] of [['r=110&show=0',addr,400],['r=50&show=3',addr,400],['r=50&show=1','https://example.invalid',403]]){
 const v=await post(key,source);assert.equal(v.status,code);console.log('POST',key,'expected',code,'got',v.status)
}
for(const key of ['r=150&show=0','r=50&show=1']){
 const v=await post(key);assert.equal(v.status,200);assert.equal(v.headers.get('content-type'),'video/mp4')
 const out=key.includes('150')?'http-150-hidden.mp4':'http-50.mp4'
 const data=Buffer.from(await v.arrayBuffer());await writeFile(out,data);
 console.log('POST',key,'expected 200 video/mp4, got',v.status,v.headers.get('content-type'),out,data.length+' bytes')
}
