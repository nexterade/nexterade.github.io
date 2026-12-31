/* HIKARI ./DESK: Open URL for links that lead to a file. The server fetches them (so there is no
   CORS limit): a source or text file opens as a document, anything else is downloaded after its
   size has been shown. Web pages are not opened. */
window.Web=(()=>{
  const bar=document.createElement('div');
  bar.id='dlbar';bar.hidden=true;bar.setAttribute('role','status');
  bar.innerHTML='<div><span></span><b></b><button type="button">Stop</button></div><progress max="100"></progress>';
  document.body.appendChild(bar);
  const label=bar.querySelector('span'),pct=bar.querySelector('b'),meter=bar.querySelector('progress'),stopBtn=bar.querySelector('button');
  let job=null;
  const BAD='Unsupported or invalid URL: it has no file';

  function say(text,done,total){
    bar.hidden=!text;if(!text)return;
    label.textContent=text;
    const p=total?Math.min(100,Math.floor(done*100/total)):null;
    pct.textContent=p===null?'':p+'%';
    if(p===null)meter.removeAttribute('value');else meter.value=p;
  }
  function stop(){if(job){job.abort();job=null}say('')}
  stopBtn.addEventListener('click',()=>{stop();toast('Stopped')});

  function address(s){
    s=s.trim();
    if(!/^https?:\/\//i.test(s)){
      if(!/^[^\s/]+\.[a-z]{2,}(:\d+)?\/\S+$/i.test(s))return '';
      s='https://'+s;
    }
    return s.replace(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/,'https://raw.githubusercontent.com/$1/$2/$3');
  }

  async function open(typed){
    const url=address(typed);
    if(!url)return toast(BAD);
    stop();
    const ac=job=new AbortController();
    say('Checking the link…');
    let r;
    try{
      const res=await fetch('api/web?url='+encodeURIComponent(url),{headers:{'X-HV':'1'},cache:'no-store',signal:ac.signal});
      r=await res.json();if(!res.ok)throw new Error(r.error||'Could not open that address');
    }catch(e){
      if(ac.signal.aborted)return;
      job=null;say('');toast(e.message||'Could not open that address');return;
    }
    if(job!==ac)return;
    job=null;say('');
    const html=/\.x?html?$/i.test(r.url.split(/[?#]/)[0]);
    if(r.kind==='page'&&!html)return toast(BAD);
    if(r.kind==='page'||r.kind==='text')return openText(r);
    return getFile(r);
  }
  /* a small source file opens as a document, nothing is saved */
  async function openText(r){
    const path=r.url.split(/[?#]/)[0],k=kind(r.name),type=k&&!k.bin?k.type:'code';
    await commit([{name:r.name,key:r.url,src:r.url,type,lang:k?k.lang:undefined,text:r.text,baseUrl:path.slice(0,path.lastIndexOf('/')+1)}],Object.create(null));
    toast('Opened '+r.name+' · '+kb(r.size));
  }
  async function getFile(r){
    const size=r.size?mb(r.size):r.about?'size not sent (the repository is about '+mb(r.about)+')':'size unknown';
    const big=r.size>100*1048576?' This is a big download.':'';
    if(!await ask('Download "'+r.name+'"? '+size+'.'+big+' It is saved in HikariDownloads.','Download'))return;
    stop();
    const ac=job=new AbortController();
    say('Downloading '+r.name,0,r.size);
    try{
      const res=await fetch('api/webget',{method:'POST',headers:{'X-HV':'1','Content-Type':'application/json'},body:JSON.stringify({url:r.url}),signal:ac.signal});
      if(!res.ok)throw new Error((await res.json()).error);
      const reader=res.body.getReader(),dec=new TextDecoder();
      let buf='',done=null;
      const line=l=>{
        const m=JSON.parse(l);
        if(m.error)throw new Error(m.error);
        if(m.done)done=m;else say('Downloading '+r.name+' · '+mb(m.got)+(m.size?' of '+mb(m.size):''),m.got,m.size);
      };
      for(;;){
        const c=await reader.read();
        buf+=dec.decode(c.value||new Uint8Array(),{stream:!c.done});
        const parts=buf.split('\n');buf=parts.pop();parts.filter(Boolean).forEach(line);
        if(c.done)break;
      }
      if(!done)throw new Error('The download was interrupted');
      if(job!==ac)return;
      job=null;say('');toast('Saved to '+done.done);
      const name=done.done.split('/').pop();
      if(typeof lastLs!=='undefined'&&lastLs)ls(lastLs.path,true);
      if(supported(name))await openUrl(fileUrl(done.done));else await openOther(done.done);
    }catch(e){
      if(ac.signal.aborted)return;
      job=null;say('');toast(e.message||'The download failed');
    }
  }
  return {open,stop};
})();
