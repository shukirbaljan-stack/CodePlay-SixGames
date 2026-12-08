
function gameCatalog(){
  const panel=area(258,0,1182,900,'catalog-page');
  const head=node(panel,'header','','extra-heading');
  node(head,'h1','Ойындар');
  node(head,'strong','◈ '+user().coins+' монета','coin');
  node(panel,'p','Алдымен бағдарламалау тілін таңда. Содан кейін ойынды аш.','game-intro');
  const filters=controls(panel);
  filters.setAttribute('aria-label','Бағдарламалау тілі');
  courses.filter(c=>languageGames[c.id]).forEach(c=>{
    const button=control(filters,c.name,()=>{playLanguage=c.id;go('10');},
      'choice'+(playLanguage===c.id?' selected':''));
    button.setAttribute('aria-pressed',String(playLanguage===c.id));
  });
  const grid=node(panel,'div','','game-grid');
  for(const [id,title,description,icon,style] of gameChoices){
    const card=node(grid,'article','','game-tile '+style);
    const art=node(card,'div','','new-game-cover');
    coverArt(art,id,icon);
    const body=node(card,'div','','new-game-body');
    node(body,'h2',title);
    node(body,'p',description,'caption');
    const footer=controls(body);
    const score=user().gameStats[playLanguage]?.[id]||0;
    const button=control(footer,'Ойнау',()=>startGame(id),'action');
    button.setAttribute('aria-label',title+' · Ойнау');
    button.disabled=!playLanguage;
    node(footer,'span',playLanguage?'Аяқталды: '+score:'Тілді таңда','caption');
  }
}
let playLanguage=null;
function coverArt(parent,id,icon){
  parent.setAttribute('aria-hidden','true');
  if(id==='cards'){
    ['7♦','J♣','A♥'].forEach((card,index)=>{
      const el=node(parent,'span',card,'art-card card-'+index);
      if(index!==1)el.classList.add('red');
    });
  }else if(id==='cross'||id==='search'){
    const letters=id==='cross'?['','','P','','','A','R','R','A','Y','','','I','','','C','O','N','S','T','','','T','','']
      :Array.from('CODEXAJAVABNINTFTRACELOOP');
    const grid=node(parent,'div','','art-grid');
    letters.forEach((letter,index)=>{
      const isOn=id==='cross'?Boolean(letter):[5,6,7,8,12,13,14,20,21,22,23].includes(index);
      node(grid,'span',letter,isOn?'on':'');
    });
  }else if(id==='bug'){
    const terminal=node(parent,'div','','art-terminal');
    node(terminal,'span','×  print("Сәлем!)');
    node(terminal,'span','✓  print("Сәлем!")');
  }else if(id==='memory'){
    const spread=node(parent,'div','','art-memory');
    ['{ }','↔','≡'].forEach(symbol=>node(spread,'span',symbol));
  }else{
    const belt=node(parent,'div','','art-belt');
    [2,5,8].forEach(n=>node(belt,'span',String(n)));
    node(parent,'span',icon,'art-gear');
    node(parent,'code','x + 1','art-code');
  }
}
function startGame(kind){
  if(!playLanguage||!Object.hasOwn(languageGames,playLanguage)){go('10');return;}
  const choice=gameChoices.find(row=>row[0]===kind);
  if(!choice)return;
  const terms=languageGames[playLanguage].terms;
  const g={kind,choice,lang:playLanguage,terms,owner:db.active,id:crypto.randomUUID(),hint:'',message:''};
  if(kind==='cards')setupCards(g);
  if(kind==='cross')setupCrossword(g);
  if(kind==='search')setupSearch(g);
  if(kind==='factory')setupFactory(g,0);
  if(kind==='bug')setupBugFix(g);
  if(kind==='memory')setupMemory(g);
  game=g;
  go('11');
}
function rewardGame(g){
  if(g.rewarded)return true;
  try{
    db=api('game-result',{login:g.owner,id:g.id,kind:g.kind,language:g.lang,day:today()});
    g.rewarded=true;
    return true;
  }catch(error){
    g.message='Нәтиже сақталмады. Қайта сақтап көр. '+error.message;
    return false;
  }
}
function finishNewGame(g){
  g.finished=true;
  if(g.won)rewardGame(g);
}
function play(){
  if(!game){go('10');return;}
  const g=game;
  const panel=area(0,0,1440,900,'game-room room-'+g.choice[4]);
  const bar=node(panel,'header','','new-game-top');
  control(bar,'← Ойындар',()=>go('10'));
  const heading=node(bar,'div');
  node(heading,'h1',g.choice[1]);
  node(heading,'span',courses.find(c=>c.id===g.lang).name,'language-label');
  const side=controls(bar);
  const coins=node(side,'span','◈ '+user().coins,'coin');
  coins.setAttribute('aria-label','Монета: '+user().coins);
  const hintButton=control(side,'💡 Кеңес',()=>showGameHint(g),'hint-button');
  hintButton.setAttribute('aria-label','Кеңес · Подсказка');
  hintButton.disabled=g.finished;
  const hint=node(panel,'div',g.hint,'game-hint');
  hint.hidden=!g.hint;
  hint.setAttribute('role','status');
  if(g.finished){
    const final=node(panel,'section','','game-finish');
    node(final,'h2',g.kind==='cards'?(g.won?'Партия аяқталды!':g.playerWins===g.rivalWins?'Тең ойын':'Қарсылас жеңді'):'Керемет! Ойын аяқталды');
    if(g.kind==='cards')node(final,'p','Сен '+g.playerWins+' : '+g.rivalWins+' Қарсылас');
    if(g.rewarded)node(final,'p','+5 монета · +25 XP','coin');
    if(g.message)node(final,'p',g.message);
    if(g.won&&!g.rewarded)control(final,'Қайта сақтау',()=>{g.message='';rewardGame(g);go('11');},'action');
    if(g.kind==='factory'&&g.round+1<factoryRounds.length){
      control(final,'Келесі тапсырма →',()=>{setupFactory(g,g.round+1);go('11');},'action');
    }else if(g.kind==='memory'){
      if(g.pairs<16)control(final,'Көбірек жұп →',()=>{setupMemory(g,g.pairs+4);go('11');},'action');
      control(final,'Қайта ойнау',()=>{setupMemory(g,g.pairs);go('11');},'choice');
    }else{
      control(final,'Қайта ойнау',()=>startGame(g.kind),'action');
    }
    return;
  }
  if(g.kind==='cards')drawCards(panel,g);
  if(g.kind==='cross')drawCrossword(panel,g);
  if(g.kind==='search')drawSearch(panel,g);
  if(g.kind==='factory')drawFactory(panel,g);
  if(g.kind==='bug')drawBugFix(panel,g);
  if(g.kind==='memory')drawMemory(panel,g);
}
function showGameHint(g){
  if(g.kind==='cards'){
    if(g.pending===null){g.hint='Алдымен карта таңда. Содан кейін сұраққа арналған мысалды көресің.';}
    else g.hint='Мысал: '+currentCardQuestion(g)[2];
    go('11');
  }else if(g.kind==='cross'){
    const word=g.entries[g.active];
    const missing=word.cells.findIndex((key,index)=>g.letters[key]!==word.term[index]);
    g.hint=missing<0?'Бұл сөз дұрыс жазылған.':word.number+' · '+(missing+1)+'-әріп: '+word.term[missing]+'   ·   '+word.example;
    go('11');
  }else if(g.kind==='search'){
    const word=g.paths.find(entry=>!g.found.has(entry.term));
    const first=word.path[0];
    g.spot=first;
    g.hint=word.term+' сөзі '+(Math.floor(first/g.size)+1)+'-қатар, '+(first%g.size+1)+'-бағаннан басталады.';
    go('11');
  }else if(g.kind==='bug'){
    g.hint=g.bugs[g.bugIndex].hint;
    go('11');
  }else if(g.kind==='memory'){
    memoryHint(g);
  }else{
    g.hint=factoryRounds[g.round].hint;
    const hint=layer.querySelector('.game-hint');
    hint.textContent=g.hint;hint.hidden=false;
  }
}
const suits=['♣','♦','♠','♥'];
function setupCards(g){
  const deck=shuffled(suits.flatMap(suit=>Array.from({length:13},(_,index)=>({suit,rank:index+2}))));
  g.hand=deck.slice(0,6);
  g.rival=deck.slice(6,12);
  const basics={python:'PRINT',js:'CONSOLE',sql:'SELECT',cpp:'COUT',java:'PRINTLN'};
  const first=g.terms.find(item=>item[0]===basics[g.lang]);
  g.questions=[first,...shuffled(g.terms.filter(item=>item!==first)).slice(0,5)];
  g.trump=deck[12].suit;
  g.trick=0;
  g.playerWins=0;
  g.rivalWins=0;
  g.pending=null;
  g.lead=null;
  g.table=[];
  g.resolved=false;
}
function face(card){
  const rank={11:'J',12:'Q',13:'K',14:'A'}[card.rank]||card.rank;
  return String(rank)+card.suit;
}
function legalCard(hand,index,lead){
  return !lead||hand[index].suit===lead.suit||!hand.some(card=>card.suit===lead.suit);
}
function currentCardQuestion(g){return g.questions[g.trick];}
function answerCard(g,option){
  const [term]=currentCardQuestion(g);
  if(option!==term){
    g.message='Қате жауап. Басқа нұсқаны таңда немесе 💡 кеңесті аш.';
    go('11');
    return;
  }
  const yours=g.hand.splice(g.pending,1)[0];
  let lead,follow,playerLead;
  if(g.lead){
    lead=g.lead;follow=yours;playerLead=false;
  }else{
    const candidates=g.rival.filter(card=>card.suit===yours.suit);
    const rival=(candidates.length?candidates:g.rival).reduce((a,b)=>a.rank<=b.rank?a:b);
    g.rival.splice(g.rival.indexOf(rival),1);
    lead=yours;follow=rival;playerLead=true;
  }
  const followerWins=follow.suit===lead.suit?follow.rank>lead.rank:follow.suit===g.trump;
  const win=playerLead?!followerWins:followerWins;
  if(win)g.playerWins++;else g.rivalWins++;
  g.table=playerLead?[yours,follow]:[yours,lead];
  g.pending=null;g.hint='';g.resolved=true;
  g.message=win?'Бұл жүрісті сен алдың.':'Бұл жүрісті қарсылас алды.';
  g.nextLead=!win;
  go('11');
}
function nextTrick(g){
  g.trick++;
  if(g.trick===g.questions.length){
    g.won=g.playerWins>g.rivalWins;
    finishNewGame(g);
  }else{
    g.lead=g.nextLead?g.rival.shift():null;
    g.table=g.lead?[null,g.lead]:[];
    g.resolved=false;g.message='';
    g.options=null;
  }
  go('11');
}
function cardFace(parent,card,click){
  const el=click?control(parent,face(card),click,'playing-card'):node(parent,'div',card?face(card):'','playing-card');
  if(!card)el.classList.add('empty-card');
  else if(card.suit==='♥'||card.suit==='♦')el.classList.add('red');
  return el;
}
function drawCards(panel,g){
  node(panel,'p','Бір масть болса, сол мастьпен жүр. Үлкен карта ұтады, ал козырь басқа мастьті жеңеді. Карта тастау үшін сұраққа жауап бер.','room-rules');
  const grid=node(panel,'div','','card-layout');
  const felt=node(grid,'section','','felt-table');
  const opponent=node(felt,'div','','opponent-hand');
  node(opponent,'strong','Қарсылас · '+g.rivalWins);
  const backs=node(opponent,'div','','card-backs');
  g.rival.forEach(()=>node(backs,'span','','card-back'));
  const center=node(felt,'div','','trick-center');
  node(center,'div','Козырь '+g.trump,'trump-badge');
  const pile=node(center,'div','','trick-cards');
  cardFace(pile,g.table[0]);cardFace(pile,g.table[1]);
  const player=node(felt,'div','','player-hand');
  node(player,'strong','Сен · '+g.playerWins);
  const cards=node(player,'div','','face-hand');
  for(const [index,card] of g.hand.entries()){
    const button=cardFace(cards,card,()=>{
      g.pending=index;g.hint='';g.message='';go('11');
    });
    button.disabled=g.resolved||!legalCard(g.hand,index,g.lead);
    button.classList.toggle('chosen',index===g.pending);
    button.setAttribute('aria-label',face(card)+' картасын таңдау');
    button.setAttribute('aria-pressed',String(index===g.pending));
  }
  const prompt=node(grid,'aside','','game-sidebar');
  node(prompt,'p','Жүріс '+(g.trick+1)+' / '+g.questions.length,'room-eyebrow');
  if(g.resolved){
    node(prompt,'h2',g.message);
    control(prompt,g.trick+1===g.questions.length?'Нәтиже':'Келесі жүріс →',()=>nextTrick(g),'action');
    return;
  }
  if(g.pending===null){
    node(prompt,'h2',g.lead?'Қарсылас карта тастады':'Алдымен карта таңда');
    node(prompt,'p',g.lead?'Қолыңда '+g.lead.suit+' болса, сол мастьпен жүр.':'Картаны таңдаған соң жеңіл сұрақ ашылады.');
    return;
  }
  const [term]=currentCardQuestion(g);
  const names={
    PRINT:'print()',INPUT:'input()',PUSH:'push()',RANGE:'range()',COUNT:'COUNT()',PRINTLN:'println()',
    LENGTH:g.lang==='js'?'.length':'length',CONSOLE:'console.log()',
  };
  g.options??=shuffled([term,...shuffled(g.terms.map(item=>item[0]).filter(item=>item!==term)).slice(0,2)]);
  node(prompt,'h2',term==='PRINT'?'print() деген не?':(names[term]||term)+' не үшін қолданылады?');
  const options=node(prompt,'div','','game-answers');
  for(const option of g.options){
    const [,meaning]=g.terms.find(item=>item[0]===option);
    control(options,meaning,()=>answerCard(g,option));
  }
  if(g.message)node(prompt,'p',g.message,'game-feedback').setAttribute('role','status');
}


