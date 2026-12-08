
const catalog = [
  ['bot','body','Робот',0,'🤖'],['fox','body','Түлкі',0,'🦊'],
  ['astro','body','Ғарышкер',35,'👩‍🚀'],
  ['hoodie','clothes','Күлгін худи',0,'🟣'],['vest','clothes','Көк кеудеше',0,'🔷'],
  ['spacesuit','clothes','Скафандр',25,'🛡️'],
  ['none','accessory','Аксессуарсыз',0,'○'],['cap','accessory','Кепка',0,'🧢'],
  ['crown','accessory','Тәж',40,'👑'],['glasses','accessory','Көзілдірік',20,'🕶️'],
];
const glossary = [
  ['variable','айнымалы','A variable stores a value.','score = 10'],
  ['function','функция','A function can return a result.','def double(x): return x * 2'],
  ['loop','цикл','A loop repeats an action.','for i in range(3): print(i)'],
  ['bug','қате','Find and fix the bug.','IndexError: list index out of range'],
  ['string','мәтіндік жол','A string contains characters.','name = "Aru"'],
  ['array','массив','An array holds multiple items.','const colors = ["red", "blue"];'],
  ['condition','шарт','A condition can be true or false.','if score >= 10:'],
  ['argument','аргумент','Pass an argument to a function.','print("Hello")'],
  ['return','мәнді қайтару','Return sends a value back.','return result'],
  ['output','шығыс нәтижесі','Read the program output.','console.log("Hello");'],
  ['input','енгізу','The program reads user input.','name = input()'],
  ['database','деректер базасы','The database stores records.','CREATE DATABASE codeplay;'],
  ['query','сұраныс','Run a query to read data.','SELECT name FROM users;'],
  ['table','кесте','A table has rows and columns.','SELECT * FROM scores;'],
  ['join','кестелерді біріктіру','A join combines related rows.','FROM users JOIN scores ON users.id = scores.user_id'],
  ['server','сервер','The server receives a request.','GET /lessons'],
  ['request','сұрау','The client sends a request.','fetch("/lessons")'],
  ['response','жауап','The server sends a response.','200 OK'],
  ['debug','қатені іздеп түзету','Debug the program step by step.','print(total)'],
  ['deploy','іске қосу','Deploy the app after testing it.','Deploy version 2 to production.'],
  ['feature','жаңа мүмкіндік','The store is a new feature.','Feature: avatar wardrobe'],
  ['review','тексеру','Review the code before merging.','Code review'],
  ['commit','өзгерістерді тіркеу','Save your changes in a commit.','git commit -m "Add glossary"'],
  ['branch','тармақ','Create a branch for the feature.','git switch -c glossary'],
];

