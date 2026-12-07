const KYLA_AUTH_URL='https://rrupwrfqpvwjowezcqic.supabase.co';
const KYLA_AUTH_ANON_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJydXB3cmZxcHZ3am93ZXpjcWljIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0ODQ2MzAsImV4cCI6MjExMjA2MDYzMH0.glAWI67GgcrYXQZzWcDvt6dMW1jMdH74cacwD61xnV4';
window.KYLA_AUTH_CLIENT=window.supabase.createClient(KYLA_AUTH_URL,KYLA_AUTH_ANON_KEY);
(async()=>{
 const {data,error}=await window.KYLA_AUTH_CLIENT.auth.getSession();
 if(error||!data.session){location.replace('auth.html?return='+encodeURIComponent(location.pathname+location.search));return;}
 const email=data.session.user.email||'KYLA user';
 const who=document.getElementById('signedInAs');if(who)who.textContent='Signed in as '+email;
 const out=document.getElementById('signOut');if(out)out.addEventListener('click',async()=>{out.disabled=true;const {error}=await window.KYLA_AUTH_CLIENT.auth.signOut();if(error){out.disabled=false;alert(error.message);return;}location.replace('auth.html');});
})();