function crosswordLayout(terms){
  const key=(x,y)=>x+','+y;
  const coordinate=(start,d,i)=>[start[0]+(d===0?i:0),start[1]+(d===1?i:0)];
  let best=[];
  for(let attempt=0;attempt<45;attempt++){
    const words=shuffled(terms);
    const filled=new Map();
    const placed=[];
    function commit(entry,start,d){
      const [term,clue,example]=entry;
      const cells=Array.from(term,(c,i)=>{
        const point=coordinate(start,d,i);
        const k=key(...point), existing=filled.get(k);
        if(existing)existing.axes.add(d);else filled.set(k,{point,char:c,axes:new Set([d])});
        return k;
      });
      placed.push({term,clue,example,start,d,cells});
    }
    function allowed(term,start,d){
      if(filled.has(key(...coordinate(start,d,-1)))||filled.has(key(...coordinate(start,d,term.length))))return false;
      let crosses=false;
      for(let i=0;i<term.length;i++){
        const [x,y]=coordinate(start,d,i);
        if(Math.abs(x)>7||Math.abs(y)>6)return false;
        const here=filled.get(key(x,y));
        if(here){
          if(here.char!==term[i]||here.axes.has(d))return false;
          crosses=true;
        }else if(d===0?(filled.has(key(x,y-1))||filled.has(key(x,y+1))):
          (filled.has(key(x-1,y))||filled.has(key(x+1,y))))return false;
      }
      return crosses;
    }
    commit(words.shift(),[-2,0],0);
    let added=true;
    while(words.length&&added&&placed.length<6){
      added=false;
      for(const [i,entry] of words.entries()){
        const positions=[];
        for(const tile of filled.values()){
          for(const d of [0,1]){
            if(tile.axes.has(d))continue;
            for(let j=0;j<entry[0].length;j++){
              if(entry[0][j]!==tile.char)continue;
              const start=coordinate(tile.point,d,-j);
              if(allowed(entry[0],start,d))positions.push({start,d});
            }
          }
        }
        if(positions.length){
          const {start,d}=shuffled(positions)[0];
          commit(entry,start,d);words.splice(i,1);added=true;break;
        }
      }
    }
    if(placed.length>best.length)best=placed;
    if(best.length===6)break;
  }
  best.sort((a,b)=>a.start[1]-b.start[1]||a.start[0]-b.start[0]||a.d-b.d);
  let number=0,last='';
  for(const entry of best){
    const k=key(...entry.start);
    if(k!==last){number++;last=k;}
    entry.number=number;
    entry.wheel=shuffled([...entry.term]);
  }
  return best;
}
function setupCrossword(g){
  g.entries=crosswordLayout(g.terms);
  g.active=0;g.position=0;
  g.letters={};
  g.tileInputs={};
}
function chooseEntry(g,index,position=0){
  g.active=index;g.position=position;g.hint='';
  go('11');
  g.tileInputs[g.entries[index].cells[position]]?.focus({preventScroll:true});
}
function typeWheel(g,letter,index){
  const entry=g.entries[g.active];
  const key=entry.cells[g.position];
  g.letters[key]=letter;
  g.wheelUsed??=new Set();
  g.wheelUsed.add(index);
  g.position=Math.min(g.position+1,entry.cells.length-1);
  if(g.wheelUsed.size===entry.wheel.length)g.wheelUsed.clear();
  go('11');
}
function drawCrossword(panel,g){
  node(panel,'p','Сұрақты таңда. Жауапты пернетақтамен жаз немесе шеңбердегі әріптерді ретімен бас.','room-rules');
  const layout=node(panel,'div','','cross-layout');
  const board=node(layout,'section','','cross-board');
  const all=[...new Set(g.entries.flatMap(word=>word.cells))];
  const points=all.map(k=>k.split(',').map(Number));
  const minX=Math.min(...points.map(p=>p[0])),minY=Math.min(...points.map(p=>p[1]));
  const maxX=Math.max(...points.map(p=>p[0])),maxY=Math.max(...points.map(p=>p[1]));
  const span=Math.max(maxX-minX+1,maxY-minY+1);
  board.style.setProperty('--square',Math.min(56,Math.floor(570/span))+'px');
  board.style.gridTemplateColumns='repeat('+(maxX-minX+1)+', var(--square))';
  board.style.gridTemplateRows='repeat('+(maxY-minY+1)+', var(--square))';
  g.tileInputs={};
  const current=g.entries[g.active];
  for(const k of all){
    const [x,y]=k.split(',').map(Number);
    const cell=node(board,'label','','cross-cell');
    cell.style.gridColumn=x-minX+1;cell.style.gridRow=y-minY+1;
    const starts=g.entries.find(word=>word.cells[0]===k);
    if(starts)node(cell,'small',String(starts.number));
    cell.classList.toggle('active',current.cells.includes(k));
    cell.classList.toggle('cursor',current.cells[g.position]===k);
    const field=node(cell,'input');
    g.tileInputs[k]=field;
    field.value=g.letters[k]||'';
    field.maxLength=1;
    field.spellcheck=false;field.autocomplete='off';field.autocapitalize='characters';
    field.setAttribute('aria-label',(y-minY+1)+'-қатар '+(x-minX+1)+'-баған');
    field.onpointerdown=event=>{
      event.preventDefault();
      const contains=current.cells.includes(k);
      const index=contains?g.active:g.entries.findIndex(word=>word.cells.includes(k));
      g.wheelUsed=null;
      chooseEntry(g,index,g.entries[index].cells.indexOf(k));
    };
    field.oninput=()=>{
      const text=field.value.toUpperCase().replace(/[^A-Z]/g,'');
      g.letters[k]=text;
      field.value=text;
      const index=current.cells.indexOf(k);
      if(text&&index>=0&&index+1<current.cells.length)chooseEntry(g,g.active,index+1);
    };
    field.onkeydown=event=>{
      if(event.key==='Backspace'){
        event.preventDefault();
        if(g.letters[k]){delete g.letters[k];field.value='';return;}
        const pos=current.cells.indexOf(k);
        if(pos>0){delete g.letters[current.cells[pos-1]];chooseEntry(g,g.active,pos-1);}
      }
      if(event.key==='Enter'){event.preventDefault();checkCross(g);}
      if(event.key==='ArrowRight'||event.key==='ArrowDown'){
        const pos=current.cells.indexOf(k);
        if(pos>=0&&pos+1<current.cells.length){event.preventDefault();chooseEntry(g,g.active,pos+1);}
      }
      if(event.key==='ArrowLeft'||event.key==='ArrowUp'){
        const pos=current.cells.indexOf(k);
        if(pos>0){event.preventDefault();chooseEntry(g,g.active,pos-1);}
      }
      if(/^[a-z]$/i.test(event.key)&&!event.ctrlKey&&!event.altKey&&!event.metaKey){
        event.preventDefault();
        g.letters[k]=event.key.toUpperCase();field.value=g.letters[k];
        const pos=current.cells.indexOf(k);
        if(pos>=0&&pos+1<current.cells.length)chooseEntry(g,g.active,pos+1);
      }
    };
  }
  const side=node(layout,'aside','','game-sidebar puzzle-sidebar');
  node(side,'h2','Сұрақтар');
  const clues=node(side,'div','','cross-clues');
  g.entries.forEach((entry,index)=>{
    const direction=entry.d?'↓':'→';
    const button=control(clues,entry.number+direction+'  '+entry.clue,()=>{
      g.wheelUsed=null;chooseEntry(g,index);
    },index===g.active?'choice selected':'choice');
    button.setAttribute('aria-pressed',String(index===g.active));
  });
  const wheelContainer=node(side,'div','','letter-wheel');
  wheelContainer.setAttribute('aria-label','Әріптер');
  current.wheel.forEach((letter,index)=>{
    const angle=2*Math.PI*index/current.wheel.length-Math.PI/2;
    const button=control(wheelContainer,letter,()=>typeWheel(g,letter,index),'wheel-key');
    button.style.left=(50+39*Math.cos(angle))+'%';
    button.style.top=(50+39*Math.sin(angle))+'%';
    button.disabled=g.wheelUsed?.has(index)||false;
  });
  node(wheelContainer,'span',String(current.number)+(current.d?'↓':'→'),'wheel-number');
  const tools=controls(side);
  control(tools,'Тексеру',()=>checkCross(g),'action');
  control(tools,'Әріптерді қайта алу',()=>{g.wheelUsed=null;go('11');});
  if(g.message)node(side,'p',g.message,'game-feedback');
}
function checkCross(g){
  const solved=g.entries.filter(word=>word.cells.every((key,index)=>g.letters[key]===word.term[index]));
  if(solved.length===g.entries.length){g.won=true;finishNewGame(g);}
  else g.message='Дұрыс сөздер: '+solved.length+' / '+g.entries.length+'. Толмаған немесе қате ұяшықтарды тексер.';
  go('11');
}

