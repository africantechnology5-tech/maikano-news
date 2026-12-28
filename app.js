const categories=['Home','Europe','UK','World','Business','Politics','Technology','Science & Environment','Health','Culture','Travel','Sport','Video','Podcasts'];
const stories=[];
const europeanCountries=['All Europe','France','Germany','Italy','Spain','Netherlands','Belgium','Switzerland','Sweden','Norway','Denmark','Poland','Ukraine','United Kingdom'];
const $=id=>document.getElementById(id);const SITE_URL="https://breaking-news-africantechnology5-2999.vercel.app/";const HOME_TITLE="BREAKING NEWS | Europe and the World";const HOME_DESCRIPTION="Independent coverage of Europe, the UK and the wider world.";function setMeta(selector,attribute,value){const node=document.querySelector(selector);if(node)node.setAttribute(attribute,value)}function setPageSEO(story){if(!story){document.title=HOME_TITLE;setMeta('meta[name="description"]','content',HOME_DESCRIPTION);setMeta('link[rel="canonical"]','href',SITE_URL);setMeta('meta[property="og:type"]','content','website');setMeta('meta[property="og:title"]','content',HOME_TITLE);setMeta('meta[property="og:description"]','content',HOME_DESCRIPTION);setMeta('meta[property="og:url"]','content',SITE_URL);setMeta('meta[name="twitter:title"]','content',HOME_TITLE);setMeta('meta[name="twitter:description"]','content',HOME_DESCRIPTION);setMeta('meta[property="og:image"]','content','');setMeta('meta[name="twitter:image"]','content','');return}const title=story[1]+" | BREAKING NEWS";const description=String(story[2]||HOME_DESCRIPTION).replace(/\\s+/g," ").slice(0,160);const url=story.slug?SITE_URL+"articles/"+encodeURIComponent(story.slug)+"/":SITE_URL;document.title=title;setMeta('meta[name="description"]','content',description);setMeta('link[rel="canonical"]','href',url);setMeta('meta[property="og:type"]','content','article');setMeta('meta[property="og:title"]','content',title);setMeta('meta[property="og:description"]','content',description);setMeta('meta[property="og:url"]','content',url);setMeta('meta[name="twitter:title"]','content',title);setMeta('meta[name="twitter:description"]','content',description);if(story[10]){setMeta('meta[property="og:image"]','content',story[10]);setMeta('meta[name="twitter:image"]','content',story[10])}else{setMeta('meta[property="og:image"]','content','');setMeta('meta[name="twitter:image"]','content','')}}function card(s){const i=stories.indexOf(s);const img=s[10]?'<img class="articleImage" src="'+escapeAttr(s[10])+'" alt="" loading="lazy">':'<div class="art '+escapeAttr(s[3]||'')+'"></div>';return '<article class="card" data-index="'+i+'">'+img+'<div class="cardBody"><div class="kicker">'+escapeHtml(s[0])+(s[5]==='published'?' · NEWSROOM':'')+'</div><h3>'+escapeHtml(s[1])+'</h3><p>'+escapeHtml(s[2])+'</p><span class="read">READ STORY →</span></div></article>'}function commentsSection(story){
 return '<section class="commentsBox" data-comments-article="'+escapeAttr(story.articleId)+'"><h3>Reader comments</h3><div class="commentsList" id="commentsList"></div><form class="commentForm" id="commentForm"><label for="commentName">Your display name</label><input id="commentName" name="author_name" maxlength="40" minlength="2" required autocomplete="nickname"><label for="commentBody">Comment</label><textarea id="commentBody" name="body" maxlength="1000" minlength="3" required rows="4"></textarea><input name="website" class="commentHoneypot" tabindex="-1" autocomplete="off" aria-hidden="true"><button type="submit" class="outline">Submit comment</button><p id="commentStatus" class="meta" role="status">Comments are reviewed by our editors before they appear publicly.</p></form></section>';
}
async function loadArticleComments(articleId){
 const box=document.querySelector('[data-comments-article="'+CSS.escape(articleId)+'"]');if(!box||!window.supabase)return;
 try{
  newsroomClient=newsroomClient||window.supabase.createClient(window.MAIKANO_SUPABASE_URL,window.MAIKANO_SUPABASE_ANON_KEY);
  const {data,error}=await newsroomClient.from('article_comments').select('author_name,body,created_at').eq('article_id',articleId).eq('status','approved').order('created_at',{ascending:false}).limit(50);
  if(error)throw error;
  const list=box.querySelector('.commentsList');
  list.innerHTML=data?.length?data.map(c=>'<article class="readerComment"><b>'+escapeHtml(c.author_name)+'</b><small>'+new Date(c.created_at).toLocaleString()+'</small><p>'+escapeHtml(c.body).replace(/\n/g,'<br>')+'</p></article>').join(''):'<p class="meta">No approved comments yet. Be the first to comment.</p>';
 }catch(error){const list=box.querySelector('.commentsList');if(list)list.textContent='Comments are temporarily unavailable.';console.warn('Comments could not be loaded:',error)}
}
document.addEventListener('submit',async e=>{
 if(e.target.id!=='commentForm')return;e.preventDefault();
 const form=e.target,box=form.closest('[data-comments-article]'),status=form.querySelector('#commentStatus');
 if(!box||!window.supabase)return;
 if(form.elements.website.value)return;
 const name=form.elements.author_name.value.trim(),body=form.elements.body.value.trim();
 if(name.length<2||name.length>40||body.length<3||body.length>1000){status.textContent='Please check the name and comment length.';return}
 status.textContent='Submitting…';
 try{
  newsroomClient=newsroomClient||window.supabase.createClient(window.MAIKANO_SUPABASE_URL,window.MAIKANO_SUPABASE_ANON_KEY);
  const {error}=await newsroomClient.from('article_comments').insert({article_id:box.dataset.commentsArticle,author_name:name,body,status:'pending'});
  if(error)throw error;
  form.reset();status.textContent='Thank you. Your comment has been sent for editorial review.';
 }catch(error){status.textContent='Comment could not be submitted. Please try again later.';console.warn('Comment submission failed:',error)}
});
async function recordArticleView(story){
 if(!story?.articleId||!window.supabase||!window.MAIKANO_SUPABASE_URL||!window.MAIKANO_SUPABASE_ANON_KEY)return;
 try{
  newsroomClient=newsroomClient||window.supabase.createClient(window.MAIKANO_SUPABASE_URL,window.MAIKANO_SUPABASE_ANON_KEY);
  const key='mn-reader-id';
  let visitorId=localStorage.getItem(key);
  if(!visitorId){visitorId=crypto.randomUUID();localStorage.setItem(key,visitorId)}
  const {error}=await newsroomClient.rpc('record_article_view',{p_article_id:story.articleId,p_visitor_id:visitorId});
  if(error)console.warn('Reader analytics could not record this view:',error.message);
 }catch(error){console.warn('Reader analytics unavailable:',error)}
}
function openStory(i,updateUrl=true){
 const s=stories[i];if(!s)return;
 const live=s[5]==='published',body=String(s[9]||'');
 const minutes=Math.max(1,Math.ceil(body.trim().split(/\s+/).filter(Boolean).length/220));
 const publishedDate=s[7]?new Date(s[7]).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'}):'';
 const image=s[10]?'<figure class="articleMedia"><img class="articleHeroImage" src="'+escapeAttr(s[10])+'" alt="'+escapeAttr(s[1]||'Article image')+'" loading="eager" fetchpriority="high" decoding="async"><figcaption>Image supplied with this article</figcaption></figure>':'';
 const source=live&&s[8]?'<p class="articleSource"><a href="'+escapeAttr(s[8])+'" target="_blank" rel="noopener noreferrer">View original source ↗</a></p>':'';
 const relatedItems=[],seenTitles=new Set([String(s[1]||'').trim().toLowerCase()]);
 if(live){stories.map((x,n)=>({x,n})).filter(o=>o.n!==i&&o.x[5]==='published').sort((a,b)=>((b.x[4]&&b.x[4]===s[4]?2:0)+(b.x[0]===s[0]?1:0))-((a.x[4]&&a.x[4]===s[4]?2:0)+(a.x[0]===s[0]?1:0))).forEach(o=>{const title=String(o.x[1]||'').trim().toLowerCase();if(title&&!seenTitles.has(title)&&relatedItems.length<3){seenTitles.add(title);relatedItems.push(o)}})}
 const related=relatedItems.length?'<section class="relatedStories"><h3>Related stories</h3>'+relatedItems.map(o=>'<button type="button" data-related="'+o.n+'"><span class="kicker">'+escapeHtml(o.x[0])+'</span><strong>'+escapeHtml(o.x[1])+'</strong></button>').join('')+'</section>':'';
 $('articleDetail').innerHTML='<div class="articleKicker"><a class="articleHomeLink" href="/" aria-label="Go to BREAKING NEWS home">⌂ Home</a><span class="kicker">'+escapeHtml(s[0])+' • BREAKING NEWS</span>'+(live?'<span class="articlePublishedBadge">PUBLISHED</span>':'<span class="articleDemoBadge">DEMO CONTENT</span>')+'</div><h2 class="articleHeadline">'+escapeHtml(s[1])+'</h2>'+image+'<p class="meta articleByline">'+(live?escapeHtml(s[6]||'BREAKING NEWS Desk')+(publishedDate?' · '+publishedDate:'')+' · '+minutes+' min read':'BREAKING NEWS DESK · ILLUSTRATIVE DEMO')+'</p><div class="articleActions"><button type="button" id="shareArticle" class="outline">↗ Share story</button>'+(live&&s.articleId?'<button type="button" id="bookmarkArticle" class="outline">☆ Save article</button>':'')+(live&&s.categoryId?'<button type="button" id="followCategory" class="outline">＋ Follow '+escapeAttr(s[0])+'</button>':'')+(live&&s.publisherId?'<button type="button" id="followPublisher" class="outline">＋ Follow publisher</button>':'')+'</div>'+source+'<p class="articleSummary">'+escapeHtml(s[2]||'')+'</p>'+(live?'<div class="articleBody">'+escapeHtml(body).replace(/\r?\n/g,'<br>')+'</div>':'<p>This is a demonstration article page. Production articles will include verified reporting, source links, author details, publication time, corrections information and related coverage.</p><p class="disclaimer">Fictional sample content — not real news.</p>')+related+(live&&s.articleId?commentsSection(s):'');
 $('modal').classList.add('open');document.querySelector('.dialog').scrollTop=0;
 if(live&&s.articleId){recordArticleView(s);loadArticleComments(s.articleId)}
 if(live&&s.slug&&updateUrl)history.replaceState({article:s.slug},'', '/articles/'+encodeURIComponent(s.slug)+'/');
 setPageSEO(s);
 const share=$('shareArticle');share.onclick=async()=>{const url=s.slug?SITE_URL+'articles/'+encodeURIComponent(s.slug)+'/':SITE_URL;try{if(navigator.share)await navigator.share({title:s[1],text:s[2],url});else{await navigator.clipboard.writeText(url);share.textContent='✓ Link copied'}}catch(e){if(e.name!=='AbortError')share.textContent='Copy link unavailable'}};
 const bookmark=$('bookmarkArticle');
 if(bookmark)bookmark.onclick=async()=>{
  bookmark.disabled=true;bookmark.textContent='Saving…';
  try{
   if(!window.supabase||!window.MAIKANO_SUPABASE_URL||!window.MAIKANO_SUPABASE_ANON_KEY)throw new Error('Account service is unavailable. Please reload and try again.');
   newsroomClient=newsroomClient||window.supabase.createClient(window.MAIKANO_SUPABASE_URL,window.MAIKANO_SUPABASE_ANON_KEY);
   const {data:{user},error:authError}=await newsroomClient.auth.getUser();
   if(authError)throw authError;
   if(!user){location.href='auth.html?mode=login&next='+encodeURIComponent(location.pathname+location.search);return}
   const {error}=await newsroomClient.from('bookmarks').insert({user_id:user.id,article_id:s.articleId});
   if(error&&error.code!=='23505')throw error;
   bookmark.textContent='✓ Saved';bookmark.disabled=false;
  }catch(error){console.warn('Bookmark failed:',error);bookmark.textContent=error.message||'Could not save';bookmark.disabled=false}
 };
 async function followTarget(button,action,payload){
  if(!button)return;button.disabled=true;button.textContent='Following…';
  try{
   if(!window.supabase||!window.MAIKANO_SUPABASE_URL||!window.MAIKANO_SUPABASE_ANON_KEY)throw new Error('Account service is unavailable. Please reload.');
   newsroomClient=newsroomClient||window.supabase.createClient(window.MAIKANO_SUPABASE_URL,window.MAIKANO_SUPABASE_ANON_KEY);
   const {data:{user},error:authError}=await newsroomClient.auth.getUser();if(authError)throw authError;
   if(!user){location.href='auth.html?mode=login&next='+encodeURIComponent(location.pathname+location.search);return}
   const {data,error}=await newsroomClient.functions.invoke('manage-follows',{body:{action,...payload}});
   if(error)throw error;if(data?.error)throw new Error(data.error);
   button.textContent=data?.already_following?'✓ Following':'✓ Following';button.disabled=false;
  }catch(error){console.warn('Follow action failed:',error);button.textContent=error.message||'Could not follow';button.disabled=false}
 }
 async function hydrateFollowButtons(){
  if(!live||!s.categoryId&&!s.publisherId||!window.supabase)return;
  try{
   newsroomClient=newsroomClient||window.supabase.createClient(window.MAIKANO_SUPABASE_URL,window.MAIKANO_SUPABASE_ANON_KEY);
   const {data:{user},error:authError}=await newsroomClient.auth.getUser();
   if(authError||!user)return;
   const {data,error}=await newsroomClient.from('user_follows').select('category_id,publisher_id').eq('user_id',user.id);
   if(error)throw error;
   const follows=data||[];
   if(followCategoryButton){
    const active=follows.some(f=>f.category_id===s.categoryId);
    followCategoryButton.dataset.following=active?'true':'false';
    followCategoryButton.textContent=active?'✓ Following':'＋ Follow '+s[0];
   }
   if(followPublisherButton){
    const active=follows.some(f=>f.publisher_id===s.publisherId);
    followPublisherButton.dataset.following=active?'true':'false';
    followPublisherButton.textContent=active?'✓ Following':'＋ Follow publisher';
   }
  }catch(error){console.warn('Follow state could not be loaded:',error)}
 }
 const followCategoryButton=$('followCategory');
 const followPublisherButton=$('followPublisher');
 async function toggleFollow(button,kind,id){
  const following=button.dataset.following==='true';
  const field=kind==='category'?'category_id':'publisher_id';
  const action=(following?'unfollow_':'follow_')+kind;
  await followTarget(button,action,{[field]:id});
  if(button.textContent==='✓ Following'){
   button.dataset.following='true';
  }else if(button.textContent.startsWith('＋ Follow')){
   button.dataset.following='false';
  }
 }
 if(followCategoryButton)followCategoryButton.onclick=()=>toggleFollow(followCategoryButton,'category',s.categoryId);
 if(followPublisherButton)followPublisherButton.onclick=()=>toggleFollow(followPublisherButton,'publisher',s.publisherId);
 hydrateFollowButtons();
}function showHome(){ $('homeView').hidden=false;$('resultsView').hidden=true;document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.textContent==='Home'))}function showResults(title,list){$('homeView').hidden=true;$('resultsView').hidden=false;$('resultsTitle').textContent=title;$('resultsCount').textContent=list.length+' stories';$('results').innerHTML=list.length?list.map(card).join(''):'<div class="empty">No sample stories in this section yet.</div>';const cf=$('countryFilters');cf.hidden=!(title==='Europe'||title==='UK');if(!cf.hidden){const names=title==='Europe'?europeanCountries:['All UK','United Kingdom'];cf.innerHTML=names.map(n=>'<button type="button" data-country="'+n+'" class="'+(n.startsWith('All')?'active':'')+'">'+n+'</button>').join('');}}function filter(c){document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.textContent===c));if(c==='Home'){showHome();return}let list=stories.filter(s=>s[0].toLowerCase()===c.toLowerCase());showResults(c,list)}function filterCountry(country,updateUrl=true){document.querySelectorAll('[data-country]').forEach(b=>b.classList.toggle('active',b.dataset.country===country));if(updateUrl){const url=new URL(location.href);url.searchParams.set('country',country);url.searchParams.delete('article');history.replaceState({country},'',url)}const norm=v=>String(v||'').trim().toLowerCase();const europeanCountrySet=new Set(europeanCountries.slice(1).filter(n=>n!=='United Kingdom').map(norm));const isEuropeStory=s=>{const c=norm(s[4]);return norm(s[0])==='europe'&&(!c||europeanCountrySet.has(c))||europeanCountrySet.has(c)};let list;if(country==='All Europe'){list=stories.filter(isEuropeStory)}else if(country==='All UK'){list=stories.filter(s=>norm(s[0])==='uk'||norm(s[4])==='united kingdom')}else{list=stories.filter(s=>norm(s[4])===norm(country))}list.sort((a,b)=>{const ad=a[5]==='published'?new Date(a[7]||0).getTime():0;const bd=b[5]==='published'?new Date(b[7]||0).getTime():0;return bd-ad});$('resultsTitle').textContent=country==='All Europe'?'Europe':country==='All UK'?'United Kingdom':country;$('resultsCount').textContent=list.length+' stories'+(list.some(s=>s[5]==='published')?' · includes newsroom reports':' · country desk previews');$('results').innerHTML=list.length?list.map(card).join(''):'<div class="empty">No published stories for '+escapeHtml(country)+' yet. Our newsroom will add verified coverage here.</div>'}function search(){const q=$('query').value.trim().toLowerCase();if(!q){showHome();return}showResults('Search results',stories.filter(s=>s.join(' ').toLowerCase().includes(q)))}function render(){const live=stories.filter(s=>s[5]==='published');const featured=live;$('sideStories').innerHTML=featured.length?featured.slice(1,4).map(s=>'<article class="sideStory" data-index="'+stories.indexOf(s)+'">'+(s[10]?'<img class="sideThumbImage" src="'+escapeAttr(s[10])+'" alt="" loading="lazy">':'<div class="thumb '+escapeAttr(s[3]||'')+'"></div>')+'<div><div class="kicker">'+escapeHtml(s[0])+'</div><h3>'+escapeHtml(s[1])+'</h3><small class="meta">'+(s[5]==='published'?'BREAKING NEWSROOM':'ILLUSTRATIVE DEMO')+'</small></div></article>').join(''):'<p class="empty">More newsroom reports will appear here after publication.</p>';$('topStories').innerHTML=featured.length?featured.slice(0,3).map(card).join(''):'<p class="empty">No stories have been published yet. Please check back soon.</p>';$('latestStories').innerHTML=live.slice(3,9).map(card).join('');const hero=$('hero');if(live.length){const lead=live[0];hero.dataset.index=String(stories.indexOf(lead));hero.querySelector('label').textContent=lead.isBreaking?'BREAKING NEWS • TOP STORY':(lead[0]||'NEWS')+' • TOP STORY';hero.querySelector('h1').textContent=lead[1];hero.querySelector('small').textContent=(lead[6]||'BREAKING NEWS Desk')+' · '+new Date(lead[7]).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});hero.querySelector('p').textContent=lead[2];hero.style.backgroundImage=lead[10]?'linear-gradient(0deg,#07111ff2,#07111e15 82%),url("'+escapeAttr(lead[10])+'")':'';hero.classList.toggle('hasImage',!!lead[10]);hero.querySelector('.heroRead').innerHTML='READ THE FULL STORY <b>→</b>'}else{hero.style.backgroundImage='';hero.classList.remove('hasImage')}}$('hero').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target===$('hero')){e.preventDefault();openStory(Number($('hero').dataset.index||0))}});document.addEventListener('click',e=>{const quick=e.target.closest('[data-quick-category]');if(quick){filter(quick.dataset.quickCategory);window.scrollTo({top:0,behavior:'smooth'});return}const related=e.target.closest('[data-related]');if(related){openStory(Number(related.dataset.related));return}const country=e.target.closest('[data-country]');if(country){filterCountry(country.dataset.country);return}const c=e.target.closest('[data-index]');if(c)openStory(Number(c.dataset.index))});categories.forEach((c,i)=>{const b=document.createElement('button');b.textContent=c;if(!i)b.className='active';b.onclick=()=>filter(c);$('nav').appendChild(b)});render();$('searchBtn').onclick=search;$('query').addEventListener('keydown',e=>{if(e.key==='Enter')search()});$('focusSearch').onclick=()=>$('query').focus();$('theme').onclick=()=>{const dark=document.documentElement.dataset.theme!=='dark';document.documentElement.dataset.theme=dark?'dark':'light';localStorage.setItem('mn-theme',dark?'dark':'light')};if(localStorage.getItem('mn-theme')==='dark')document.documentElement.dataset.theme='dark';$('closeModal').type='button';$('closeModal').onclick=(event)=>{event.preventDefault();event.stopPropagation();window.location.assign('/')};$('modal').onclick=e=>{if(e.target===$('modal')){$('modal').classList.remove('open');setPageSEO(null);if(new URLSearchParams(location.search).has('article'))history.replaceState({},'',location.pathname)}};$('newsletter').onsubmit=async e=>{
 e.preventDefault();const form=e.currentTarget,msg=$('newsletterMessage');
 if(form.elements.website.value)return;
 const email=form.elements.email.value.trim().toLowerCase();
 if(!form.elements.consent.checked){msg.textContent='Please agree before subscribing.';return}
 if(email.length<6||email.length>254||!/^\\S+@\\S+\\.\\S+$/.test(email)){msg.textContent='Please enter a valid email address.';return}
 if(!window.MAIKANO_SUPABASE_URL||!window.MAIKANO_SUPABASE_ANON_KEY){msg.textContent='Newsletter signup is temporarily unavailable.';return}
 msg.textContent='Submitting…';
 try{
  const response=await fetch(window.MAIKANO_SUPABASE_URL+'/functions/v1/newsletter',{method:'POST',headers:{'Content-Type':'application/json','apikey':window.MAIKANO_SUPABASE_ANON_KEY,'Authorization':'Bearer '+window.MAIKANO_SUPABASE_ANON_KEY},body:JSON.stringify({action:'subscribe',email,consent:true})});
  const result=await response.json();if(!response.ok)throw new Error(result.error||'Signup failed');
  form.reset();msg.textContent=result.message||'Check your inbox for a confirmation link.';
 }catch(error){msg.textContent=error.message==='Email confirmation is not configured yet.'?'Email confirmation is not set up yet. Please check back later.':'We could not complete your signup. Please try again later.';console.warn('Newsletter signup failed:',error)}
};$('year').textContent=new Date().getFullYear();$('date').textContent=new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'})+' • GLOBAL NEWS';
// Load verified newsroom submissions from Supabase. Static demo cards remain clearly labelled.
function escapeHtml(v){return String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function escapeAttr(v){return escapeHtml(v).replace(/\s/g,'%20')}
let newsroomClient=null;
let newsroomLoaded=false;
const readerCountrySelect=$('readerCountrySelect');
if(readerCountrySelect){
 const countryCodes=["AD","AE","AF","AG","AI","AL","AM","AO","AQ","AR","AS","AT","AU","AW","AX","AZ","BA","BB","BD","BE","BF","BG","BH","BI","BJ","BL","BM","BN","BO","BQ","BR","BS","BT","BV","BW","BY","BZ","CA","CC","CD","CF","CG","CH","CI","CK","CL","CM","CN","CO","CR","CU","CV","CW","CX","CY","CZ","DE","DJ","DK","DM","DO","DZ","EC","EE","EG","EH","ER","ES","ET","FI","FJ","FK","FM","FO","FR","GA","GB","GD","GE","GF","GG","GH","GI","GL","GM","GN","GP","GQ","GR","GS","GT","GU","GW","GY","HK","HM","HN","HR","HT","HU","ID","IE","IL","IM","IN","IO","IQ","IR","IS","IT","JE","JM","JO","JP","KE","KG","KH","KI","KM","KN","KP","KR","KW","KY","KZ","LA","LB","LC","LI","LK","LR","LS","LT","LU","LV","LY","MA","MC","MD","ME","MF","MG","MH","MK","ML","MM","MN","MO","MP","MQ","MR","MS","MT","MU","MV","MW","MX","MY","MZ","NA","NC","NE","NF","NG","NI","NL","NO","NP","NR","NU","NZ","OM","PA","PE","PF","PG","PH","PK","PL","PM","PN","PR","PS","PT","PW","PY","QA","RE","RO","RS","RU","RW","SA","SB","SC","SD","SE","SG","SH","SI","SJ","SK","SL","SM","SN","SO","SR","SS","ST","SV","SX","SY","SZ","TC","TD","TF","TG","TH","TJ","TK","TL","TM","TN","TO","TR","TT","TV","TW","TZ","UA","UG","UM","US","UY","UZ","VA","VC","VE","VG","VI","VN","VU","WF","WS","YE","YT","ZA","ZM","ZW"];
 let countryNames;
 try{countryNames=new Intl.DisplayNames(['en'],{type:'region'})}catch(_e){countryNames=null}
 countryCodes.map(code=>({code,name:countryNames?.of(code)||code})).sort((a,b)=>a.name.localeCompare(b.name)).forEach(({code,name})=>{
  const option=document.createElement('option');option.value=code;option.textContent=name;readerCountrySelect.appendChild(option);
 });
 const savedCountry=localStorage.getItem('mn-reader-country')||'';
 readerCountrySelect.value=countryCodes.includes(savedCountry)?savedCountry:'';
 readerCountrySelect.addEventListener('change',()=>{
  const value=readerCountrySelect.value;
  if(countryCodes.includes(value))localStorage.setItem('mn-reader-country',value);
  else localStorage.removeItem('mn-reader-country');
 });
}
async function loadPublishedArticles(){
 if(!window.supabase||!window.MAIKANO_SUPABASE_URL||!window.MAIKANO_SUPABASE_ANON_KEY)return;
 try{
  newsroomClient=newsroomClient||window.supabase.createClient(window.MAIKANO_SUPABASE_URL,window.MAIKANO_SUPABASE_ANON_KEY);
  const articleFields='id,title,slug,summary,content,cover_image,featured,views_count,published_at,created_at,source_url,language,category:categories(id,name),author:authors(name),publisher:publishers(id,name),article_media(media_url,media_type,position)';
  let data=null,error=null;
  // Signed-in readers receive followed-category/publisher stories first, then the latest published stories.
  // Visitors who are signed out keep the normal public latest-news feed.
  try{
   const {data:auth}=await newsroomClient.auth.getUser();
   if(auth?.user){
    const {data:feed,error:feedError}=await newsroomClient.functions.invoke('personalized-news-feed',{body:{limit:30,offset:0}});
    if(!feedError&&!feed?.error&&Array.isArray(feed?.articles)){
     const ids=feed.articles.map(a=>a.id).filter(Boolean);
     if(ids.length){
      const result=await newsroomClient.from('articles').select(articleFields).in('id',ids).eq('status','published').lte('published_at',new Date().toISOString());
      data=result.data;error=result.error;
      if(!error){const order=new Map(ids.map((id,index)=>[id,index]));data.sort((a,b)=>(order.get(a.id)??999)-(order.get(b.id)??999));}
     }else{data=[];}
    }
   }
  }catch(feedError){console.warn('Personalized feed unavailable; using latest news:',feedError)}
  if(!Array.isArray(data)){
   const result=await newsroomClient.from('articles').select(articleFields).eq('status','published').lte('published_at',new Date().toISOString()).order('published_at',{ascending:false}).limit(30);
   data=result.data;error=result.error;
  }
  if(error)throw error;
  const existing=new Map(stories.filter(s=>s.articleId).map(s=>[s.articleId,s]));
  const live=(data||[]).map(a=>{
   const media=(a.article_media||[]).filter(m=>m.media_type==='image').sort((x,y)=>(x.position||0)-(y.position||0))[0];
   const s=existing.get(a.id)||[];
   s[0]=a.category?.name||'World';s[1]=a.title||'Untitled';s[2]=a.summary||'';s[3]='';s[4]='';s[5]='published';s[6]=a.author?.name||a.publisher?.name||'BREAKING NEWS Desk';s[7]=a.published_at||a.created_at||new Date().toISOString();s[8]=a.source_url||'';s[9]=a.content||'';s[10]=a.cover_image||media?.media_url||'';
   s.articleId=a.id;s.categoryId=a.category?.id||null;s.publisherId=a.publisher?.id||null;s.slug=a.slug;s.isBreaking=!!a.featured;s.viewsCount=Number(a.views_count||0);return s;
  });
  const liveIds=new Set(live.map(s=>s.articleId));
  for(let i=stories.length-1;i>=0;i--)if(stories[i].articleId&&!liveIds.has(stories[i].articleId))stories.splice(i,1);
  const staticStories=stories.filter(s=>!s.articleId);
  stories.splice(0,stories.length,...live,...staticStories);
  render();updateBreakingBanner();newsroomLoaded=true;
  const activeCountry=new URLSearchParams(location.search).get('country');if(activeCountry&&(['All Europe','All UK',...europeanCountries.slice(1)].includes(activeCountry)))filterCountry(activeCountry,false);
  const pathMatch=location.pathname.match(/^\/articles\/([^/]+)\/?$/i);const requested=new URLSearchParams(location.search).get('article')||(pathMatch?decodeURIComponent(pathMatch[1]):null);if(requested){const idx=stories.findIndex(s=>s.slug===requested);if(idx>=0&&!$('modal').classList.contains('open'))openStory(idx,false)}
 }catch(err){console.error('Could not load published newsroom articles:',err)}
}
const requestedCountry=new URLSearchParams(location.search).get('country');
if(requestedCountry&&(['All Europe','All UK',...europeanCountries.slice(1)].includes(requestedCountry))){filter(requestedCountry==='All UK'||requestedCountry==='United Kingdom'?'UK':'Europe');filterCountry(requestedCountry,false)}
loadPublishedArticles();
// Keep the public homepage fresh without requiring visitors to reload.
window.setInterval(loadPublishedArticles,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&newsroomLoaded)loadPublishedArticles()});

