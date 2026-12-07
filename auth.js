const KYLA_AUTH_URL='https://rrupwrfqpvwjowezcqic.supabase.co';
const KYLA_AUTH_ANON_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJydXB3cmZxcHZ3am93ZXpjcWljIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0ODQ2MzAsImV4cCI6MjExMjA2MDYzMH0.glAWI67GgcrYXQZzWcDvt6dMW1jMdH74cacwD61xnV4';
const authClient=window.supabase.createClient(KYLA_AUTH_URL,KYLA_AUTH_ANON_KEY);
const authMessage=document.getElementById('message');
const safeReturn=()=>{const path=new URLSearchParams(location.search).get('return');return path&&path.startsWith('/')&&!path.startsWith('//')?path:'connected-apps.html';};
async function goIfSignedIn(){const {data}=await authClient.auth.getSession();if(data.session)location.replace(safeReturn());}
document.getElementById('authForm').addEventListener('submit',async event=>{
 event.preventDefault();authMessage.textContent='Signing in…';
 const email=document.getElementById('email').value.trim(),password=document.getElementById('password').value;
 const {error}=await authClient.auth.signInWithPassword({email,password});
 if(error){authMessage.textContent=error.message;return;}
 authMessage.textContent='Signed in. Opening your workspace…';location.replace(safeReturn());
});
document.getElementById('signUp').addEventListener('click',async()=>{
 const email=document.getElementById('email').value.trim(),password=document.getElementById('password').value;
 if(!email||password.length<8){authMessage.textContent='Enter your email and a password of at least 8 characters.';return;}
 authMessage.textContent='Creating your account…';
 const {data,error}=await authClient.auth.signUp({email,password,options:{emailRedirectTo:location.origin+location.pathname+'?return='+encodeURIComponent(safeReturn())}});
 if(error){authMessage.textContent=error.message;return;}
 if(data.session){authMessage.textContent='Account created. Opening your workspace…';location.replace(safeReturn());}
 else{authMessage.textContent='Account created. Check your email for the confirmation link, then return here to sign in.';}
});
goIfSignedIn();