function node(parent, tag, content='', cls=''){
  const element=document.createElement(tag);
  element.className=cls;
  element.textContent=content;
  parent.append(element);
  return element;
}
function control(parent,label,action,cls='choice'){
  const element=node(parent,'button',label,cls);
  element.type='button';
  element.onclick=action;
  return element;
}
function area(x,y,w,h,classes=''){
  return put('section',x,y,w,h,'extra-page '+classes);
}
function controls(parent){
  return node(parent,'div','','extra-controls');
}
function extrasNav(){
  button(26,650,210,44,'▤  Сөздер',()=>go('16'),page==='16'?'action':'choice');
}
function openAccountForm(){
  const panel=area(760,124,600,625,'account-form');
  const login=page==='01';
  node(panel,'h1',login?'Кіру':'Аккаунт жасау');
  node(panel,'p','Атыңды кез келген тілде жаз. Цифрларды да қолдануға болады. Жаңа атқа жергілікті профиль бірден ашылады.','caption');
  const form=node(panel,'form');
  const nameLabel=node(form,'label','Атың');
  const name=node(nameLabel,'input','','field account-input');
  name.autocomplete='username';
  name.maxLength=64;
  name.placeholder='Мысалы: Аружан2026, 李8, Alex_7';
  const passLabel=node(form,'label','Құпиясөз (міндетті емес)');
  const pass=node(passLabel,'input','','field account-input');
  pass.type='password';
  pass.maxLength=1024;
  pass.autocomplete=login?'current-password':'new-password';
  function enter(demo=false){
    try {
      db=api(login?'login':'register',{name:demo?'aru_dev':name.value,password:demo?'secret123':pass.value});
      courseIndex=0;noteID=undefined;noteSearch='';resetExtras();go('03');
      if(db.guest)notify('Құпиясөз сәйкес келмеді. Бөлек қонақ профилі ашылды.');
    }catch(error){notify(error.message);}
  }
  form.onsubmit=e=>{e.preventDefault();enter();};
  const submit=node(form,'button',login?'Кіру':'Аккаунт жасау','action');
  submit.type='submit';
  const links=controls(panel);
  control(links,login?'Тіркелу':'Менде аккаунт бар',()=>go(login?'02':'01'));
  control(links,'Демо аккаунт',()=>enter(true));
  control(links,'Басты бет',()=>go('00'));
}
let wordMode='cards', wordIndex=0, flipped=false, wordQuestion=null, wordFeedback='';
function resetExtras(){
  playLanguage=null;
  wordMode='cards';wordIndex=0;flipped=false;wordQuestion=null;wordFeedback='';
  chatLog=[];chatPending=null;
}
function vocabulary(){
  const panel=area(258,0,1182,900,'words-page');
  node(panel,'h1','Сөздер');
  node(panel,'p','IT English · Терминдерді жаттап, мысалдарымен қайтала.','caption');
  const tabs=controls(panel);
  for(const [mode,label] of [['cards','Карточкалар'],['practice','Жаттығу']]){
    control(tabs,label,()=>{wordMode=mode;wordQuestion=null;wordFeedback='';go('16');},
      wordMode===mode?'choice selected':'choice');
  }
  const known=user().vocabulary;
  const count=glossary.filter(([term])=>known[term]).length;
  node(panel,'p','Меңгерілген сөздер · '+count+' / '+glossary.length,'coin word-progress');
  const progress=node(panel,'progress');progress.value=count;progress.max=glossary.length;
  const shelf=node(panel,'div','','word-layout');
  const list=node(shelf,'div','','word-list');
  glossary.forEach(([term],index)=>control(list,(known[term]?'✓  ':'')+term,()=>{
    wordIndex=index;wordMode='cards';flipped=false;go('16');
  },'choice'+(wordMode==='cards'&&wordIndex===index?' selected':'')));
  const main=node(shelf,'article','','word-main');
  function remember(term,correct){
    try{db=api('word',{word:term,known:correct});return true;}
    catch(error){notify(error.message);return false;}
  }
  if(wordMode==='cards'){
    const [term,translation,example,code]=glossary[wordIndex];
    const card=control(main,flipped?translation:term,()=>{flipped=!flipped;go('16');},'flashcard');
    card.setAttribute('aria-label',(flipped?translation:term)+' · Аударманы ауыстыру');
    node(main,'p',flipped?example:'Аудармасын көру үшін карточканы бас.','caption');
    if(flipped)node(main,'pre',code,'code-panel');
    const actions=controls(main);
    const next=delta=>{wordIndex=(wordIndex+glossary.length+delta)%glossary.length;flipped=false;go('16');};
    control(actions,'← Артқа',()=>next(-1));
    control(actions,known[term]?'Қайта үйренемін':'Меңгердім',()=>{if(remember(term,!known[term]))go('16');},'action');
    control(actions,'Келесі →',()=>next(1));
  }else{
    if(!wordQuestion){
      const pool=glossary.filter(([term])=>!known[term]);
      let [term,meaning]=shuffled(pool.length?pool:glossary)[0];
      const options=shuffled([meaning,...shuffled(glossary.map(w=>w[1]).filter(x=>x!==meaning)).slice(0,3)]);
      wordQuestion={term,meaning,options};
    }
    const {term,meaning,options}=wordQuestion;
    node(main,'h2','Аудармасын таңда');
    node(main,'div',term,'flashcard word-prompt');
    const answers=node(main,'div','','stack');
    options.forEach(option=>{
      const correct=option===meaning;
      const b=control(answers,option,()=>{
        if(!remember(term,correct))return;
        wordFeedback=correct?'Дұрыс!':'Дұрыс жауап: '+meaning;
        go('16');
      },'choice'+(wordFeedback&&correct?' good':''));
      b.disabled=Boolean(wordFeedback);
    });
    if(wordFeedback){
      node(main,'p',wordFeedback,'feedback').setAttribute('role','status');
      control(main,'Келесі сөз',()=>{wordFeedback='';wordQuestion=null;go('16');},'action');
    }
  }
}
function wardrobe(){
  const panel=area(258,0,1182,900,'wardrobe-page');
  const head=node(panel,'header','','extra-heading');
  control(head,'← Профиль',()=>go('15'));
  node(head,'strong','◈ '+user().coins+' монета','coin');
  node(panel,'h1','Менің кейіпкерім');
  const layout=node(panel,'div','','wardrobe-layout');
  const preview=node(layout,'div','','avatar-preview');
  const outfit={body:'bot',clothes:'hoodie',accessory:'none',...user().outfit};
  const figure=node(preview,'div','','character '+outfit.clothes);
  figure.setAttribute('role','img');
  figure.setAttribute('aria-label','Киіндірілген кейіпкер');
  node(figure,'div',catalog.find(item=>item[0]===outfit.body)[4],'character-head');
  node(figure,'div','','character-torso');
  node(figure,'div','','character-legs');
  if(outfit.accessory!=='none')node(figure,'div',catalog.find(item=>item[0]===outfit.accessory)[4],
    'character-accessory '+outfit.accessory);
  node(preview,'h2',user().name);
  const shop=node(layout,'div','','wardrobe-shop');
  for(const [slot,title] of [['body','Кейіпкерлер'],['clothes','Киімдер'],['accessory','Аксессуарлар']]){
    node(shop,'h2',title);
    const row=node(shop,'div','','shop-row');
    catalog.filter(item=>item[1]===slot).forEach(([id,,label,price,icon])=>{
      const selected=outfit[slot]===id, owned=!price||user().owned.includes(id);
      const b=control(row,icon+'  '+label,()=>{
        try{db=api('equip',{item:id});panel.remove();wardrobe();}catch(error){notify(error.message);}
      },'choice'+(selected?' selected':''));
      node(b,'small',selected?'Таңдалған':owned?(price?'Сатып алынған':'Тегін'):'◈ '+price);
      b.disabled=selected;
    });
  }
}
let chatLog=[],chatPending=null;
const offlineTopics=[
  [/for.*while|while.*for/i,'for тізімдегі элементтерді аралайды немесе белгілі бір рет қайталайды. while шарт ақиқат болғанша қайталанады.\n\nfor i in range(3):\n    print(i)\n\nwhile lives > 0:\n    lives -= 1'],
  [/postgres|postgresql|постгре/i,'PostgreSQL — реляциялық деректер базасы. CodePlay оны аккаунттарды, үлгерімді, ойын рекордтарын және дүкен заттарын сақтау үшін қолданады. Кестеден жолдарды оқу мысалы:\nSELECT display_name, xp FROM codeplay.users ORDER BY xp DESC;'],
  [/syntaxerror|синтакси/i,'SyntaxError кодтың грамматикасына қатысты. Қате көрсеткен жолды және оның алдындағы жолды тексер: жабылмаған жақша, тырнақша немесе Python-дағы қос нүкте жиі себеп болады.'],
  [/typeerror/i,'TypeError операция сәйкес келмейтін типке қолданылғанда шығады. Python-да "3" + 2 жарамсыз. Сан қосу үшін int("3") + 2, мәтін біріктіру үшін "3" + str(2) қолданылады.'],
  [/indexerror/i,'IndexError тізімнің шекарасынан шыққанда пайда болады. [10, 20] үшін 0 және 1 индекстері жарамды. Бүкіл тізімді аралау үшін for value in values: қолданып көр.'],
  [/қай ойын|игр|games?/i,'Ойындар бөлімінде кодтың нәтижесін болжауға, қатені іздеуге, жолдарды жинауға және роботты басқаруға болады. Ойын соңында жиналған ұпай монетаға айналады.'],
];
function offlineAnswer(question){
  const q=question.toLowerCase().trim();
  const topic=offlineTopics.find(([pattern])=>pattern.test(q));
  if(topic)return topic[1];
  const word=glossary.find(([term])=>q.split(/[^\p{L}\p{N}_-]+/u).includes(term));
  if(word)return word[0]+' — '+word[1]+'\n'+word[2]+'\n\n'+word[3];
  const match=courses.flatMap(c=>c.lessons).find(l=>q.includes(l.title.toLowerCase())||
    l.title.toLowerCase().split(' ').some(w=>w.length>=4&&q.split(/[^\p{L}\p{N}_]+/u).includes(w)));
  return match?match.theory+'\n\n'+match.code:'Бұл сұраққа жергілікті анықтамада жауап табылмады. Модель қолжетімді болғанда, сұрағыңды қайта жібер.';
}
function tutorChat(){
  const panel=area(296,632,602,242,'tutor-chat');
  node(panel,'h2','ЖИ-мен чат');
  const log=node(panel,'div','','chat-log');
  log.setAttribute('role','log');
  const form=node(panel,'form');
  const ask=node(form,'input','','field');
  ask.setAttribute('aria-label','ЖИ мұғалімге сұрақ');
  ask.placeholder='Сұрағыңды жаз…';
  ask.maxLength=4000;
  const submit=node(form,'button','Жіберу','action');
  submit.type='submit';
  const status=node(panel,'small','Сұрағыңды қазақша, орысша немесе басқа тілде жаза аласың.','caption');
  function draw(){
    log.replaceChildren();
    for(const entry of chatLog)node(log,'p',entry.content,'chat-'+entry.role);
    log.scrollTop=log.scrollHeight;
    submit.disabled=Boolean(chatPending);
    if(chatPending)status.textContent='Жауап дайындалып жатыр… Бірінші сұрақ ұзағырақ болуы мүмкін.';
  }
  form.onsubmit=async event=>{
    event.preventDefault();
    const question=ask.value.trim();
    if(!question||chatPending)return;
    const history=chatLog.slice(-10);
    const turn={};
    chatPending=turn;
    chatLog.push({role:'user',content:question});
    ask.value='';draw();
    let result;
    try{
      const response=await fetch('api/tutor',{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question,history})
      });
      result=await response.json();
    }catch{result={mode:'offline',error:'ЖИ қызметіне қосылу мүмкін болмады.'};}
    if(chatPending!==turn)return;
    chatPending=null;
    const connected=result.mode==='model';
    chatLog.push({role:'assistant',content:connected?result.answer:
      [result.error,'Жергілікті анықтама',offlineAnswer(question)].filter(Boolean).join('\n\n')});
    if(page==='13'&&!panel.isConnected){go('13');return;}
    status.textContent=connected?(result.provider==='local'?'Модель ноутбукте жұмыс істеп тұр':'Модель қосулы'):'Жергілікті анықтама · модель қолжетімсіз';
    draw();
  };
  draw();
}

