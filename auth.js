(function(){
 const $=id=>document.getElementById(id),status=$('accountStatus');
 function startAccount(){
 if(!window.supabase){status.textContent='Account service could not start. Please reload the page.';return}
 if(!window.MAIKANO_SUPABASE_URL||!window.MAIKANO_SUPABASE_ANON_KEY){status.textContent='Supabase public configuration is missing. Please contact the site administrator.';return}
 const client=window.supabase.createClient(window.MAIKANO_SUPABASE_URL,window.MAIKANO_SUPABASE_ANON_KEY);
 const tabs=$('accountTabs'),login=$('loginForm'),signup=$('signupForm'),reset=$('resetForm'),profile=$('profilePanel');
 function say(t){status.textContent=t}
 function continueToNext(){
  const next=new URLSearchParams(location.search).get('next');
  if(!next)return false;
  // Only allow same-site relative destinations.
  if(next.startsWith('/')&&!next.startsWith('//')){location.assign(next);return true}
  if(/^[a-z0-9_-]+\\.html(?:\\?.*)?$/i.test(next)){location.assign(next);return true}
  return false;
 }
 function mode(which){tabs.hidden=which==='reset';login.hidden=which!=='login';signup.hidden=which!=='signup';reset.hidden=which!=='reset';profile.classList.remove('show');$('loginTab').setAttribute('aria-selected',String(which==='login'));$('signupTab').setAttribute('aria-selected',String(which==='signup'));$('accountTitle').textContent=which==='signup'?'Create your account':which==='reset'?'Reset your password':'Your reader account'}
 async function showUser(user){
  if(!user){profile.classList.remove('show');tabs.hidden=false;mode(new URLSearchParams(location.search).get('mode')==='signup'?'signup':'login');return}
  tabs.hidden=true;login.hidden=true;signup.hidden=true;reset.hidden=true;profile.classList.add('show');$('accountTitle').textContent='Your reader account';$('signedInEmail').textContent='Signed in as '+user.email;
  const {data,error}=await client.from('profiles').select('full_name').eq('id',user.id).maybeSingle();
  if(error){say('Signed in. Your profile details could not be loaded yet.');return}
  $('profileName').value=data?.full_name||user.user_metadata?.full_name||'';
 }
 $('loginTab').onclick=()=>{say('');mode('login')};$('signupTab').onclick=()=>{say('');mode('signup')};
 login.onsubmit=async e=>{e.preventDefault();say('Signing in…');const {data,error}=await client.auth.signInWithPassword({email:$('loginEmail').value.trim(),password:$('loginPassword').value});if(error){say(error.message);return}say('Signed in successfully.');if(!continueToNext())await showUser(data.user)};
 signup.onsubmit=async e=>{e.preventDefault();say('Creating your account…');const {data,error}=await client.auth.signUp({email:$('signupEmail').value.trim(),password:$('signupPassword').value,options:{data:{full_name:$('fullName').value.trim()},emailRedirectTo:location.origin+'/auth.html?mode=login&verified=1'}});if(error){say(error.message);return}if(data.session){say('Account created. You are signed in.');if(!continueToNext())await showUser(data.user)}else{say('Account created. Check your email for the verification link before signing in.')}};
 $('forgotButton').onclick=async()=>{const email=$('loginEmail').value.trim();if(!email){say('Enter your email address first.');return}say('Sending password reset email…');const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/auth.html?mode=reset'});say(error?error.message:'If the address is registered, a password reset email will arrive shortly.')};
 reset.onsubmit=async e=>{e.preventDefault();say('Updating password…');const {error}=await client.auth.updateUser({password:$('newPassword').value});if(error){say(error.message);return}say('Password updated. You can now continue to your account.');history.replaceState({},'',location.pathname+'?mode=login');mode('login')};
 $('profileForm').onsubmit=async e=>{e.preventDefault();const {data:{user}}=await client.auth.getUser();if(!user){say('Please sign in again.');return}const full_name=$('profileName').value.trim();if(full_name.length<2||full_name.length>100){say('Name must be between 2 and 100 characters.');return}say('Saving profile…');const {error}=await client.from('profiles').upsert({id:user.id,full_name},{onConflict:'id'});if(error){say(error.message);return}const {error:metaError}=await client.auth.updateUser({data:{full_name}});say(metaError?'Profile saved, but account display name did not sync.':'Profile saved successfully.')};
 $('logoutButton').onclick=async()=>{say('Signing out…');const {error}=await client.auth.signOut();if(error){say(error.message);return}location.href='index.html'};
 $('homeButton').onclick=()=>location.href='index.html';
 client.auth.onAuthStateChange((event,session)=>{if(event==='PASSWORD_RECOVERY'){mode('reset');say('Choose a new password.')}else if(session?.user&&event==='SIGNED_IN'){showUser(session.user)}});
 (async()=>{const params=new URLSearchParams(location.search);if(params.get('verified')==='1')say('Email verified. You can now log in.');if(params.get('mode')==='reset'){mode('reset');return}const {data:{session}}=await client.auth.getSession();if(session?.user){if(!continueToNext())await showUser(session.user)}else{mode(params.get('mode')==='signup'?'signup':'login')}})();
 }
 if(window.supabase){startAccount();return}
 status.textContent='Loading secure account service…';
 const sdk=document.createElement('script');
 sdk.src='https://unpkg.com/@supabase/supabase-js@2';
 sdk.onload=()=>startAccount();
 sdk.onerror=()=>{status.textContent='Could not load the account service. Check your internet connection and reload.'};
 document.head.appendChild(sdk);
})();