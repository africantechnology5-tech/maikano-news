const categories=['Home','Europe','UK','World','Business','Politics','Technology','Science & Environment','Health','Culture','Travel','Sport','Video','Podcasts'];
const stories=[
['Europe','Europe’s changing role in a rapidly shifting world','A sample overview of the political, economic and social questions shaping Europe.',''],
['Europe','European Union debates the future of its single market','A fictional demonstration story about trade, competitiveness and cooperation across EU member states.','t3'],
['UK','The United Kingdom weighs priorities for its next decade','A sample report format covering public policy, communities and the economy across the UK.','t2'],
['Europe','France and Germany at the centre of Europe’s policy conversation','An illustrative feature on the relationship between two major European economies and their neighbours.','t4'],
['Europe','Nordic countries explore new approaches to clean energy','A fictional sample story about energy transition, innovation and regional cooperation in Northern Europe.','t3'],
['Europe','Central and Eastern Europe: the issues shaping the region','A sample regional briefing covering economic development, security debates and cross-border cooperation.','t5'],
['World','Global diplomacy faces a new set of challenges','A broad international overview placing European developments in a wider global context.',''],
['Business','European businesses navigate a changing global economy','A sample business feature on trade, investment, jobs and competitiveness.','t2'],
['Politics','How European institutions shape policy across the continent','An explainer-style demonstration of the roles played by national governments and European institutions.','t4'],
['Technology','Europe’s technology sector weighs innovation and digital rules','A fictional sample story about research, startups, digital markets and responsible technology.','t4'],
['Science & Environment','Europe’s climate and energy transition enters a new phase','An illustrative report on climate policy, infrastructure and the energy transition.','t3'],
['Health','Health systems across Europe focus on access and resilience','A sample public-interest story about healthcare capacity, prevention and research.','t3'],
['Culture','European arts, film and culture find new audiences','A sample culture feature spanning creative industries, museums, books and film.','t5'],
['Travel','A guide to Europe’s changing travel landscape','A demonstration travel feature covering rail, destinations and responsible tourism.','t2'],
['Sport','European sport: the teams, events and stories to follow','A sample sports section for verified match reports, interviews and analysis.','t2'],
['Video','Watch: Europe and the world — the week explained','A sample video section ready for original and properly licensed video packages.',''],
['Podcasts','Listen: The Europe briefing','A sample podcast feature for future original audio programmes.','t4']
];

