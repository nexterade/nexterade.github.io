/* HIKARI ./DESK: "did you know" tips from the glossary (glossary.js).
   A shuffled queue that moves on by itself and starts over, shown as a slim ticker
   under the tabs, and as a card on Home that opens into the searchable list. */
window.Tips=(()=>{
  const G=window.GLOSSARY;
  const TEXT={
    id:{label:'TAU GAK?',hint:'Geser untuk ganti · ketuk untuk semua istilah',ex:'Contoh',search:'Cari istilah…',any:'Semua kategori',none:'Tidak ada yang cocok',title:'Glosarium HIKARI',count:n=>n+' istilah',
      say:[(t,d)=>[['Apakah kamu tahu? '+d+' Itu namanya '],[t,1],['.']],(t,d)=>[['Gue kasih tau nih: '],[t,1],['. '+d]],(t,d,c)=>[['Di '+c+', '],[t,1],[' artinya begini. '+d]],(t,d)=>[['Pernah dengar '],[t,1],['? '+d]],(t,d)=>[[t,1],[', versi singkatnya: '+d]]]},
    en:{label:'DID YOU KNOW?',hint:'Swipe for another · tap for all terms',ex:'Example',search:'Search terms…',any:'All categories',none:'Nothing matches',title:'HIKARI Glossary',count:n=>n+' terms',
      say:[(t,d)=>[['Did you know? '+d+' That is '],[t,1],['.']],(t,d)=>[['Quick one: '],[t,1],['. '+d]],(t,d,c)=>[['In '+c+', '],[t,1],[' means this. '+d]],(t,d)=>[['Heard of '],[t,1],['? '+d]],(t,d)=>[[t,1],[', in short: '+d]]]}};
  const lang=()=>S.tipLang==='en'?'en':'id',T=()=>TEXT[lang()];
  const usable=()=>G.items.map((x,i)=>i).filter(i=>lang()==='id'||G.items[i][3]);
  let queue=[],at=0,made='',timer=0,cur=null,anim=null,cardOpen=false;

  function shuffle(){
    queue=usable();
    for(let i=queue.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[queue[i],queue[j]]=[queue[j],queue[i]]}
    at=0;made=lang();
  }
  function step(n){
    if(made!==lang()||!queue.length)shuffle();
    else at+=n;
    if(at>=queue.length)shuffle();            // the queue repeats, newly mixed
    else if(at<0)at=queue.length-1;
    cur=queue[at];paint();
  }
  const term=i=>G.items[i][1],def=i=>G.items[i][lang()==='en'?3:2],cat=i=>G.cats[G.items[i][0]],example=i=>G.items[i][lang()==='en'?5:4]||'';
  /* text with every match of the given words highlighted, built from text nodes only */
  function lit(into,text,words){
    into.textContent='';
    const esc=w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),list=words.filter(Boolean).map(esc);
    if(!list.length){into.textContent=text;return}
    text.split(new RegExp('('+list.join('|')+')','i')).forEach((p,k)=>{
      if(!p)return;
      if(k%2){const m=document.createElement('mark');m.textContent=p;into.appendChild(m)}else into.appendChild(document.createTextNode(p));
    });
  }
  function sentence(into,i){
    into.textContent='';
    const say=cat(i)==='Fun Fact'?[['Fun fact: '],[term(i),1],['. '+def(i)]]:T().say[i%T().say.length](term(i),def(i),cat(i));
    for(const [text,strong] of say){
      const e=document.createElement(strong?'b':'span');e.textContent=text;into.appendChild(e);
    }
  }
  /* the ticker: hold at the start, crawl, then hold at the end long enough to finish reading */
  const HEAD=2000,TAIL=4500,SPEED=45,SHORT=9000;
  function run_(){
    clearTimeout(timer);if(anim){anim.cancel();anim=null}
    const run=strip.querySelector('.tip-run'),win=run.parentNode;
    run.classList.remove('wrapd');
    if(!win.clientWidth){timer=setTimeout(run_,1000);return}            // hidden for now: wait until it can be seen
    const over=run.scrollWidth-win.clientWidth,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
    if(over>4&&!still&&run.animate){
      const move=over/SPEED*1000,total=HEAD+move+TAIL,end='translateX('+-over+'px)';
      anim=run.animate([{transform:'translateX(0)',offset:0},{transform:'translateX(0)',offset:HEAD/total},{transform:end,offset:(HEAD+move)/total},{transform:end,offset:1}],{duration:total,fill:'forwards'});
      anim.onfinish=advance;
    }else{if(over>4)run.classList.add('wrapd');timer=setTimeout(advance,over>4?SHORT+5000:SHORT)}
  }
  function advance(){
    clearTimeout(timer);
    if(document.hidden||list.classList.contains('on')||!strip.offsetWidth)timer=setTimeout(advance,2000);
    else step(1);
  }
  function paint(){
    if(cur===null)return;
    const t=T();
    strip.querySelector('.tip-label').textContent=t.label;
    sentence(strip.querySelector('.tip-run'),cur);
    run_();
    paintCard();
  }

  /* ---- the card on Home: swipe for another tip, tap for every term ---- */
  function paintCard(){
    const card=document.getElementById('tipcard');if(!card||cur===null)return;
    const t=T();
    if(card.dataset.lang!==lang()){
      card.dataset.lang=lang();
      card.innerHTML='<div class="tc-in"><button type="button" class="tc-head" data-tip="card" aria-expanded="false"><small></small><b></b><span class="tc-def"></span><span class="tc-hint"></span></button><div class="tc-all"><div></div></div></div>';
      cardList=maker(card.querySelector('.tc-all>div'));
      swipe(card.querySelector('.tc-head'));
      if(cardOpen){cardOpen=false;toggleCard()}
    }else if(cardOpen)return;                  // the header holds still while the list is being read
    card.querySelector('small').textContent=t.label+' · '+cat(cur);
    card.querySelector('.tc-head b').textContent=term(cur);
    card.querySelector('.tc-def').textContent=def(cur);
    card.querySelector('.tc-hint').textContent=t.hint;
  }
  let cardList=null,swiped=0;
  function toggleCard(){
    const card=document.getElementById('tipcard');if(!card||!cardList)return;
    cardOpen=!cardOpen;
    card.classList.toggle('open',cardOpen);card.querySelector('.tc-head').setAttribute('aria-expanded',cardOpen);
    if(cardOpen)cardList.start();else paintCard();
  }
  function swipe(el){
    let x=null,y=0;
    el.addEventListener('pointerdown',e=>{x=e.clientX;y=e.clientY});
    el.addEventListener('pointercancel',()=>{x=null;el.style.transform=''});
    el.addEventListener('pointermove',e=>{if(x!==null&&!cardOpen&&Math.abs(e.clientX-x)>Math.abs(e.clientY-y))el.style.transform='translateX('+(e.clientX-x)*.4+'px)'});
    el.addEventListener('pointerup',e=>{
      if(x===null)return;
      const dx=e.clientX-x,dy=e.clientY-y;x=null;el.style.transform='';
      if(cardOpen||Math.abs(dx)<40||Math.abs(dx)<Math.abs(dy))return;
      swiped=Date.now();step(dx<0?1:-1);
      el.classList.remove('from-l','from-r');void el.offsetWidth;el.classList.add(dx<0?'from-r':'from-l');
    });
    el.addEventListener('keydown',e=>{if(e.key==='ArrowRight')step(1);else if(e.key==='ArrowLeft')step(-1)});
  }

  /* ---- every term, with a search box and a category picker; used by the card and the full page ---- */
  function maker(into){
    into.innerHTML='<div class="gls-find"><input type="search" autocomplete="off"><select aria-label="Category"></select></div><p class="gls-count"></p><dl></dl>';
    const q=into.querySelector('input'),pick=into.querySelector('select'),dl=into.querySelector('dl');
    function fill(){
      const s=q.value.trim().toLowerCase(),c=pick.value,found=usable().filter(i=>(c===''||G.items[i][0]===+c)&&(!s||(term(i)+' '+def(i)+' '+example(i)).toLowerCase().includes(s)));
      into.querySelector('.gls-count').textContent=found.length?T().count(found.length):T().none;
      dl.textContent='';
      const some=found.slice(0,400);
      for(const i of some){
        const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=term(i);lit(dd,def(i),[s]);
        if(i===cur)dt.className='now';
        dl.append(dt,dd);
        if(example(i)){
          const ex=document.createElement('dd'),tag=document.createElement('b'),text=document.createElement('span');
          ex.className='ex';tag.textContent=T().ex;lit(text,example(i),[term(i),s]);ex.append(tag,text);dl.appendChild(ex);
        }
      }
      if(found.length>some.length){const dd=document.createElement('dd');dd.textContent='… +'+(found.length-some.length);dl.appendChild(dd)}
      dl.scrollTop=0;
    }
    q.addEventListener('input',()=>{if(q.value)pick.value='';fill()});
    q.addEventListener('keydown',e=>e.stopPropagation());
    pick.addEventListener('change',fill);
    return {start(){
      q.placeholder=T().search;q.value='';
      pick.innerHTML='';pick.add(new Option(T().any,''));
      G.cats.forEach((c,i)=>{if(usable().some(k=>G.items[k][0]===i))pick.add(new Option(c,i))});
      if(cur!==null)pick.value=String(G.items[cur][0]);
      fill();
      const now=dl.querySelector('.now');if(now)dl.scrollTop=now.offsetTop-dl.offsetTop-40;
    }};
  }

  /* ---- the ticker ---- */
  const strip=document.createElement('button');
  strip.type='button';strip.id='tip';strip.dataset.tip='list';
  strip.innerHTML='<span class="tip-label"></span><span class="tip-win"><span class="tip-run"></span></span>';
  document.getElementById('top').appendChild(strip);

  /* ---- the full page, opened from the ticker ---- */
  const list=document.createElement('div');
  list.id='gls';list.setAttribute('role','dialog');list.setAttribute('aria-label','Glossary');
  list.innerHTML='<div class="gls-head"><h2></h2><button type="button" data-tip="close" aria-label="Close">✕</button></div><div class="gls-body"></div>';
  document.body.appendChild(list);
  const page=maker(list.querySelector('.gls-body'));
  function open(){list.querySelector('h2').textContent=T().title;list.classList.add('on');page.start()}
  function close(){if(!list.classList.contains('on'))return false;list.classList.remove('on');return true}
  list.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')close()});
  document.addEventListener('click',e=>{
    const b=e.target.closest&&e.target.closest('[data-tip]');if(!b)return;
    const k=b.dataset.tip;
    if(k==='list')open();else if(k==='close')close();else if(k==='card'&&Date.now()-swiped>350)toggleCard();
  });
  let wide=innerWidth;
  addEventListener('resize',()=>{if(innerWidth!==wide){wide=innerWidth;if(cur!==null&&!strip.hidden)run_()}});
  /* settings changed, or Home was drawn again */
  function apply(){
    const on=S.tips!==false,was=!strip.hidden;
    strip.hidden=!on;
    if(cur===null||made!==lang())step(0);else paint();
    if(was!==on)setHH();
  }
  return {apply,paint,close};
})();
