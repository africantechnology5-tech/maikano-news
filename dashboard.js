(function(){
if('serviceWorker' in navigator){navigator.serviceWorker.register('/sw.js').catch(error=>console.warn('Service worker registration failed',error));}
const $=id=>document.getElementById(id),status=$('dashStatus'),content=$('panelContent'),title=$('panelTitle');
function say(t,err=false){status.textContent=t;status.className='dashStatus'+(err?' error':'')}
function escapeText(v){return String(v??'')}
function renderEmpty(msg){content.innerHTML='';const p=document.createElement('p');p.className='dashEmpty';p.textContent=msg;content.append(p)}
function articleCard(a,action){const box=document.createElement('article');box.className='dashItem';if(a.cover_image){const im=document.createElement('img');im.src=a.cover_image;im.alt='';im.loading='lazy';box.append(im)}const body=document.createElement('div');const h=document.createElement('h3');h.textContent=a.title||'Untitled';const p=document.createElement('p');p.textContent=a.summary||'Open this story to read more.';const link=document.createElement('a');link.href='index.html?article='+encodeURIComponent(a.slug||'');link.textContent='Read article';body.append(h,p,link);if(action){const actions=document.createElement('div');actions.className='dashActions';const b=document.createElement('button');b.type='button';b.textContent=action.label;b.onclick=action.run;actions.append(b);body.append(actions)}box.append(body);return box}
function item(titleText,bodyText,buttonText,handler){const box=document.createElement('article');box.className='dashItem';const body=document.createElement('div');const h=document.createElement('h3');h.textContent=titleText;const p=document.createElement('p');p.textContent=bodyText||'';body.append(h,p);if(buttonText){const actions=document.createElement('div');actions.className='dashActions';const b=document.createElement('button');b.textContent=buttonText;b.onclick=handler;actions.append(b);body.append(actions)}box.append(body);return box}
function run(action,extra={}){return client.functions.invoke(action.name,{body:{action:action.action,...extra}})}
let client,user,active='saved';
function vapidBytes(value){
 const padding='='.repeat((4-value.length%4)%4);
 const raw=atob((value+padding).replace(/-/g,'+').replace(/_/g,'/'));
 return Uint8Array.from(raw,c=>c.charCodeAt(0));
}
async function refreshPushButton(){
 const b=$('pushToggle');if(!b)return;
 if(!('serviceWorker'in navigator)||!('PushManager'in window)||!('Notification'in window)){
  b.disabled=true;b.textContent='Push is not supported in this browser';return;
 }
 if(!window.MAIKANO_PUSH_READY||!window.MAIKANO_VAPID_PUBLIC_KEY){b.disabled=true;b.textContent='Push setup is being completed';return}
 try{
  const reg=await navigator.serviceWorker.ready;
  const sub=await reg.pushManager.getSubscription();
  b.textContent=sub?'Disable push notifications':'Enable push notifications';
 }catch(e){b.disabled=true;b.textContent='Push settings unavailable'}
}
async function togglePush(){
 const b=$('pushToggle');if(!b||!user)return;
 b.disabled=true;
 try{
  if(!window.MAIKANO_PUSH_READY||!window.MAIKANO_VAPID_PUBLIC_KEY)throw new Error('Push notifications are not fully configured yet.');
  const reg=await navigator.serviceWorker.register('/sw.js');
  let sub=await reg.pushManager.getSubscription();
  if(sub){
   const endpoint=sub.endpoint;
   const del=await client.from('push_subscriptions').delete().eq('user_id',user.id).eq('endpoint',endpoint);
   if(del.error)throw del.error;
   await sub.unsubscribe();
   say('Push notifications disabled on this device.');
  }else{
   const permission=await Notification.requestPermission();
   if(permission!=='granted')throw new Error('Notification permission was not granted.');
   sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:vapidBytes(window.MAIKANO_VAPID_PUBLIC_KEY)});
   const json=sub.toJSON();
   if(!json.keys?.p256dh||!json.keys?.auth)throw new Error('The browser did not return a valid push subscription.');
   const saved=await client.from('push_subscriptions').upsert({
    user_id:user.id,endpoint:json.endpoint,p256dh:json.keys.p256dh,auth:json.keys.auth,
    user_agent:navigator.userAgent
   },{onConflict:'endpoint'});
   if(saved.error){await sub.unsubscribe();throw saved.error}
   say('Push notifications enabled on this device.');
  }
 }catch(e){console.error('Push subscription error',e);say(e.message||'Could not update push notification settings.',true)}
 finally{b.disabled=false;await refreshPushButton()}
}
async function load(tab){active=tab;content.innerHTML='';title.textContent=({saved:'Saved articles',history:'Reading history',follows:'Following',notifications:'Notifications'})[tab];
try{
 if(tab==='saved'){
  const r=await client.from('bookmarks').select('id,created_at,article:articles(id,title,slug,summary,cover_image,status,published_at)').eq('user_id',user.id).order('created_at',{ascending:false}).limit(50);
  if(r.error)throw r.error;const rows=(r.data||[]).filter(x=>x.article&&x.article.status==='published');
  if(!rows.length){renderEmpty('You have not saved any articles yet.');return}
  rows.forEach(row=>content.append(articleCard(row.article,{label:'Remove saved article',run:async()=>{const x=await client.from('bookmarks').delete().eq('id',row.id).eq('user_id',user.id);if(x.error){say(x.error.message,true);return}load(tab)}})));
 }else if(tab==='history'){
  const r=await client.from('article_views').select('article_id,viewed_at,article:articles(id,title,slug,summary,cover_image,status,published_at)').eq('user_id',user.id).order('viewed_at',{ascending:false}).limit(100);
  if(r.error)throw r.error;const seen=new Set(),rows=[];for(const x of r.data||[]){if(!seen.has(x.article_id)&&x.article&&x.article.status==='published'){seen.add(x.article_id);rows.push(x)}}
  if(!rows.length){renderEmpty('Your reading history is empty.');return}rows.forEach(row=>content.append(articleCard(row.article)));
 }else if(tab==='follows'){
  const r=await client.from('user_follows').select('category_id,publisher_id,created_at').eq('user_id',user.id).order('created_at',{ascending:false});
  if(r.error)throw r.error;const rows=r.data||[];if(!rows.length){renderEmpty('You are not following any categories or publishers yet.');return}
  const ids=rows.filter(x=>x.category_id).map(x=>x.category_id),pubs=rows.filter(x=>x.publisher_id).map(x=>x.publisher_id);
  const [cats,ps]=await Promise.all([ids.length?client.from('categories').select('id,name').in('id',ids):Promise.resolve({data:[],error:null}),pubs.length?client.from('publishers').select('id,name').in('id',pubs):Promise.resolve({data:[],error:null})]);
  if(cats.error||ps.error)throw cats.error||ps.error;const names=new Map([...(cats.data||[]).map(x=>[x.id,{name:x.name,type:'Category'}]),...(ps.data||[]).map(x=>[x.id,{name:x.name,type:'Publisher'}])]);
  rows.forEach(row=>{const id=row.category_id||row.publisher_id,info=names.get(id);if(!info)return;content.append(item(info.name,info.type,'Unfollow',async()=>{let q=client.from('user_follows').delete().eq('user_id',user.id);q=q.eq(row.category_id?'category_id':'publisher_id',id);const x=await q;if(x.error){say(x.error.message,true);return}load(tab)}))});
 }else if(tab==='publishers'){
  const [pubResult,followResult]=await Promise.all([
   client.from('publishers').select('id,name,description,logo_url').eq('is_active',true).order('name').limit(100),
   client.from('user_follows').select('publisher_id').eq('user_id',user.id).not('publisher_id','is',null)
  ]);
  if(pubResult.error||followResult.error)throw pubResult.error||followResult.error;
  const followed=new Set((followResult.data||[]).map(x=>x.publisher_id));
  const publishers=pubResult.data||[];
  if(!publishers.length){renderEmpty('No publishers are available yet.');return}
  publishers.forEach(p=>{
   const box=document.createElement('article');box.className='dashItem';
   if(p.logo_url){const im=document.createElement('img');im.src=p.logo_url;im.alt='';im.loading='lazy';box.append(im)}
   const body=document.createElement('div'),h=document.createElement('h3'),desc=document.createElement('p'),actions=document.createElement('div'),b=document.createElement('button');
   h.textContent=p.name;desc.textContent=p.description||'News publisher';actions.className='dashActions';b.type='button';
   const sync=()=>{b.textContent=followed.has(p.id)?'Unfollow publisher':'Follow publisher'};
   sync();
   b.onclick=async()=>{
    b.disabled=true;const isFollowing=followed.has(p.id);
    try{
     const {data,error}=await client.functions.invoke('manage-follows',{body:{action:isFollowing?'unfollow_publisher':'follow_publisher',publisher_id:p.id}});
     if(error)throw error;if(data?.error)throw new Error(data.error);
     if(isFollowing)followed.delete(p.id);else followed.add(p.id);
     sync();say(isFollowing?'Publisher unfollowed.':'Publisher followed.');
    }catch(e){say(e.message||'Could not update publisher follow.',true)}
    finally{b.disabled=false}
   };
   actions.append(b);body.append(h,desc,actions);box.append(body);content.append(box);
  });
 }else{
  const r=await client.from('notifications').select('id,title,body,article_id,read_at,created_at').eq('user_id',user.id).order('created_at',{ascending:false}).limit(50);
  if(r.error)throw r.error;const rows=r.data||[];if(!rows.length){renderEmpty('You have no notifications yet.');return}
  rows.forEach(n=>content.append(item(n.title,n.body+(n.read_at?' · Read':' · Unread'),n.read_at?null:'Mark as read',async()=>{const x=await client.from('notifications').update({read_at:new Date().toISOString()}).eq('id',n.id).eq('user_id',user.id);if(x.error){say(x.error.message,true);return}load(tab)})))
 }
}catch(e){console.error('Dashboard section load failed',tab,e);say(e.message||'Could not load this section. Please try again.',true);renderEmpty('This section could not be loaded.')}
}
async function start(){if(!window.supabase||!window.MAIKANO_SUPABASE_URL||!window.MAIKANO_SUPABASE_ANON_KEY){say('Account service is unavailable. Reload the page.',true);return}client=window.supabase.createClient(window.MAIKANO_SUPABASE_URL,window.MAIKANO_SUPABASE_ANON_KEY);const {data,error}=await client.auth.getUser();if(error||!data.user){location.href='auth.html?mode=login&next=dashboard.html';return}user=data.user;await refreshPushButton();$('pushToggle')?.addEventListener('click',togglePush);$('welcome').textContent='Welcome, '+(user.user_metadata?.full_name||user.email||'reader');$('emailLine').textContent=user.email||'Your reader dashboard';document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===b));load(b.dataset.tab)});await load('saved')}
if(window.supabase)start();else{const sdk=document.createElement('script');sdk.src='https://unpkg.com/@supabase/supabase-js@2';sdk.onload=start;sdk.onerror=()=>say('Could not load account service. Check your connection.',true);document.head.append(sdk)}
})();