const countryStories=[
['Europe','France: policy, business and society in focus','A country desk preview for France. Replace this illustrative entry with verified reporting and named sources.','t4','France'],
['Europe','Germany: industry, innovation and public policy','A country desk preview for Germany. Replace this illustrative entry with verified reporting and named sources.','t2','Germany'],
['Europe','Italy: economy, culture and regional developments','A country desk preview for Italy. Replace this illustrative entry with verified reporting and named sources.','t5','Italy'],
['Europe','Spain: politics, tourism and economic change','A country desk preview for Spain. Replace this illustrative entry with verified reporting and named sources.','t3','Spain'],
['Europe','Netherlands: trade, technology and European affairs','A country desk preview for the Netherlands. Replace this illustrative entry with verified reporting and named sources.','t2','Netherlands'],
['Europe','Belgium: Brussels and the institutions of Europe','A country desk preview for Belgium. Replace this illustrative entry with verified reporting and named sources.','t4','Belgium'],
['Europe','Switzerland: finance, diplomacy and innovation','A country desk preview for Switzerland. Replace this illustrative entry with verified reporting and named sources.','t5','Switzerland'],
['Europe','Sweden: technology, energy and society','A country desk preview for Sweden. Replace this illustrative entry with verified reporting and named sources.','t3','Sweden'],
['Europe','Norway: energy, climate and the Arctic','A country desk preview for Norway. Replace this illustrative entry with verified reporting and named sources.','t3','Norway'],
['Europe','Denmark: green transition and quality of life','A country desk preview for Denmark. Replace this illustrative entry with verified reporting and named sources.','t3','Denmark'],
['Europe','Poland: central Europe and regional security','A country desk preview for Poland. Replace this illustrative entry with verified reporting and named sources.','t2','Poland'],
['Europe','Ukraine: developments and the path ahead','A country desk preview for Ukraine. Replace this illustrative entry with verified reporting and named sources.','t4','Ukraine'],
['UK','United Kingdom: Westminster, business and everyday life','A country desk preview for the United Kingdom. Replace this illustrative entry with verified reporting and named sources.','t2','United Kingdom']
];
stories.push(...countryStories);
const europeanCountries=['All Europe','France','Germany','Italy','Spain','Netherlands','Belgium','Switzerland','Sweden','Norway','Denmark','Poland','Ukraine','United Kingdom'];
const $=id=>document.getElementById(id);const SITE_URL="https://africantechnology5-tech.github.io/maikano-news/";const HOME_TITLE="MAIKANO NEWS | Europe and the World";const HOME_DESCRIPTION="Independent coverage of Europe, the UK and the wider world.";function setMeta(selector,attribute,value){const node=document.querySelector(selector);if(node)node.setAttribute(attribute,value)}function setPageSEO(story){if(!story){document.title=HOME_TITLE;setMeta('meta[name="description"]','content',HOME_DESCRIPTION);setMeta('link[rel="canonical"]','href',SITE_URL);setMeta('meta[property="og:type"]','content','website');setMeta('meta[property="og:title"]','content',HOME_TITLE);setMeta('meta[property="og:description"]','content',HOME_DESCRIPTION);setMeta('meta[property="og:url"]','content',SITE_URL);setMeta('meta[name="twitter:title"]','content',HOME_TITLE);setMeta('meta[name="twitter:description"]','content',HOME_DESCRIPTION);setMeta('meta[property="og:image"]','content','');setMeta('meta[name="twitter:image"]','content','');return}const title=story[1]+" | MAIKANO NEWS";const description=String(story[2]||HOME_DESCRIPTION).replace(/\\s+/g," ").slice(0,160);const url=story.slug?SITE_URL+"articles/"+encodeURIComponent(story.slug)+"/":SITE_URL;document.title=title;setMeta('meta[name="description"]','content',description);setMeta('link[rel="canonical"]','href',url);setMeta('meta[property="og:type"]','content','article');setMeta('meta[property="og:title"]','content',title);setMeta('meta[property="og:description"]','content',description);setMeta('meta[property="og:url"]','content',url);setMeta('meta[name="twitter:title"]','content',title);setMeta('meta[name="twitter:description"]','content',description);if(story[10]){setMeta('meta[property="og:image"]','content',story[10]);setMeta('meta[name="twitter:image"]','content',story[10])}else{setMeta('meta[property="og:image"]','content','');setMeta('meta[name="twitter:image"]','content','')}}function card(s){const i=stories.indexOf(s);const img=s[10]?'<img class="articleImage" src="'+escapeAttr(s[10])+'" alt="" loading="lazy">':'<div class="art '+escapeAttr(s[3]||'')+'"></div>';return '<article class="card" data-index="'+i+'">'+img+'<div class="cardBody"><div class="kicker">'+escapeHtml(s[0])+(s[5]==='published'?' · NEWSROOM':'')+'</div><h3>'+escapeHtml(s[1])+'</h3><p>'+escapeHtml(s[2])+'</p><span class="read">READ STORY →</span></div></article>'}function commentsSection(story){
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
  const countryCode=localStorage.getItem('mn-reader-country')||null;
  const {error}=await newsroomClient.from('article_views').insert({article_id:story.articleId,visitor_id:visitorId,country_code:countryCode});
  if(error&&error.code!=='23505')console.warn('Reader analytics could not record this view:',error.message);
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
 $('articleDetail').innerHTML='<div class="articleKicker"><a class="articleHomeLink" href="/maikano-news/" aria-label="Go to MAIKANO NEWS home">⌂ Home</a><span class="kicker">'+escapeHtml(s[0])+' • MAIKANO NEWS</span>'+(live?'<span class="articlePublishedBadge">PUBLISHED</span>':'<span class="articleDemoBadge">DEMO CONTENT</span>')+'</div><h2 class="articleHeadline">'+escapeHtml(s[1])+'</h2>'+image+'<p class="meta articleByline">'+(live?escapeHtml(s[6]||'MAIKANO NEWS Desk')+(publishedDate?' · '+publishedDate:'')+' · '+minutes+' min read':'MAIKANO NEWS DESK · ILLUSTRATIVE DEMO')+'</p><div class="articleActions"><button type="button" id="shareArticle" class="outline">↗ Share story</button></div>'+source+'<p class="articleSummary">'+escapeHtml(s[2]||'')+'</p>'+(live?'<div class="articleBody">'+escapeHtml(body).replace(/\r?\n/g,'<br>')+'</div>':'<p>This is a demonstration article page. Production articles will include verified reporting, source links, author details, publication time, corrections information and related coverage.</p><p class="disclaimer">Fictional sample content — not real news.</p>')+related+(live&&s.articleId?commentsSection(s):'');
 $('modal').classList.add('open');document.querySelector('.dialog').scrollTop=0;
 if(live&&s.articleId){recordArticleView(s);loadArticleComments(s.articleId)}
 if(live&&s.slug&&updateUrl)history.replaceState({article:s.slug},'', '/maikano-news/articles/'+encodeURIComponent(s.slug)+'/');
 setPageSEO(s);
 const share=$('shareArticle');share.onclick=async()=>{const url=s.slug?SITE_URL+'articles/'+encodeURIComponent(s.slug)+'/':SITE_URL;try{if(navigator.share)await navigator.share({title:s[1],text:s[2],url});else{await navigator.clipboard.writeText(url);share.textContent='✓ Link copied'}}catch(e){if(e.name!=='AbortError')share.textContent='Copy link unavailable'}}
}function showHome(){ $('homeView').hidden=false;$('resultsView').hidden=true;document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.textContent==='Home'))}function showResults(title,list){$('homeView').hidden=true;$('resultsView').hidden=false;$('resultsTitle').textContent=title;$('resultsCount').textContent=list.length+' stories';$('results').innerHTML=list.length?list.map(card).join(''):'<div class="empty">No sample stories in this section yet.</div>';const cf=$('countryFilters');cf.hidden=!(title==='Europe'||title==='UK');if(!cf.hidden){const names=title==='Europe'?europeanCountries:['All UK','United Kingdom'];cf.innerHTML=names.map(n=>'<button type="button" data-country="'+n+'" class="'+(n.startsWith('All')?'active':'')+'">'+n+'</button>').join('');}}function filter(c){document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.textContent===c));if(c==='Home'){showHome();return}let list=stories.filter(s=>s[0].toLowerCase()===c.toLowerCase());showResults(c,list)}function filterCountry(country,updateUrl=true){document.querySelectorAll('[data-country]').forEach(b=>b.classList.toggle('active',b.dataset.country===country));if(updateUrl){const url=new URL(location.href);url.searchParams.set('country',country);url.searchParams.delete('article');history.replaceState({country},'',url)}const norm=v=>String(v||'').trim().toLowerCase();const europeanCountrySet=new Set(europeanCountries.slice(1).filter(n=>n!=='United Kingdom').map(norm));const isEuropeStory=s=>{const c=norm(s[4]);return norm(s[0])==='europe'&&(!c||europeanCountrySet.has(c))||europeanCountrySet.has(c)};let list;if(country==='All Europe'){list=stories.filter(isEuropeStory)}else if(country==='All UK'){list=stories.filter(s=>norm(s[0])==='uk'||norm(s[4])==='united kingdom')}else{list=stories.filter(s=>norm(s[4])===norm(country))}list.sort((a,b)=>{const ad=a[5]==='published'?new Date(a[7]||0).getTime():0;const bd=b[5]==='published'?new Date(b[7]||0).getTime():0;return bd-ad});$('resultsTitle').textContent=country==='All Europe'?'Europe':country==='All UK'?'United Kingdom':country;$('resultsCount').textContent=list.length+' stories'+(list.some(s=>s[5]==='published')?' · includes newsroom reports':' · country desk previews');$('results').innerHTML=list.length?list.map(card).join(''):'<div class="empty">No published stories for '+escapeHtml(country)+' yet. Our newsroom will add verified coverage here.</div>'}function search(){const q=$('query').value.trim().toLowerCase();if(!q){showHome();return}showResults('Search results',stories.filter(s=>s.join(' ').toLowerCase().includes(q)))}function render(){const live=stories.filter(s=>s[5]==='published');const featured=live.length?live:stories.filter(s=>s[5]!=='published');$('sideStories').innerHTML=featured.slice(1,4).map(s=>'<article class="sideStory" data-index="'+stories.indexOf(s)+'">'+(s[10]?'<img class="sideThumbImage" src="'+escapeAttr(s[10])+'" alt="" loading="lazy">':'<div class="thumb '+escapeAttr(s[3]||'')+'"></div>')+'<div><div class="kicker">'+escapeHtml(s[0])+'</div><h3>'+escapeHtml(s[1])+'</h3><small class="meta">'+(s[5]==='published'?'MAIKANO NEWSROOM':'ILLUSTRATIVE DEMO')+'</small></div></article>').join('');$('topStories').innerHTML=featured.slice(0,3).map(card).join('');$('latestStories').innerHTML=(live.length?live.slice(3,9):stories.slice(4,10)).map(card).join('');const hero=$('hero');if(live.length){const lead=live[0];hero.dataset.index=String(stories.indexOf(lead));hero.querySelector('label').textContent=lead.isBreaking?'BREAKING NEWS • TOP STORY':(lead[0]||'NEWS')+' • TOP STORY';hero.querySelector('h1').textContent=lead[1];hero.querySelector('small').textContent=(lead[6]||'MAIKANO NEWS Desk')+' · '+new Date(lead[7]).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});hero.querySelector('p').textContent=lead[2];hero.style.backgroundImage=lead[10]?'linear-gradient(0deg,#07111ff2,#07111e15 82%),url("'+escapeAttr(lead[10])+'")':'';hero.classList.toggle('hasImage',!!lead[10]);hero.querySelector('.heroRead').innerHTML='READ THE FULL STORY <b>→</b>'}else{hero.style.backgroundImage='';hero.classList.remove('hasImage')}}$('hero').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target===$('hero')){e.preventDefault();openStory(Number($('hero').dataset.index||0))}});document.addEventListener('click',e=>{const quick=e.target.closest('[data-quick-category]');if(quick){filter(quick.dataset.quickCategory);window.scrollTo({top:0,behavior:'smooth'});return}const related=e.target.closest('[data-related]');if(related){openStory(Number(related.dataset.related));return}const country=e.target.closest('[data-country]');if(country){filterCountry(country.dataset.country);return}const c=e.target.closest('[data-index]');if(c)openStory(Number(c.dataset.index))});categories.forEach((c,i)=>{const b=document.createElement('button');b.textContent=c;if(!i)b.className='active';b.onclick=()=>filter(c);$('nav').appendChild(b)});render();$('searchBtn').onclick=search;$('query').addEventListener('keydown',e=>{if(e.key==='Enter')search()});$('focusSearch').onclick=()=>$('query').focus();$('theme').onclick=()=>{const dark=document.documentElement.dataset.theme!=='dark';document.documentElement.dataset.theme=dark?'dark':'light';localStorage.setItem('mn-theme',dark?'dark':'light')};if(localStorage.getItem('mn-theme')==='dark')document.documentElement.dataset.theme='dark';$('closeModal').onclick=()=>{$('modal').classList.remove('open');setPageSEO(null);if(new URLSearchParams(location.search).has('article')||location.pathname.includes('/articles/'))history.replaceState({},'',SITE_URL)};$('modal').onclick=e=>{if(e.target===$('modal')){$('modal').classList.remove('open');setPageSEO(null);if(new URLSearchParams(location.search).has('article'))history.replaceState({},'',location.pathname)}};$('newsletter').onsubmit=async e=>{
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
  const {data,error}=await newsroomClient.from('articles').select('id,slug,headline,category,country,summary,body,author,source_url,image_url,published_at,is_breaking').eq('status','published').order('published_at',{ascending:false}).limit(30);
  if(error)throw error;
  const existing=new Set(stories.filter(s=>s.articleId).map(s=>s.articleId));
  const live=(data||[]).filter(a=>!existing.has(a.id)).map(a=>{const s=[a.category||'Europe',a.headline,a.summary||'', '',a.country||'', 'published',a.author||'MAIKANO NEWS Desk',a.published_at||new Date().toISOString(),a.source_url||'',a.body||'',a.image_url||''];s.articleId=a.id;s.slug=a.slug;s.isBreaking=!!a.is_breaking;return s});
  if(live.length)stories.unshift(...live);
  // Refresh breaking flags even when the article itself was already loaded.
  (data||[]).forEach(a=>{const item=stories.find(s=>s.articleId===a.id);if(item)item.isBreaking=!!a.is_breaking});
  render();updateBreakingBanner();newsroomLoaded=true;
  const activeCountry=new URLSearchParams(location.search).get('country');if(activeCountry&&(['All Europe','All UK',...europeanCountries.slice(1)].includes(activeCountry)))filterCountry(activeCountry,false);
  const requested=new URLSearchParams(location.search).get('article');if(requested){const idx=stories.findIndex(s=>s.slug===requested);if(idx>=0&&!$('modal').classList.contains('open'))openStory(idx,false)}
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