function setupSearch(g){
  g.size=9;
  const n=g.size;
  const track=[];
  const spin=Math.floor(Math.random()*4);
  const rotate=(r,c)=>spin===1?[c,n-1-r]:spin===2?[n-1-r,n-1-c]:spin===3?[n-1-c,r]:[r,c];
  for(let row=0;row<n;row++){
    for(let j=0;j<n;j++){
      const col=row%2?n-1-j:j;
      const [r,c]=rotate(row,col);
      track.push(r*n+c);
    }
  }
  if(Math.random()<.5)track.reverse();
  g.grid=Array.from({length:n*n},()=>String.fromCharCode(65+Math.floor(Math.random()*26)));
  g.paths=[];
  const words=shuffled(g.terms).slice(0,6);
  let at=Math.floor(Math.random()*5);
  for(const [term,clue,example] of words){
    let path=track.slice(at,at+term.length);
    if(Math.random()<.5)path=path.reverse();
    g.paths.push({term,clue,example,path});
    path.forEach((cell,index)=>{g.grid[cell]=term[index];});
    at+=term.length+2+Math.floor(Math.random()*3);
  }
  g.pick=[];g.found=new Set();g.spot=null;
}
function drawSearch(panel,g){
  node(panel,'p','Көрші әріптерді басып немесе сүйреп сөз құра. Жол бұрыла алады. Қиғаш жүріс жоқ.','room-rules');
  const layout=node(panel,'div','','search-layout');
  const board=node(layout,'section','','search-grid');
  board.style.gridTemplateColumns='repeat('+g.size+',1fr)';
  const marked=new Map();
  for(const [index,item] of g.paths.entries()){
    if(g.found.has(item.term))for(const cell of item.path)marked.set(cell,index);
  }
  let pointer=null,moved=false,startCell=-1;
  const cells=g.grid.map((letter,index)=>{
    const button=control(board,letter,()=>{},'search-cell');
    button.dataset.cell=index;
    button.setAttribute('aria-label',(Math.floor(index/g.size)+1)+'-қатар '+(index%g.size+1)+'-баған: '+letter);
    button.onkeydown=event=>{
      if(event.key===' '||event.key==='Enter'){event.preventDefault();add(index);}
    };
    if(marked.has(index))button.dataset.color=marked.get(index);
    if(index===g.spot)button.classList.add('hint-cell');
    if(g.pick.includes(index))button.classList.add('picked');
    if(marked.has(index))button.disabled=true;
    return button;
  });
  const sidebar=node(layout,'aside','','game-sidebar');
  node(sidebar,'h2','Сөздер '+g.found.size+' / '+g.paths.length);
  const words=node(sidebar,'ul','','search-words');
  for(const item of g.paths){
    const li=node(words,'li',item.term,g.found.has(item.term)?'found':'');
    li.title=item.clue;
  }
  const sequence=node(sidebar,'div',g.pick.map(i=>g.grid[i]).join('')||'—','search-sequence');
  const tools=controls(sidebar);
  control(tools,'Тексеру',()=>checkSearch(g),'action');
  control(tools,'Тазалау',()=>{g.pick=[];g.message='';go('11');});
  if(g.message)node(sidebar,'p',g.message,'game-feedback');
  function sync(){
    cells.forEach((cell,i)=>cell.classList.toggle('picked',g.pick.includes(i)));
    sequence.textContent=g.pick.map(i=>g.grid[i]).join('')||'—';
  }
  function add(index){
    if(marked.has(index))return;
    const last=g.pick.at(-1);
    if(last===index)return;
    if(g.pick.at(-2)===index){g.pick.pop();sync();return;}
    const distance=last===undefined?1:Math.abs(Math.floor(index/g.size)-Math.floor(last/g.size))+Math.abs(index%g.size-last%g.size);
    if(distance!==1||g.pick.includes(index))g.pick=[];
    g.pick.push(index);
    sync();
  }
  function at(event){
    const cell=document.elementFromPoint(event.clientX,event.clientY)?.closest('.search-cell');
    return cell&&board.contains(cell)?Number(cell.dataset.cell):-1;
  }
  board.onpointerdown=event=>{
    const index=at(event);
    if(index<0||marked.has(index)||pointer!==null)return;
    event.preventDefault();
    pointer=event.pointerId;moved=false;startCell=index;
    board.setPointerCapture(pointer);
    add(index);
  };
  board.onpointermove=event=>{
    if(event.pointerId!==pointer)return;
    const index=at(event);
    if(index<0||index===g.pick.at(-1))return;
    if(index!==startCell)moved=true;
    const last=g.pick.at(-1);
    if(last!==undefined&&Math.abs(Math.floor(index/g.size)-Math.floor(last/g.size))+Math.abs(index%g.size-last%g.size)!==1)return;
    add(index);
  };
  board.onpointerup=event=>{
    if(event.pointerId!==pointer)return;
    pointer=null;
    if(moved)checkSearch(g);
  };
  board.onpointercancel=()=>{pointer=null;};
}
function checkSearch(g){
  const letters=g.pick.map(i=>g.grid[i]).join('');
  const reversed=[...letters].reverse().join('');
  const word=g.paths.find(item=>!g.found.has(item.term)&&(item.term===letters||item.term===reversed)&&
    item.path.length===g.pick.length&&
    (item.path.every((cell,i)=>cell===g.pick[i])||item.path.every((cell,i)=>cell===g.pick.at(-1-i))));
  g.hint='';g.spot=null;
  if(word){
    g.found.add(word.term);g.message='Табылды: '+word.term;
    g.pick=[];
    if(g.found.size===g.paths.length){g.won=true;finishNewGame(g);}
  }else{
    g.message='Бұл жолда іздеу тізіміндегі сөз жоқ. Көрші әріптерді ретімен таңда.';
    g.pick=[];
  }
  go('11');
}


