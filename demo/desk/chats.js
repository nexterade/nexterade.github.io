/* HIKARI ./DESK: reader for a ChatGPT data export (the server does the parsing, see chats.py).
   The chat layout takes its idea from a CodePen chatbot; the prompt box became a word search. */
window.Chats=(()=>{
  const kept=new Map();           // per document: what was on screen, so switching tabs returns to it
  let v=null;                     // the view that is open now
  const api=async(name,args)=>{
    const r=await fetch('api/'+name+'?path='+encodeURIComponent(v.rel)+(args||''),{cache:'no-store'});
    let j=null;try{j=await r.json()}catch(e){}
    if(!r.ok||!j)throw new Error(j&&j.error||'The server could not read this export');
    return j;
  };
  const day=t=>t?new Date(t*1000).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'';
  const clock=t=>t?new Date(t*1000).toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'}):'';
  const live=me=>v===me&&me.root.isConnected;
  const unmark=()=>{if(window.CSS&&CSS.highlights){CSS.highlights.delete('hv-find');CSS.highlights.delete('hv-cur')}};

  /* Chat text is Markdown, but any HTML in it is shown as written, and pictures
     on the web become links: opening an old chat must not call out to anyone. */
  /* ChatGPT writes some widgets as tags; show their words, not the markup (code stays as it is) */
  const tidy=text=>text.split(/(```[\s\S]*?(?:```|$))/).map((p,i)=>i%2?p:p
    .replace(/<badge\b[^>]*>([\s\S]*?)<\/badge>/gi,'**$1**')
    .replace(/<AsyncImage\b[^>]*?(?:\/>|>\s*<\/AsyncImage>|>)/gi,'')).join('');
  function body(text){
    text=tidy(text);
    const t=text.replace(/</g,'\uE000').replace(/!\[([^\]]*)\]\((https?:[^)\s]+)[^)]*\)/g,(m,a,u)=>'['+(a||'image')+']('+u+')');
    return md(t).replace(/\uE000/g,'&lt;');
  }
  const fileUrlOf=f=>'api/chatfile?path='+encodeURIComponent(v.rel)+'&id='+encodeURIComponent(f.id);
  function fileHtml(f){
    if(!f.ok)return '<span class="gpt-file off" title="This file is not in the export">📎 '+esc(f.n)+' <small>not in export</small></span>';
    const u=ea(fileUrlOf(f));
    if(f.k==='image')return '<img class="gpt-img" loading="lazy" src="'+u+'" alt="'+ea(f.n)+'">';
    if(f.k==='audio')return '<audio controls preload="none" src="'+u+'"></audio>';
    return '<a class="gpt-file" href="'+u+'" download="'+ea(f.n)+'">📎 '+esc(f.n)+' <small>'+kb(f.s)+'</small></a>';
  }
  function msgHtml(m,n){
    const me=m.r==='user';
    return '<div class="gpt-msg '+(me?'me':'ai')+'" data-m="'+n+'">'+(me?'':'<span class="gpt-ava" aria-hidden="true">▸_</span>')+
      '<div class="gpt-col">'+(m.f.length?'<div class="gpt-files">'+m.f.map(fileHtml).join('')+'</div>':'')+
      (m.x?'<div class="gpt-bub">'+body(m.x)+'</div>':'')+
      '<div class="gpt-time">'+esc(clock(m.t))+(m.x?' <button type="button" data-copy="'+n+'">Copy</button>':'')+'</div></div></div>';
  }

  function head(title,sub){
    v.root.querySelector('.gpt-head').innerHTML='<h2>'+esc(title)+'</h2><p>'+esc(sub)+'</p>';
  }
  function paint(html){
    unmark();v.seq++;
    v.root.querySelector('.gpt-body').innerHTML=html;
    const inner=v.state.view!=='list';
    v.root.querySelector('.gpt-back').hidden=!inner;
    if(inner){
      const top=document.createElement('div');top.className='gpt-top';
      top.innerHTML='<button type="button" data-up aria-label="Back">‹ Back</button>'+(v.state.view==='chat'?'<button type="button" data-copyall>Copy chat</button>':'');
      v.root.querySelector('.gpt-body').prepend(top);
    }
  }
  function showList(restore){
    v.state.view='list';v.chat=null;
    const n=v.list.length;
    head('Chat export',n+(n===1?' chat':' chats')+(v.files?' · '+v.files+' files':''));
    let month='';
    paint('<div class="gpt-list">'+v.list.map(c=>{
      const m=c.time?new Date(c.time*1000).toLocaleDateString(undefined,{month:'long',year:'numeric'}):'No date';
      const h=m===month?'':'<h3>'+esc(month=m)+'</h3>';
      return h+'<button type="button" data-chat="'+c.i+'"><span>'+esc(c.title)+'</span><small>'+esc(day(c.time))+' · '+c.n+' msg</small></button>';
    }).join('')+'</div>');
    scrollTo(0,restore?v.state.listY||0:0);
  }
  async function showChat(i,target,word){
    const me=v;
    if(me.state.view==='list')me.state.listY=scrollY;
    me.state.view='chat';me.state.i=i;
    paint('<p class="none">Loading…</p>');
    const seq=me.seq;
    let c;try{c=await api('chat','&i='+i)}catch(e){if(live(me)&&me.seq===seq)paint('<p class="none">'+esc(e.message)+'</p>');return}
    if(!live(me)||me.seq!==seq)return;
    me.chat=c;
    head(c.title,[day(c.time),c.msgs.length+' messages'].filter(Boolean).join(' · '));
    paint('<div class="gpt-msgs"></div>');
    const box=me.root.querySelector('.gpt-msgs'),mine=me.seq;
    let at=0,last='';curBase=null;slugs={};toc=[];
    const more=count=>{
      let h='';
      for(const end=Math.min(c.msgs.length,at+count);at<end;at++){
        const d=day(c.msgs[at].t);
        if(d&&d!==last)h+='<div class="gpt-day">'+esc(last=d)+'</div>';
        h+=msgHtml(c.msgs[at],at);
      }
      box.insertAdjacentHTML('beforeend',h);
    };
    if(!c.msgs.length)box.innerHTML='<p class="none">This chat has no visible messages.</p>';
    more(Math.max(30,target===undefined?0:target+10));
    const found=target>=0&&box.querySelector('[data-m="'+target+'"]');
    if(found){found.scrollIntoView({block:'start'});scrollBy(0,-130);found.classList.add('hit');mark(found,word)}
    else scrollTo(0,0);
    const rest=()=>{if(!live(me)||me.seq!==mine)return;if(at<c.msgs.length){more(20);setTimeout(rest,30)}else runHL()};
    rest();
  }
  function mark(el,word){
    if(!word||!window.CSS||!CSS.highlights)return;
    const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),low=word.toLowerCase(),list=[];
    for(let n;n=w.nextNode();){
      const s=n.data.toLowerCase();
      for(let i=s.indexOf(low);i>=0&&i+low.length<=n.length;i=s.indexOf(low,i+low.length)){const r=new Range();r.setStart(n,i);r.setEnd(n,i+low.length);list.push(r)}
    }
    if(list.length){CSS.highlights.set('hv-cur',new Highlight(...list));list[0].startContainer.parentElement.scrollIntoView({block:'center'})}
  }
  async function find(q){
    const me=v;q=q.trim();me.state.q=q;
    if(!q){if(me.state.view==='find')showList(true);return}
    if(me.state.view==='list')me.state.listY=scrollY;
    me.state.view='find';
    const seq=++me.seq;
    let r;try{r=await api('chatfind','&q='+encodeURIComponent(q))}catch(e){if(live(me)&&me.seq===seq)paint('<p class="none">'+esc(e.message)+'</p>');return}
    if(!live(me)||me.seq!==seq)return;
    head('Search: '+q,r.total?r.total+(r.total===1?' match':' matches')+(r.total>r.hits.length?', showing the first '+r.hits.length:''):'No matches');
    paint('<div class="gpt-hits">'+r.hits.map(h=>'<button type="button" data-chat="'+h.i+'" data-to="'+h.m+'"><b>'+esc(h.title)+'</b><span>'+esc(h.pre)+'<mark>'+esc(h.hit)+'</mark>'+esc(h.post)+'</span><small>'+
      (h.m<0?'Title':h.r==='user'?'You':'ChatGPT')+(h.t?' · '+esc(day(h.t)):'')+'</small></button>').join('')+'</div>');
    scrollTo(0,0);
  }
  /* back: a chat opened from a search returns to the results, everything else to the list */
  function up(){
    const s=v.state;
    if(s.view==='chat'&&s.q)return find(s.q);
    v.root.querySelector('input').value=s.q='';showList(true);
  }
  function back(){
    if(!v||!v.root.isConnected||v.state.view==='list')return false;
    up();return true;
  }

  /* false when this is not a chat export after all */
  async function show(d,out,tools,rel,extra){
    const state=kept.get(d.id)||{view:'list'};kept.set(d.id,state);
    const me=v={rel,state,seq:0,list:[],files:0,chat:null};
    out.innerHTML='<div class="gpt"><div class="gpt-head"><p>Reading the chat export…</p></div><div class="gpt-body"></div>'+
      '<form class="gpt-ask" role="search"><button type="button" class="gpt-back" title="Back" aria-label="Back" hidden>‹</button>'+
      '<input type="search" placeholder="Search words in all chats…" enterkeyhint="search" autocomplete="off" autocapitalize="off" aria-label="Search words in all chats"><button type="submit" title="Search" aria-label="Search">↑</button></form></div>';
    me.root=out.firstChild;
    let j;
    try{j=await api('chats')}catch(e){me.error=e.message;return false}
    if(!live(me))return true;
    me.list=j.chats;me.files=j.files;
    tools.innerHTML=(extra||[]).map((x,i)=>'<button type="button" data-gx="'+i+'">'+esc(x[0])+'</button>').join('');
    tools.querySelectorAll('[data-gx]').forEach(b=>b.onclick=()=>extra[b.dataset.gx][1]());
    const form=me.root.querySelector('form'),input=form.querySelector('input');
    let timer=0;
    input.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>{const q=input.value.trim();if(live(me)&&(q.length>1||!q))find(q)},350)};
    form.onsubmit=e=>{e.preventDefault();clearTimeout(timer);input.blur();find(input.value)};
    me.root.querySelector('.gpt-back').onclick=()=>{clearTimeout(timer);up()};
    me.root.addEventListener('click',e=>{
      const c=e.target.closest('[data-chat]'),cp=e.target.closest('[data-copy]'),im=e.target.closest('.gpt-img');
      if(e.target.closest('[data-up]')){clearTimeout(timer);up()}
      else if(e.target.closest('[data-copyall]')){if(me.chat)copyText('# '+me.chat.title+'\n\n'+me.chat.msgs.filter(m=>m.x).map(m=>'**'+(m.r==='user'?'You':'ChatGPT')+':**\n\n'+m.x).join('\n\n---\n\n')+'\n').then(ok=>toast(ok?'Chat copied as Markdown':'Could not copy'))}
      else if(c){const to=c.dataset.to;showChat(+c.dataset.chat,to===undefined?undefined:+to,to===undefined?'':me.state.q);if(to===undefined){me.state.q='';input.value=''}}
      else if(cp&&me.chat)copyText(me.chat.msgs[+cp.dataset.copy].x).then(ok=>toast(ok?'Message copied':'Could not copy'));
      else if(im){const x=new Image();x.src=im.src;zoomOpen(x)}
    });
    input.value=state.q||'';
    if(state.view==='chat'&&state.i<me.list.length)showChat(state.i);
    else if(state.view==='find'&&state.q)find(state.q);
    else showList(true);
    return true;
  }
  return {show,back,forget:()=>{v=null;unmark()},error:()=>v&&v.error};
})();
