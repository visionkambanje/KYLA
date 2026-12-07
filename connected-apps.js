const API_BASE='https://kyla-voice-backend.onrender.com';
const providerNames={linkedin:'LinkedIn',facebook:'Facebook Page',gmail:'Gmail'};
async function refreshStatus(){
 const overall=document.getElementById('overall'),note=document.getElementById('overallNote'),req=document.getElementById('requirements');
 overall.textContent='Checking provider setup…';note.textContent='This describes KYLA platform configuration, not your personal app connections.';
 try{
  const [statusResponse,requirementsResponse]=await Promise.all([fetch(API_BASE+'/integrations/status'),fetch(API_BASE+'/integrations/requirements')]);
  if(!statusResponse.ok||!requirementsResponse.ok)throw new Error('Backend status request failed.');
  const data=await statusResponse.json(),requirements=await requirementsResponse.json();
  for(const key of Object.keys(providerNames)){
   const badge=document.getElementById(key+'-status'),button=document.getElementById(key+'-button');
   badge.textContent='Connect flow pending';badge.className='status missing';
   button.textContent='Connect '+providerNames[key];button.disabled=true;
   button.title='The secure OAuth linking flow is still being implemented. This button will be enabled when ready.';
  }
  overall.textContent='Account session active · App linking is not enabled yet';
  note.textContent='Your KYLA login is active. OAuth account linking and per-user encrypted token storage are the next integration stage.';
  req.replaceChildren();
  for(const [key,value] of Object.entries(requirements)){const li=document.createElement('li');li.textContent=providerNames[key]?providerNames[key]+': '+value:value;req.append(li);}
 }catch(error){
  overall.textContent='Could not load integration status';note.textContent=error.message+' Confirm the KYLA backend is deployed with integrations endpoints.';
  req.replaceChildren();const li=document.createElement('li');li.textContent='Backend endpoint expected: '+API_BASE+'/integrations/status';req.append(li);
 }
}
document.getElementById('refresh').addEventListener('click',refreshStatus);
refreshStatus();
