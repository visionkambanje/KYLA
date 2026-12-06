const $=id=>document.getElementById(id);
const messages=$('messages'), input=$('messageInput'), sendBtn=$('sendBtn'), micBtn=$('micBtn'), avatarState=$('avatarState'), mouth=$('mouth');
let recognition=null, speaking=false;
const avatar=document.querySelector('.avatar');
function setAvatarMode(mode,label){
  if(avatar)avatar.classList.remove('listening','thinking','talking');
  if(avatar&&mode)avatar.classList.add(mode);
  if(label)avatarState.textContent=label;
}
function getVoiceStyle(){
  const styles={warm:{rate:.94,pitch:1.04},calm:{rate:.88,pitch:.96},bright:{rate:1.03,pitch:1.12},professional:{rate:.96,pitch:.92}};
  return styles[$('voiceTone')?.value]||styles.warm;
}
function configureUtterance(utterance){
  const style=getVoiceStyle();utterance.rate=style.rate;utterance.pitch=style.pitch;
  const selected=$('voiceSelect')?.value;
  const voice=window.speechSynthesis.getVoices().find(v=>v.name===selected);
  if(voice)utterance.voice=voice;
  return utterance;
}
const KYLA_SUPABASE_URL='https://rrupwrfqpvwjowezcqic.supabase.co';
const KYLA_SUPABASE_ANON_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJydXB3cmZxcHZ3am93ZXpjcWljIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0ODQ2MzAsImV4cCI6MjExMjA2MDYzMH0.glAWI67GgcrYXQZzWcDvt6dMW1jMdH74cacwD61xnV4';
const KYLA_MEMORY_KEY='kyla_conversation_memory_v1';
const MAX_SAVED_MESSAGES=60;
function loadChatHistory(){
  try{
    const saved=JSON.parse(localStorage.getItem(KYLA_MEMORY_KEY)||'[]');
    if(!Array.isArray(saved))return [];
    return saved.filter(item=>item&&['user','model'].includes(item.role)&&typeof item.text==='string')
      .slice(-MAX_SAVED_MESSAGES).map(item=>({role:item.role,text:item.text.slice(0,4000)}));
  }catch{return [];}
}
const chatHistory=loadChatHistory();
function saveChatHistory(){
  try{localStorage.setItem(KYLA_MEMORY_KEY,JSON.stringify(chatHistory.slice(-MAX_SAVED_MESSAGES)));}
  catch(error){console.warn('Kyla could not save local conversation memory.',error);}
}
async function getKylaReply(text){
  const response=await fetch(KYLA_SUPABASE_URL+'/functions/v1/kyla-chat',{
    method:'POST',
    headers:{'Content-Type':'application/json','apikey':KYLA_SUPABASE_ANON_KEY,'Authorization':'Bearer '+KYLA_SUPABASE_ANON_KEY},
    body:JSON.stringify({message:text,history:chatHistory.slice(-12)})
  });
  let data={};try{data=await response.json();}catch{}
  if(!response.ok)throw new Error(data.error||('Kyla backend returned HTTP '+response.status));
  if(typeof data.reply!=='string'||!data.reply.trim())throw new Error('Kyla returned an empty response.');
  chatHistory.push({role:'user',text},{role:'model',text:data.reply});
  saveChatHistory();
  return data.reply;
}
function addMessage(text,role='kyla'){const row=document.createElement('div');row.className='message '+(role==='user'?'user-message':'kyla-message');const avatar=document.createElement('div');avatar.className='message-avatar';avatar.textContent=role==='user'?'Y':'K';const content=document.createElement('div');content.className='message-content';const sender=document.createElement('span');sender.className='sender';sender.textContent=role==='user'?'You':'Kyla';const p=document.createElement('p');p.textContent=text;content.append(sender,p);row.append(avatar,content);messages.append(row);messages.scrollTop=messages.scrollHeight;return p;}
if(chatHistory.length){
  chatHistory.forEach(item=>addMessage(item.text,item.role==='user'?'user':'kyla'));
  avatarState.textContent='Previous conversation restored';
}
function demoReply(text){const t=text.toLowerCase();if(/introduce|who are you|your name/.test(t))return "I'm Kyla, an AI assistant being developed by INCHX Intelligences. I can help you think through ideas, learn new skills, and explore how AI can support your work. I'm currently running in prototype mode.";if(/business|company|work/.test(t))return "AI can support your business with drafting documents, customer communication, research, reporting, and repetitive workflows. A good starting point is to choose one time-consuming task, test an AI-assisted process, and have a person review the results.";if(/shona/.test(t))return "I’m being prepared to support English and Shona. Shona voice and language capabilities will be improved as we connect the AI services.";if(/teach|skill|learn/.test(t))return "Here's a useful AI skill: give the assistant a role, relevant context, a clear task, and the format you want. Then review the output and refine it. For example: 'Act as a project coordinator. Turn these notes into a concise action register with owners and deadlines.'";return "Thanks for sharing that. I'm Kyla, and this version is an early interface prototype. My live AI brain is not connected yet, so I can only provide demo responses at the moment. The next development step is connecting a secure model API."; }
function speak(text){if(!$('speakReplies').checked)return;if(window.kylaSimliActive&&window.kylaSimliSpeak){setAvatarMode('talking','Kyla is speaking');window.kylaSimliSpeak(text).then(()=>{setAvatarMode('','Live avatar ready');}).catch(error=>{console.warn('Simli speech failed; using browser voice.',error);window.kylaSimliActive=false;if('speechSynthesis'in window){window.speechSynthesis.cancel();const fallback=configureUtterance(new SpeechSynthesisUtterance(text));fallback.onstart=()=>{speaking=true;setAvatarMode('talking','Kyla is speaking');};fallback.onend=fallback.onerror=()=>{speaking=false;setAvatarMode('','Kyla is ready');mouth.style.height='9px';mouth.style.borderRadius='0 0 50% 50%';};window.speechSynthesis.speak(fallback);}});return;}if(!('speechSynthesis'in window))return;window.speechSynthesis.cancel();const utterance=configureUtterance(new SpeechSynthesisUtterance(text));utterance.onstart=()=>{speaking=true;setAvatarMode('talking','Kyla is speaking');};utterance.onend=utterance.onerror=()=>{speaking=false;setAvatarMode('','Kyla is ready');mouth.style.height='9px';mouth.style.borderRadius='0 0 50% 50%';};window.speechSynthesis.speak(utterance);}
async function send(text=input.value.trim()){
  if(!text)return;
  addMessage(text,'user');input.value='';input.style.height='auto';
  setAvatarMode('thinking','Kyla is thinking');sendBtn.disabled=true;micBtn.disabled=true;
  try{
    const answer=await getKylaReply(text);
    addMessage(answer);setAvatarMode('','Kyla is ready');speak(answer);
  }catch(error){
    addMessage('I could not reach my AI brain just now. '+(error.message||'Please check the backend setup and try again.'));
    setAvatarMode('','Connection issue');
  }finally{sendBtn.disabled=false;micBtn.disabled=!recognition;}
}
sendBtn.addEventListener('click',()=>send());input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send();}});input.addEventListener('input',()=>{input.style.height='auto';input.style.height=Math.min(input.scrollHeight,120)+'px';});
document.querySelectorAll('[data-prompt]').forEach(btn=>btn.addEventListener('click',()=>send(btn.dataset.prompt)));
$('clearBtn').addEventListener('click',()=>{chatHistory.length=0;saveChatHistory();messages.replaceChildren();addMessage("Hi again! I'm Kyla. What would you like to talk about?");input.focus();avatarState.textContent='Kyla is ready';});
$('settingsBtn')?.addEventListener('click',()=>{const dialog=$('settingsDialog');$('recognitionLanguageDialog').value=$('recognitionLanguage').value;$('voiceToneDialog').value=$('voiceTone').value;const voiceDialog=$('voiceSelectDialog');voiceDialog.replaceChildren(new Option('Default browser voice',''));Array.from($('voiceSelect').options).forEach(option=>voiceDialog.add(new Option(option.text,option.value)));voiceDialog.value=$('voiceSelect').value;dialog.showModal();});
if('speechSynthesis'in window){function loadVoices(){const select=$('voiceSelect');const current=select.value;select.replaceChildren(new Option('Default browser voice',''));speechSynthesis.getVoices().forEach(v=>select.add(new Option(v.name+' ('+v.lang+')',v.name)));select.value=current;}loadVoices();speechSynthesis.onvoiceschanged=loadVoices;}
const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
let liveConversationActive=false, liveTurnPending=false;
const liveConversationBtn=$('liveConversationBtn');
function startLiveListening(){
  if(!recognition||!liveConversationActive||liveTurnPending)return;
  recognition.lang=$('recognitionLanguage')?.value||'en-US';
  try{recognition.start();micBtn.classList.add('listening');setAvatarMode('listening','Kyla is listening');}
  catch(error){/* Recognition may still be shutting down; its onend handler will retry. */}
}
function stopLiveConversation(){
  liveConversationActive=false;liveTurnPending=false;
  try{recognition?.stop();}catch{}
  if('speechSynthesis'in window)window.speechSynthesis.cancel();
  micBtn.classList.remove('listening');micBtn.disabled=!recognition;
  liveConversationBtn.textContent='▶ Start Live Conversation';
  liveConversationBtn.classList.remove('live-active');
  avatarState.textContent='Kyla is ready';
}
function speakLiveReply(text){
  if(!$('speakReplies').checked||!('speechSynthesis'in window)){
    liveTurnPending=false;startLiveListening();return;
  }
  window.speechSynthesis.cancel();
  const utterance=configureUtterance(new SpeechSynthesisUtterance(text));
  const selectedVoice=$('voiceSelect').value;
  const voices=window.speechSynthesis.getVoices();
  if(!selectedVoice&&(/\b(mhoro|makadii|ndiri|ndin|zvakanaka|shona)\b/i.test(text))){const shonaVoice=voices.find(v=>/^sn([_-]|$)/i.test(v.lang));if(shonaVoice)utterance.voice=shonaVoice;}
  utterance.onstart=()=>{speaking=true;setAvatarMode('talking','Kyla is speaking');};
  utterance.onend=utterance.onerror=()=>{
    speaking=false;setAvatarMode('','Kyla is ready');mouth.style.height='9px';mouth.style.borderRadius='0 0 50% 50%';
    if(liveConversationActive){liveTurnPending=false;startLiveListening();}
  };
  window.speechSynthesis.speak(utterance);
}
async function handleLiveUtterance(text){
  if(!text||liveTurnPending||!liveConversationActive)return;
  liveTurnPending=true;micBtn.classList.remove('listening');
  addMessage(text,'user');setAvatarMode('thinking','Kyla is thinking');
  try{
    const answer=await getKylaReply(text);
    addMessage(answer);speakLiveReply(answer);
  }catch(error){
    addMessage('I could not reach my AI service. '+(error.message||'Please try again.'));
    setAvatarMode('','Connection issue');
    liveTurnPending=false;
    if(liveConversationActive)startLiveListening();
  }
}
if(SpeechRecognition){
  recognition=new SpeechRecognition();
  recognition.lang=$('recognitionLanguage')?.value||'en-US';recognition.interimResults=false;recognition.continuous=false;
  recognition.onresult=e=>{
    const transcript=e.results?.[0]?.[0]?.transcript?.trim();
    if(liveConversationActive)handleLiveUtterance(transcript);
    else if(transcript){input.value=transcript;send();}
  };
  recognition.onend=()=>{
    micBtn.classList.remove('listening');micBtn.title='Speak';
    if(liveConversationActive&&!liveTurnPending)startLiveListening();
    else if(!liveConversationActive)setAvatarMode('','Kyla is ready');
  };
  recognition.onerror=e=>{
    micBtn.classList.remove('listening');
    if(e.error==='not-allowed'||e.error==='service-not-allowed'){
      if(liveConversationActive)stopLiveConversation();
      setAvatarMode('','Microphone permission is required');
    }else if(e.error==='network'||e.error==='audio-capture'){
      if(liveConversationActive)stopLiveConversation();
      setAvatarMode('','Browser speech service unavailable');
    }else if(e.error!=='no-speech')setAvatarMode('','Microphone unavailable');
  };
  micBtn.addEventListener('click',()=>{
    if(liveConversationActive)return;
    if(micBtn.classList.contains('listening'))recognition.stop();
    else{recognition.lang=$('recognitionLanguage')?.value||'en-US';try{recognition.start();micBtn.classList.add('listening');micBtn.title='Stop listening';setAvatarMode('listening','Kyla is listening');}catch{}}
  });
}else{
  micBtn.disabled=true;micBtn.title='Speech recognition is not supported in this browser';
}
liveConversationBtn?.addEventListener('click',()=>{
  if(liveConversationActive){stopLiveConversation();return;}
  if(!recognition){
    addMessage('Live voice needs a browser with speech recognition support. Please use Google Chrome or type your message instead.');
    setAvatarMode('','Speech recognition unavailable');return;
  }
  liveConversationActive=true;liveTurnPending=false;micBtn.disabled=true;
  liveConversationBtn.textContent='■ End Live Conversation';
  liveConversationBtn.classList.add('live-active');
  startLiveListening();
});
