const $=id=>document.getElementById(id);
const DB_KEY='samantha_ultimate_chat_v2', PREF_KEY='samantha_ultimate_prefs_v2', MEMORY_KEY='samantha_local_memory_v1';
let history=loadJSON(DB_KEY,[]), prefs=loadJSON(PREF_KEY,{}), memories=loadJSON(MEMORY_KEY,[]);
let voices=[], recognition=null, planEnabled=false, attachment=null;
const messages=$('messages');
function loadJSON(key,fallback){try{const v=JSON.parse(localStorage.getItem(key)||'null');return v??fallback}catch{return fallback}}
function persist(){localStorage.setItem(DB_KEY,JSON.stringify(history.slice(-100)))}
function persistMemory(){localStorage.setItem(MEMORY_KEY,JSON.stringify(memories.slice(-100)))}
function addMessage(role,content,source=''){
 const el=document.createElement('article');el.className='bubble '+role;
 const body=document.createElement('div');body.textContent=content;el.append(body);
 if(source){const meta=document.createElement('div');meta.className='meta';meta.textContent=source;el.append(meta)}
 messages.append(el);messages.scrollTop=messages.scrollHeight;
}
function render(){messages.innerHTML='';if(!history.length){addMessage('assistant','नमस्ते! मैं Samantha हूँ। हिंदी या English में बात करें। Memory और Plan mode toolbar से इस्तेमाल करें।');return}history.forEach(m=>addMessage(m.role,m.content,m.source||''))}
function setStatus(t){$('connection').textContent=t}
function offlineReply(text){
 const q=text.toLowerCase();
 if(/नमस्ते|hello|^hi\b/.test(q))return 'नमस्ते! मैं Samantha हूँ। अभी Offline fallback मोड में हूँ।';
 if(/समय|time/.test(q))return 'डिवाइस का समय: '+new Date().toLocaleString('hi-IN');
 if(/तारीख|date/.test(q))return 'आज की तारीख: '+new Date().toLocaleDateString('hi-IN');
 if(/क्षमत|capabilit/.test(q))return 'इस v2.0 foundation में Hybrid routing, OpenAI/Gemini server connector, local memory, Plan mode prompt, voice input/output, text-file और image attachment का आधार, chat export और PWA शामिल हैं। Offline जवाब अभी rule-based हैं।';
 return 'आपका संदेश मिला। वास्तविक Offline LLM अभी शामिल नहीं है। AI उत्तर के लिए Online provider सेटअप करें।';
}
function memoryContext(){return memories.map((m,i)=>`${i+1}. ${m}`).join('\n').slice(0,6000)}
async function callBrain(text){
 const mode=$('mode').value,provider=$('provider').value;
 if(mode==='offline')return {reply:offlineReply(text),source:'Offline fallback'};
 if(!navigator.onLine){if(mode==='online')throw Error('Internet connection उपलब्ध नहीं है।');return {reply:offlineReply(text),source:'Offline fallback'};}
 const accessCode=sessionStorage.getItem('samantha_access_code')||'';
 const payload={
  provider,
  taskMode:planEnabled?'plan':'chat',
  memory:memoryContext(),
  messages:history.slice(-24).map(({role,content})=>({role,content})),
  attachment
 };
 const res=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json','X-Samantha-Access':accessCode},body:JSON.stringify(payload)});
 const data=await res.json().catch(()=>({}));
 if(!res.ok)throw Error(data.error||'AI service error '+res.status);
 return {reply:data.reply,source:'Online · '+(data.provider||provider)+' · '+(data.model||'AI')+(planEnabled?' · Plan mode':'')};
}
async function submit(text){
 text=text.trim();if(!text)return;
 $('send').disabled=true;
 let sentText=text;
 if(attachment?.kind==='text')sentText += '\n\n[Attached text file: '+attachment.name+']\n'+attachment.text;
 if(attachment?.kind==='image')sentText += '\n\n[Image attached: '+attachment.name+'. Please inspect this image.]';
 history.push({role:'user',content:sentText});persist();addMessage('user',text+(attachment?'  📎 '+attachment.name:''));
 $('prompt').value='';setStatus('● Samantha सोच रही है…');
 try{
  let result;
  try{result=await callBrain(sentText)}
  catch(e){if($('mode').value==='online')throw e;result={reply:offlineReply(sentText)+'\n\nOnline AI उपलब्ध नहीं: '+e.message,source:'Offline fallback'}}
  history.push({role:'assistant',content:result.reply,source:result.source});persist();addMessage('assistant',result.reply,result.source);setStatus(navigator.onLine?'● Online · Ready':'● Offline');
  if($('voiceEnabled').checked)speak(result.reply);
 }catch(e){addMessage('assistant','माफ़ कीजिए: '+e.message);setStatus('● Needs setup')}
 finally{$('send').disabled=false;attachment=null;$('attachmentInfo').hidden=true;$('attachmentInfo').textContent='';$('attachment').value=''}
}
$('composer').addEventListener('submit',e=>{e.preventDefault();submit($('prompt').value)});
document.querySelectorAll('[data-prompt]').forEach(b=>b.onclick=()=>{$('prompt').value=b.dataset.prompt;$('prompt').focus()});
$('clear').onclick=()=>{if(confirm('क्या पूरी chat history मिटानी है?')){history=[];persist();render()}};
$('settingsBtn').onclick=()=>$('settingsDialog').showModal();
$('saveSettings').onclick=()=>{prefs={mode:$('mode').value,provider:$('provider').value,voiceEnabled:$('voiceEnabled').checked,language:$('language').value,voiceName:$('voiceSelect').value};localStorage.setItem(PREF_KEY,JSON.stringify(prefs));sessionStorage.setItem('samantha_access_code',$('accessCode').value);$('settingsDialog').close();};
$('mode').value=prefs.mode||'hybrid';$('provider').value=prefs.provider||'openai';$('voiceEnabled').checked=prefs.voiceEnabled!==false;$('language').value=prefs.language||'hi-IN';
if('speechSynthesis'in window){speechSynthesis.onvoiceschanged=loadVoices;loadVoices();setTimeout(()=>{if(prefs.voiceName)$('voiceSelect').value=prefs.voiceName;},300)}
function loadVoices(){
 if(!('speechSynthesis'in window))return;voices=speechSynthesis.getVoices();
 const select=$('voiceSelect');if(!select)return;const previous=select.value;
 select.innerHTML='<option value="">डिफ़ॉल्ट आवाज़</option>';
 const lang=$('language')?.value||'hi-IN';const preferred=voices.filter(v=>v.lang.toLowerCase().startsWith(lang.slice(0,2).toLowerCase()));
 (preferred.length?preferred:voices).forEach(v=>{const o=document.createElement('option');o.value=v.name;o.textContent=`${v.name} (${v.lang})`;select.append(o)});
 if(previous&&voices.some(v=>v.name===previous))select.value=previous;
}
function speak(text){
 if(!('speechSynthesis'in window))return;speechSynthesis.cancel();
 const u=new SpeechSynthesisUtterance(text);u.lang=$('language').value;u.rate=.96;
 const v=voices.find(v=>v.name===$('voiceSelect').value)||voices.find(v=>v.lang.toLowerCase().startsWith(u.lang.slice(0,2).toLowerCase()));if(v)u.voice=v;
 speechSynthesis.speak(u);
}
$('mic').onclick=()=>{
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){setStatus('● इस browser में voice input उपलब्ध नहीं');return}
 recognition=new SR();recognition.lang=$('language').value;recognition.interimResults=false;recognition.maxAlternatives=1;
 recognition.onstart=()=>setStatus('● सुन रही हूँ…');recognition.onerror=e=>setStatus('● Mic error: '+e.error);
 recognition.onresult=e=>submit(e.results[0][0].transcript);recognition.onend=()=>{recognition=null};
 try{recognition.start()}catch{setStatus('● Microphone शुरू नहीं हुआ')}
};
$('stopVoice').onclick=()=>{if(recognition){try{recognition.stop()}catch{}}if('speechSynthesis'in window)speechSynthesis.cancel();setStatus('● आवाज़ रोक दी गई')};
$('planMode').onclick=()=>{planEnabled=!planEnabled;$('planMode').setAttribute('aria-pressed',String(planEnabled));$('planMode').textContent='🗺️ Plan mode: '+(planEnabled?'On':'Off')};
$('attachment').onchange=async e=>{
 const file=e.target.files?.[0];if(!file)return;
 const isImage=file.type.startsWith('image/');
 if(isImage){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)){alert('कृपया JPG, PNG या WebP image चुनें।');e.target.value='';return}
  if(file.size>4*1024*1024){alert('Image अधिकतम 4 MB की हो सकती है।');e.target.value='';return}
  const dataUrl=await readDataURL(file);const base64=dataUrl.split(',')[1];
  attachment={kind:'image',name:file.name,mimeType:file.type,data:base64};
 }else{
  if(file.size>250*1024){alert('Text file अधिकतम 250 KB की हो सकती है।');e.target.value='';return}
  const text=await file.text();attachment={kind:'text',name:file.name,text:text.slice(0,30000)};
 }
 $('attachmentInfo').hidden=false;$('attachmentInfo').textContent='📎 '+file.name+' तैयार है — अब अपना सवाल भेजें।';
};
function readDataURL(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)})}
$('exportBtn').onclick=()=>{
 const blob=new Blob([JSON.stringify({exportedAt:new Date().toISOString(),history},null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='samantha-chat-export.json';a.click();URL.revokeObjectURL(url);
};
function renderMemory(){
 const list=$('memoryList');list.innerHTML='';
 if(!memories.length){const p=document.createElement('p');p.className='hint';p.textContent='अभी कोई memory सेव नहीं है।';list.append(p);return}
 memories.forEach((m,i)=>{const row=document.createElement('div');row.className='memory-item';const t=document.createElement('span');t.textContent=m;const b=document.createElement('button');b.className='danger small';b.textContent='हटाएँ';b.onclick=()=>{memories.splice(i,1);persistMemory();renderMemory()};row.append(t,b);list.append(row)});
}
$('memoryBtn').onclick=()=>{$('memoryInput').value='';renderMemory();$('memoryDialog').showModal()};
$('closeMemory').onclick=()=>$('memoryDialog').close();
$('addMemory').onclick=()=>{const v=$('memoryInput').value.trim();if(!v)return;if(v.length>500){alert('एक memory अधिकतम 500 अक्षरों की रखें।');return}memories.push(v);persistMemory();$('memoryInput').value='';renderMemory()};
$('clearMemory').onclick=()=>{if(confirm('क्या सभी local memories स्थायी रूप से मिटानी हैं?')){memories=[];persistMemory();renderMemory()}};
setStatus(navigator.onLine?'● Online':'● Offline');
window.addEventListener('online',()=>setStatus('● Online'));window.addEventListener('offline',()=>setStatus('● Offline'));
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
render();