function setupFactory(g,round){
  g.round=round;
  g.id=crypto.randomUUID();
  g.expression=factoryRounds[round].starter;
  g.output=[];g.running=false;g.finished=false;g.rewarded=false;g.won=false;
  g.hint='';g.message='';
}
function evaluateFactory(expression){
  const parts=expression.match(/[0-9]+|x|[()+*-]|\s+|./g)||[];
  const tokens=parts.filter(item=>Boolean(item.trim()));
  let index=0;
  function atom(){
    const token=tokens[index++];
    if(token==='x')return x=>x;
    if(/^\d{1,5}$/.test(token||''))return ()=>Number(token);
    if(token==='-'){const value=atom();return x=>-value(x);}
    if(token==='('){
      const value=sum();
      if(tokens[index++]!==')')throw Error('Жабылатын жақша жетіспейді: )');
      return value;
    }
    throw Error('x, сан және +, -, * амалдарын ғана қолдан.');
  }
  function multiply(){
    let value=atom();
    while(tokens[index]==='*'){
      index++;
      const left=value,right=atom();
      value=x=>left(x)*right(x);
    }
    return value;
  }
  function sum(){
    let value=multiply();
    while(tokens[index]==='+'||tokens[index]==='-'){
      const plus=tokens[index++]==='+';
      const left=value,right=multiply();
      value=x=>plus?left(x)+right(x):left(x)-right(x);
    }
    return value;
  }
  const evaluator=sum();
  if(index!==tokens.length)throw Error('Өрнекті тексер. Мысалы: x + 1');
  return evaluator;
}
function drawFactory(panel,g){
  const [question,template]=factoryTasks[g.lang][g.round];
  const rule=factoryRounds[g.round];
  const scene=node(panel,'div','','factory-layout');
  const machine=node(scene,'section','','factory-machine');
  node(machine,'span','ТАПСЫРМА '+(g.round+1)+' / '+factoryRounds.length,'room-eyebrow');
  node(machine,'h2',question);
  const conveyor=node(machine,'div','','factory-conveyor');
  conveyor.classList.toggle('moving',g.running);
  const feeds=node(conveyor,'div','','factory-feed');
  node(feeds,'small','Кіріс');
  const values=node(feeds,'div','','belt-cells');
  rule.inputs.forEach((number,index)=>{
    const item=node(values,'span',String(number),'belt-value');
    if(index<g.output.length)item.classList.add('fed');
    if(g.running&&index===g.output.length)item.classList.add('active-feed');
  });
  const gear=node(conveyor,'div','⚙','factory-gear');
  gear.setAttribute('aria-hidden','true');
  const results=node(conveyor,'div','','factory-feed');
  node(results,'small','Шығыс');
  const actual=node(results,'div','','belt-cells');
  rule.inputs.forEach((_,index)=>node(actual,'span',String(g.output[index]??'–'),'belt-value '+(index<g.output.length?'delivered':'waiting')));
  const goal=node(machine,'div','','factory-goal');
  node(goal,'strong','Күтілетін нәтиже');
  node(goal,'span',rule.inputs.map(rule.goal).join('   ·   '));
  const editor=node(scene,'aside','','game-sidebar factory-editor');
  node(editor,'h2','Бір өрнекті өзгерт');
  node(editor,'p','x — конвейерден келген сан. Төмендегі өріске жаңа өрнек жаз.');
  const code=node(editor,'pre',template.replace('EXPR',g.expression||'…'),'factory-code');
  const field=node(editor,'input','','field factory-expression');
  field.type='text';field.value=g.expression;field.maxLength=60;field.spellcheck=false;
  field.disabled=g.running;
  field.setAttribute('aria-label','Код өрнегі');
  field.oninput=()=>{
    g.expression=field.value;
    code.textContent=template.replace('EXPR',g.expression||'…');
  };
  const start=()=>runFactory(g);
  field.onkeydown=event=>{if(event.key==='Enter')start();};
  const run=control(editor,g.running?'Конвейер жүріп жатыр…':'▶ Іске қосу',start,'action');
  run.disabled=g.running;
  if(g.message)node(editor,'p',g.message,'game-feedback').setAttribute('role','status');
}
async function runFactory(g){
  if(g.running||g.finished)return;
  const rule=factoryRounds[g.round];
  let values;
  try{
    if(g.expression.length>60)throw Error('Өрнек 60 таңбадан аспасын.');
    const evaluate=evaluateFactory(g.expression);
    values=rule.inputs.map(evaluate);
    if(values.some(value=>!Number.isSafeInteger(value)))throw Error('Нәтиже бүтін сан болуы керек.');
  }catch(error){
    g.message=error.message;go('11');return;
  }
  g.running=true;g.output=[];g.message='';
  go('11');
  for(const value of values){
    await new Promise(resolve=>setTimeout(resolve,390));
    if(page!=='11'||game!==g)return;
    g.output.push(value);
    go('11');
  }
  g.running=false;
  if(values.every((value,index)=>value===rule.goal(rule.inputs[index]))){
    g.won=true;finishNewGame(g);
  }else{
    g.message='Шығыс сандары күтілетін нәтижеге тең емес. Өрнекті түзет немесе 💡 кеңесті аш.';
  }
  go('11');
}


