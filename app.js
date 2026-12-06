const $=id=>document.getElementById(id);
const messages=$('messages'), input=$('messageInput'), sendBtn=$('sendBtn'), micBtn=$('micBtn'), avatarState=$('avatarState'), mouth=$('mouth');
let recognition=null, speaking=false;
const KYLA_SUPABASE_URL='https://rrupwrfqpvwjowezcqic.supabase.co';
const KYLA_SUPABASE_ANON_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJydXB3cmZxcHZ3am93ZXpjcWljIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0ODQ2MzAsImV4cCI6MjExMjA2MDYzMH0.glAWI67GgcrYXQZzWcDvt6dMW1jMdH74cacwD61xnV4';
const chatHistory=[];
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
  return data.reply;
}
function addMessage(text,role='kyla'){const row=document.createElement('div');row.className='message '+(role==='user'?'user-message':'kyla-message');const avatar=document.createElement('div');avatar.className='message-avatar';avatar.textContent=role==='user'?'Y':'K';const content=document.createElement('div');content.className='message-content';const sender=document.createElement('span');sender.className='sender';sender.textContent=role==='user'?'You':'Kyla';const p=document.createElement('p');p.textContent=text;content.append(sender,p);row.append(avatar,content);messages.append(row);messages.scrollTop=messages.scrollHeight;return p;}
function demoReply(text){const t=text.toLowerCase();if(/introduce|who are you|your name/.test(t))return "I'm Kyla, an AI assistant being developed by INCHX Intelligences. I can help you think through ideas, learn new skills, and explore how AI can support your work. I'm currently running in prototype mode.";if(/business|company|work/.test(t))return "AI can support your business with drafting documents, customer communication, research, reporting, and repetitive workflows. A good starting point is to choose one time-consuming task, test an AI-assisted process, and have a person review the results.";if(/shona/.test(t))return "I’m being prepared to support English and Shona. Shona voice and language capabilities will be improved as we connect the AI services.";if(/teach|skill|learn/.test(t))return "Here's a useful AI skill: give the assistant a role, relevant context, a clear task, and the format you want. Then review the output and refine it. For example: 'Act as a project coordinator. Turn these notes into a concise action register with owners and deadlines.'";return "Thanks for sharing that. I'm Kyla, and this version is an early interface prototype. My live AI brain is not connected yet, so I can only provide demo responses at the moment. The next development step is connecting a secure model API."; }
function speak(text){if(!$('speakReplies').checked||!('speechSynthesis'in window))return;window.speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(text);const selected=$('voiceSelect').value;const voice=window.speechSynthesis.getVoices().find(v=>v.name===selected);if(voice)utterance.voice=voice;utterance.rate=.96;utterance.pitch=1.02;const avatar=document.querySelector('.avatar');utterance.onstart=()=>{speaking=true;avatarState.textContent='Kyla is speaking';avatar.classList.add('talking');};utterance.onend=utterance.onerror=()=>{speaking=false;avatarState.textContent='Kyla is ready';avatar.classList.remove('talking');mouth.style.height='9px';mouth.style.borderRadius='0 0 50% 50%';};window.speechSynthesis.speak(utterance);}
async function send(text=input.value.trim()){
  if(!text)return;
  addMessage(text,'user');input.value='';input.style.height='auto';
  avatarState.textContent='Kyla is thinking';sendBtn.disabled=true;micBtn.disabled=true;
  try{
    const answer=await getKylaReply(text);
    addMessage(answer);avatarState.textContent='Kyla is ready';speak(answer);
  }catch(error){
    addMessage('I could not reach my AI brain just now. '+(error.message||'Please check the backend setup and try again.'));
    avatarState.textContent='Connection issue';
  }finally{sendBtn.disabled=false;micBtn.disabled=!recognition;}
}
sendBtn.addEventListener('click',()=>send());input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send();}});input.addEventListener('input',()=>{input.style.height='auto';input.style.height=Math.min(input.scrollHeight,120)+'px';});
document.querySelectorAll('[data-prompt]').forEach(btn=>btn.addEventListener('click',()=>send(btn.dataset.prompt)));
$('clearBtn').addEventListener('click',()=>{chatHistory.length=0;messages.replaceChildren();addMessage("Hi again! I'm Kyla. What would you like to talk about?");input.focus();avatarState.textContent='Kyla is ready';});
$('settingsBtn').addEventListener('click',()=>$('settingsDialog').showModal());
if('speechSynthesis'in window){function loadVoices(){const select=$('voiceSelect');const current=select.value;select.replaceChildren(new Option('Default browser voice',''));speechSynthesis.getVoices().forEach(v=>select.add(new Option(v.name+' ('+v.lang+')',v.name)));select.value=current;}loadVoices();speechSynthesis.onvoiceschanged=loadVoices;}
const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
if(SpeechRecognition){recognition=new SpeechRecognition();recognition.lang='en-US';recognition.interimResults=false;recognition.onresult=e=>{input.value=e.results[0][0].transcript;send();};recognition.onend=()=>{micBtn.classList.remove('listening');micBtn.title='Speak';avatarState.textContent='Kyla is ready';};recognition.onerror=()=>{micBtn.classList.remove('listening');avatarState.textContent='Microphone unavailable';};micBtn.addEventListener('click',()=>{if(micBtn.classList.contains('listening'))recognition.stop();else{recognition.start();micBtn.classList.add('listening');micBtn.title='Stop listening';avatarState.textContent='Kyla is listening';}});}else{micBtn.disabled=true;micBtn.title='Speech recognition is not supported in this browser';}