// Accessible mobile navigation drawer
const menu=$('mobileMenu'),backdrop=$('menuBackdrop'),menuToggle=$('menuToggle');
function closeMenu(){menu.classList.remove('open');backdrop.classList.remove('open');menu.setAttribute('aria-hidden','true');menuToggle.setAttribute('aria-expanded','false');document.body.classList.remove('menuLocked')}
function openMenu(){menu.classList.add('open');backdrop.classList.add('open');menu.setAttribute('aria-hidden','false');menuToggle.setAttribute('aria-expanded','true');document.body.classList.add('menuLocked')}
menuToggle.onclick=openMenu;$('menuClose').onclick=closeMenu;backdrop.onclick=closeMenu;
document.querySelectorAll('[data-menu-category]').forEach(b=>b.addEventListener('click',()=>{filter(b.dataset.menuCategory);closeMenu();window.scrollTo({top:0,behavior:'smooth'})}));
$('menuSearch').onsubmit=e=>{e.preventDefault();$('query').value=$('menuQuery').value;search();closeMenu();window.scrollTo({top:0,behavior:'smooth'})};
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});

function updateBreakingBanner(){const active=stories.find(s=>s[5]==='published'&&s.isBreaking);const bar=document.querySelector('.breaking');if(!bar)return;const label=bar.querySelector('b'),message=bar.querySelector('[data-breaking-message]');if(active){label.textContent='BREAKING';message.textContent=active[1];bar.hidden=false;bar.onclick=()=>openStory(stories.indexOf(active));bar.classList.add('breakingActive');bar.setAttribute('role','button');bar.setAttribute('tabindex','0');bar.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openStory(stories.indexOf(active))}}}else{message.textContent='Developing stories from around the world — updates will appear here.';bar.onclick=null;bar.onkeydown=null;bar.classList.remove('breakingActive');bar.removeAttribute('role');bar.removeAttribute('tabindex')}}