function setupBugFix(g){
  g.bugs=shuffled(bugChallenges[g.lang]).map(([task,broken,fixes,hint])=>({
    task,broken,correct:fixes[0],fixes:shuffled(fixes),hint,
  }));
  g.bugIndex=0;
  g.patched=false;
  g.wrongFix=null;
}
function drawBugFix(panel,g){
  const bug=g.bugs[g.bugIndex];
  node(panel,'p','Мақсатты оқы, қатесі бар кодты қарап шық және дұрыс түзетуді таңда.','room-rules');
  const layout=node(panel,'div','','bug-layout');
  const editor=node(layout,'section','','bug-editor');
  node(editor,'span',(g.bugIndex+1)+' / '+g.bugs.length+' · '+(g.patched?'ТҮЗЕТІЛДІ':'ҚАТЕСІ БАР КОД'),'bug-code-label');
  node(editor,'h2',bug.task);
  const listing=node(editor,'div','','bug-listing');
  (g.patched?bug.correct:bug.broken).split('\n').forEach((line,index)=>{
    const row=node(listing,'div','','bug-line');
    node(row,'span',String(index+1),'line-number');
    node(row,'code',line);
  });
  const fixes=node(layout,'aside','','game-sidebar');
  node(fixes,'h2',g.patched?'Дұрыс түзетілді':'Қай нұсқа дұрыс?');
  if(g.patched){
    node(fixes,'p',bug.hint);
    control(fixes,g.bugIndex+1===g.bugs.length?'Нәтиже':'Келесі тапсырма →',()=>{
      g.bugIndex++;
      g.hint='';g.wrongFix=null;g.patched=false;
      if(g.bugIndex===g.bugs.length){g.won=true;finishNewGame(g);}
      go('11');
    },'action');
  }else{
    const choices=node(fixes,'div','','game-answers bug-options');
    for(const fix of bug.fixes){
      const button=control(choices,fix,()=>{
        g.patched=fix===bug.correct;
        g.wrongFix=g.patched?null:fix;
        if(g.patched)g.hint='';
        go('11');
      },'choice'+(g.wrongFix===fix?' bad':''));
      button.disabled=g.wrongFix===fix;
    }
    if(g.wrongFix)node(fixes,'p','Бұл нұсқа тапсырма шартын орындамайды. Басқа түзетуді таңда немесе 💡 кеңесті аш.','game-feedback').setAttribute('role','status');
  }
}
function setupMemory(g,pairs=8){
  const content=[
    ...g.terms.map(([term,clue])=>[term,clue]),
    ...memoryTerms[g.lang],
  ];
  const selected=shuffled(content).slice(0,pairs);
  g.id=crypto.randomUUID();
  g.pairs=pairs;
  g.deck=shuffled(selected.flatMap(([term,meaning],pair)=>[
    {pair,text:term,kind:'term'}, {pair,text:meaning,kind:'meaning'},
  ]));
  g.open=[];
  g.matches=new Set();
  g.preview=[];
  g.attempts=0;
  g.busy=false;
  g.hint='';g.message='';g.finished=false;g.rewarded=false;g.won=false;
}
function memoryHint(g){
  if(g.busy)return;
  const pair=g.open.length?g.deck[g.open[0]].pair:g.deck.find(card=>!g.matches.has(card.pair))?.pair;
  g.preview=g.deck.flatMap((card,index)=>card.pair===pair?[index]:[]);
  g.hint='Осы екі карта жұп құрайды. Оларды ашып көр.';
  go('11');
}
function memoryFlip(g,index){
  const card=g.deck[index];
  if(g.busy||g.matches.has(card.pair)||g.open.includes(index))return;
  if(g.preview.length&&!g.preview.includes(index)){g.preview=[];g.hint='';}
  g.open.push(index);
  g.message='';
  if(g.open.length===2){
    g.attempts++;
    const first=g.deck[g.open[0]];
    g.preview=[];g.hint='';
    if(first.pair===card.pair){
      g.matches.add(card.pair);
      g.open=[];
      g.message='Жұп табылды!';
      if(g.matches.size===g.pairs){g.won=true;finishNewGame(g);}
    }else{
      g.busy=true;
      g.message='Бұл екеуі жұп емес.';
      const deck=g.deck;
      setTimeout(()=>{
        if(game!==g||g.deck!==deck||page!=='11')return;
        g.open=[];g.busy=false;go('11');
      },1250);
    }
  }
  go('11');
  if(!g.finished&&!g.busy)layer.querySelector('.memory-card[data-index="'+index+'"]:not(:disabled)')?.focus({preventScroll:true});
}
function drawMemory(panel,g){
  node(panel,'p','Бір термин мен оның анықтамасын тап. Бір жүрісте екі карта ашылады.','room-rules');
  const toolbar=controls(panel);
  toolbar.classList.add('memory-controls');
  const sizes=node(toolbar,'div','','extra-controls');
  sizes.setAttribute('aria-label','Жұп саны');
  for(const size of [8,12,16]){
    const button=control(sizes,size+' жұп',()=>{setupMemory(g,size);go('11');},
      'choice'+(size===g.pairs?' selected':''));
    button.disabled=size===g.pairs;
  }
  node(toolbar,'strong','Табылды: '+g.matches.size+' / '+g.pairs+' · Жүріс: '+g.attempts,'memory-count');
  const board=node(panel,'section','','memory-board');
  board.style.setProperty('--cards-per-row',g.pairs===8?4:8);
  const mode=g.pairs===8?' wide':'';
  for(const [index,card] of g.deck.entries()){
    const matched=g.matches.has(card.pair), preview=g.preview.includes(index);
    const open=g.open.includes(index), show=matched||preview||open;
    const button=control(board,show?card.text:'',()=>memoryFlip(g,index),
      'memory-card'+mode+(show?' face-up':'')+(matched?' matched':'')+(preview?' preview':'')+
      (show?' '+card.kind:''));
    button.dataset.index=index;
    button.setAttribute('aria-label',show?card.text+(matched?' — жұп табылды':''):'Жасырын карта '+(index+1));
    button.setAttribute('aria-pressed',String(open));
    button.disabled=matched;
    if(!show)node(button,'span','{ }','memory-symbol').setAttribute('aria-hidden','true');
  }
  if(g.message)node(panel,'p',g.message,'memory-message').setAttribute('role','status');
}

