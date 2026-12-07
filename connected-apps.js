const API_BASE='https://kyla-voice-backend.onrender.com';
const providerNames={linkedin:'LinkedIn',facebook:'Facebook Page',gmail:'Gmail'};
async function refreshStatus(){
 const overall=document.getElementById('overall'), note=document.getElementById('overallNote'), req=document.getElementById('requirements');
 overall.textContent='Checking integration setup…';note.textContent='Connecting to KYLA backend';
 try{
  const [statusResponse,requirementsResponse]=await Promise.all([fetch(API_BASE+'/integrations/status'),fetch(API_BASE+'/integrations/requirements')]);
  if(!statusResponse.ok||!requirementsResponse.ok)throw new Error('Backend status request failed.');
  const data=await statusResponse.json(),requirements=await requirementsResponse.json();
  let ready=0;
  for(const key of Object.keys(providerNames)){
   const p=data.providers[key],badge=document.getElementById(key+'-status'),button=document.getElementById(key+'-button');
   if(p.configured){ready++;badge.textContent='Credentials set';badge.className='status ready';}
   else{badge.textContent='Needs setup';badge.className='status missing';}
   button.textContent=p.configured?'OAuth setup pending':'Add developer credentials';
   button.disabled=true;
   button.title=p.missing?.length?'Missing: '+p.missing.join(', '):'Account linking awaits secure token storage and admin authentication.';
  }
  overall.textContent=ready+' of 3 providers have developer credentials configured';
  note.textContent=data.notice||'Provider status is available.';
  req.replaceChildren();
  for(const [key,value] of Object.entries(requirements)){const li=document.createElement('li');li.textContent=providerNames[key]?providerNames[key]+': '+value:value;req.append(li);}
 }catch(error){
  overall.textContent='Could not load integration status';
  note.textContent=error.message+' Confirm the KYLA backend is deployed with integrations endpoints.';
  req.replaceChildren();const li=document.createElement('li');li.textContent='Backend endpoint expected: '+API_BASE+'/integrations/status';req.append(li);
 }
}
document.getElementById('refresh').addEventListener('click',refreshStatus);
refreshStatus();
