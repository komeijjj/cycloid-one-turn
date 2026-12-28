import { motion,paint } from './scene.mjs';
const $=id=>document.getElementById(id);
const canvas=$('board'),ctx=canvas.getContext('2d');
const pick=[...document.querySelectorAll('[data-r]')];
const keys=[...document.querySelectorAll('[data-f]')];
const idle='空格播放或暂停，方向键逐帧查看。';
let frame=0,r=100,answer=true,playing=false,t0=0,anim=0,ready=false;
const setStatus=text=>{$('status').textContent=text};
function draw(){
  const m=motion(frame,r,answer);
  paint(ctx,frame,r,answer);
  canvas.setAttribute('aria-label','半径 '+r+'，第 '+frame+' 帧。'+m.caption.replace('\n','')+
    (answer?'轮心路程 '+m.cx.toFixed(2)+'，红点路程 '+m.arc.toFixed(2):''));
  $('play').textContent=playing?'暂停':frame===359?'重播':'播放';
  $('prev').disabled=frame===0;$('next').disabled=frame===359;
  $('seek').value=frame;
  $('frame').textContent=String(frame).padStart(3,'0')+' / 359 帧';
  $('answer').setAttribute('aria-pressed',String(answer));
  $('answer').textContent=answer?'隐藏答案':'显示答案';
  pick.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.r)===r)));
  keys.forEach(b=>b.setAttribute('aria-current',String(Number(b.dataset.f)===frame)));
}
function pause(){playing=false;cancelAnimationFrame(anim)}
function seek(index){
  pause();
  if(!Number.isInteger(index)||index<0||index>359) throw new RangeError('帧号无效');
  frame=index;
  draw();
}
function tick(t){
  if(!playing)return;
  const next=Math.max(0,Math.floor((t-t0)*30/1000));
  if(next>=360){seek(359);return}
  if(next!==frame){frame=next;draw()}
  anim=requestAnimationFrame(tick);
}
function toggle(){
  if(!ready) return;
  if(playing){pause();draw();return}
  if(frame===359) frame=0;
  t0=performance.now()-frame*1000/30;
  playing=true;draw();anim=requestAnimationFrame(tick);
}
$('play').onclick=toggle;
$('seek').oninput=e=>seek(e.target.valueAsNumber);
$('prev').onclick=()=>seek(Math.max(0,frame-1));
$('next').onclick=()=>seek(Math.min(359,frame+1));
keys.forEach(b=>b.onclick=()=>seek(Number(b.dataset.f)));
pick.forEach(b=>b.onclick=()=>{r=Number(b.dataset.r);draw()});
$('answer').onclick=()=>{answer=!answer;draw()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){pause();draw()}});
document.addEventListener('keydown',e=>{
  if(!ready||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){
    e.preventDefault();if(!e.repeat)toggle();
  }
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();seek(Math.max(0,Math.min(359,frame+(e.key==='ArrowRight'?1:-1))));
  }
});
let link;
$('export').onclick=async()=>{
  pause();draw();
  const radius=r,show=answer;
  const filename='cycloid-'+radius+(show?'':'-hidden')+'.mp4';
  const button=$('export'),label=button.querySelector('span');
  button.disabled=true;label.textContent='生成中…';
  if(link){URL.revokeObjectURL(link);link=undefined}
  setStatus('正在逐帧生成 R = '+radius+(show?' 的讲解版。':' 的隐藏答案版。'));
  try{
    const res=await fetch('/export?r='+radius+'&show='+Number(show),{method:'POST',headers:{'X-Lesson':'cycloid'}});
    if(!res.ok)throw Error(await res.text());
    link=URL.createObjectURL(await res.blob());
    const a=document.createElement('a');
    a.download=filename;a.href=link;a.textContent='下载 '+filename;
    setStatus('视频已生成，');$('status').append(a);a.click();
  }catch(e){ setStatus(e.message||'请确认本地服务仍在运行。') }
  finally{button.disabled=false;label.textContent='导出 MP4'}
};
try {
  const [config,normal,bold]=await Promise.all([
    fetch('/radii.json').then(x=>x.json()),
    document.fonts.load('400 20px "Noto Sans SC"'),
    document.fonts.load('700 20px "Noto Sans SC"')
  ]);
  if(config.values.join()!==pick.map(b=>b.dataset.r).join()||!normal.length||!bold.length)
    throw Error('请检查半径配置与字体。');
  r=config.default;ready=true;
  $('play').disabled=$('export').disabled=false;
  draw();setStatus(idle);
}catch(e){setStatus('载入失败。请用 npm start 启动课件并检查静态文件。');console.error(e)}

