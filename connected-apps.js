const API_BASE='https://kyla-voice-backend.onrender.com';
const providerNames={linkedin:'LinkedIn',facebook:'Facebook Page',gmail:'Gmail'};
let session=null;
async function getSession(){
 const {data,error}=await window.KYLA_AUTH_CLIENT.auth.getSession();
 if(error||!data.session)throw new Error('Please sign in to KYLA again.');
 session=data.session;return session;
}
async function api(path,options={}){
 const current=await getSession();
 const headers={...(options.headers||{}),Authorization:'Bearer '+current.access_token};
 if(options.body)headers['Content-Type']='application/json';
 const response=await fetch(API_BASE+path,{...options,headers});
 const payload=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(payload.detail||'KYLA integration request failed.');
 return payload;
}
async function refreshStatus(){
 const overall=document.getElementById('overall'),note=document.getElementById('overallNote'),req=document.getElementById('requirements');
 overall.textContent='Checking provider setup…';note.textContent='Connection statuses are scoped to your signed-in KYLA account.';
 try{
  const [statusData,requirements]=await Promise.all([
   fetch(API_BASE+'/integrations/status').then(async r=>{if(!r.ok)throw new Error('Backend status request failed.');return r.json();}),
   fetch(API_BASE+'/integrations/requirements').then(async r=>{if(!r.ok)throw new Error('Requirements request failed.');return r.json();}),
   ]);
  const connectedData=await api('/integrations/connections');
  const connections=connectedData.connections||[];
  const linked=new Map(connections.map(item=>[item.provider,item]));
  for(const key of Object.keys(providerNames)){
   const badge=document.getElementById(key+'-status'),button=document.getElementById(key+'-button');
   const item=linked.get(key);
   if(item){
    badge.textContent='Connected'+(item.account_label?' · '+item.account_label:'');badge.className='status connected';
    button.textContent='Disconnect '+providerNames[key];button.disabled=false;button.title='Disconnect this account from your KYLA user profile.';
    button.onclick=()=>disconnect(key);
   }else{
    const configured=statusData.providers?.[key]?.configured;
    badge.textContent=configured?'Ready to connect':'Needs setup';badge.className='status '+(configured?'ready':'missing');
    button.textContent='Connect '+providerNames[key];button.disabled=key!=='linkedin'||!configured;
    button.title=key==='linkedin'?'Connect your LinkedIn account using LinkedIn OAuth.':'This provider OAuth flow is not yet implemented.';
    button.onclick=()=>connect(key);
   }
  }
  overall.textContent=connections.length?'Your connected apps are active for this KYLA account':'Your KYLA account is signed in · no connected apps yet';
  note.textContent='Each KYLA user has a separate connection list. Tokens are encrypted server-side.';
  req.replaceChildren();
  for(const [key,value] of Object.entries(requirements)){const li=document.createElement('li');li.textContent=providerNames[key]?providerNames[key]+': '+value:value;req.append(li);}
  const params=new URLSearchParams(location.search);
  if(params.get('oauth')==='linkedin_connected')note.textContent='LinkedIn connected successfully to this KYLA account.';
  if(params.get('oauth')==='linkedin_error')note.textContent='LinkedIn authorization did not complete. Please try again.';
 }catch(error){
  overall.textContent='Could not load integration status';note.textContent=error.message+' Confirm the backend configuration and your KYLA session.';
  req.replaceChildren();const li=document.createElement('li');li.textContent='Backend endpoint expected: '+API_BASE+'/integrations/connections';req.append(li);
 }
}
async function connect(provider){
 const button=document.getElementById(provider+'-button');button.disabled=true;
 try{
  if(provider!=='linkedin')throw new Error('This provider linking flow is not ready yet.');
  const result=await api('/integrations/linkedin/connect',{method:'POST'});
  if(!result.authorization_url)throw new Error('LinkedIn authorization URL was not returned.');
  location.assign(result.authorization_url);
 }catch(error){alert(error.message);button.disabled=false;}
}
async function disconnect(provider){
 const button=document.getElementById(provider+'-button');button.disabled=true;
 try{await api('/integrations/connections/'+provider,{method:'DELETE'});await refreshStatus();}
 catch(error){alert(error.message);button.disabled=false;}
}
document.getElementById('refresh').addEventListener('click',refreshStatus);
refreshStatus();