// Pipecat realtime WebRTC microphone session.
let pipecatClient=null, liveConversationActive=false;
const liveConversationBtn=$('liveConversationBtn');
// Set this to the deployed Pipecat agent's HTTPS origin. Keep API keys server-side.
const PIPECAT_SERVER_URL=window.KYLA_PIPECAT_SERVER_URL||'';

async function toggleLiveConversation(){
 if(liveConversationActive){
   try{await pipecatClient?.disconnect();}catch{}
   pipecatClient=null;liveConversationActive=false;
   liveConversationBtn.textContent='▶ Start Live Conversation';
   liveConversationBtn.classList.remove('live-active');
   avatarState.textContent='Kyla is ready';
   return;
 }
 if(!PIPECAT_SERVER_URL){
   addMessage('Kyla live voice is being connected to Pipecat. The Pipecat backend has been added to the GitHub project, but its cloud server URL has not been configured yet.');
   avatarState.textContent='Pipecat server URL required';
   return;
 }
 liveConversationBtn.disabled=true;liveConversationBtn.textContent='Connecting…';avatarState.textContent='Connecting live audio';
 try{
   const [{PipecatClient},{SmallWebRTCTransport}]=await Promise.all([
     import('https://esm.sh/@pipecat-ai/client-js@1.4.1'),
     import('https://esm.sh/@pipecat-ai/small-webrtc-transport@1.4.1')
   ]);
   const transport=new SmallWebRTCTransport();
   pipecatClient=new PipecatClient({
     transport,
     enableMic:true,
     enableCam:false,
     callbacks:{
       onTrackStarted(track,participant){
         if(track.kind==='audio'&&!participant?.local){
           const audio=document.createElement('audio');
           audio.autoplay=true;
           audio.playsInline=true;
           audio.srcObject=new MediaStream([track]);
           audio.dataset.kylaPipecatAudio='true';
           document.body.appendChild(audio);
           audio.play().catch(()=>{});
         }
       },
       onTransportStateChanged(state){
         avatarState.textContent='Pipecat voice: '+String(state);
       },
       onError(error){
         addMessage('Pipecat voice error: '+(error?.message||String(error)));
       }
     }
   });
   await pipecatClient.startBotAndConnect({
     endpoint:PIPECAT_SERVER_URL.replace(/\/$/,'')+'/start',
     requestData:{transport:'webrtc',enableDefaultIceServers:true}
   });
   liveConversationActive=true;
   liveConversationBtn.textContent='■ End Live Conversation';
   liveConversationBtn.classList.add('live-active');
   avatarState.textContent='Kyla is listening';
 }catch(error){
   try{await pipecatClient?.disconnect();}catch{}
   pipecatClient=null;
   avatarState.textContent='Live connection unavailable';
   addMessage('Kyla could not connect to the Pipecat server. '+(error.message||'Check the server URL, API key setup, and WebRTC network access.'));
   liveConversationBtn.textContent='▶ Start Live Conversation';
 }finally{liveConversationBtn.disabled=false;}
}
liveConversationBtn?.addEventListener('click',toggleLiveConversation);
