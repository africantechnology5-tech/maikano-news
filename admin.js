const $=id=>document.getElementById(id);let sb=null;function status(m){$('cmsStatus').textContent=m}function slugify(s){return s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,90)+'-'+Date.now().toString(36)}function configured(){return window.supabase&&window.MAIKANO_SUPABASE_URL?.startsWith('https://')&&window.MAIKANO_SUPABASE_ANON_KEY&&!window.MAIKANO_SUPABASE_ANON_KEY.startsWith('PASTE_')}function show(on){$('editorPanel').hidden=!on;$('articlesPanel').hidden=!on;$('commentsPanel').hidden=!on;$('analyticsPanel').hidden=!on;$('newsletterPanel').hidden=!on;$('campaignPanel').hidden=!on;$('loginPanel').hidden=on}async function init(){if(!configured()){ $('loginPanel').insertAdjacentHTML('beforeend','<p class="meta">Supabase is not configured. Follow README setup first.</p>');return}sb=window.supabase.createClient(window.MAIKANO_SUPABASE_URL,window.MAIKANO_SUPABASE_ANON_KEY);const {data}=await sb.auth.getSession();if(data.session)await checkEditor(data.session.user);sb.auth.onAuthStateChange(async(_e,s)=>{if(!s)show(false)})}async function checkEditor(u){const {data:adminRole,error:roleError}=await sb.from('admin_roles').select('role').eq('user_id',u.id).maybeSingle();if(roleError){status('Could not verify newsroom access: '+roleError.message);await sb.auth.signOut();return}const role=String(adminRole?.role||'').toLowerCase();if(!['owner','admin','editor'].includes(role)){status('This account is not authorised to access the newsroom.');await sb.auth.signOut();return}show(true);await Promise.all([list(),loadAnalytics().catch(e=>status('Analytics error: '+e.message)),loadComments().catch(e=>status('Comments error: '+e.message)),loadNewsletter().catch(e=>status('Newsletter error: '+e.message)),loadCampaigns().catch(e=>status('Campaign error: '+e.message)),loadCampaignAudience().catch(e=>status('Audience count error: '+e.message))])}$('login').onclick=async()=>{if(!sb){alert('Configure Supabase first.');return}const {error}=await sb.auth.signInWithPassword({email:$('email').value,password:$('password').value});if(error)alert(error.message);else{const {data}=await sb.auth.getUser();await checkEditor(data.user)}};$('logout').onclick=()=>sb.auth.signOut();async function uploadArticleImage(){const input=$('imageFile');const file=input.files&&input.files[0];if(!file)return $('image').value.trim()||null;if(!['image/jpeg','image/png','image/webp','image/avif'].includes(file.type))throw new Error('Choose a JPG, PNG, WebP or AVIF image.');if(file.size>3*1024*1024)throw new Error('Image is larger than 3 MB. Please choose a smaller image.');$('uploadStatus').textContent='Uploading image…';const ext=({ 'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif'})[file.type];const path='articles/'+Date.now().toString(36)+'-'+crypto.randomUUID()+'.'+ext;const {error}=await sb.storage.from('news-images').upload(path,file,{cacheControl:'31536000',contentType:file.type,upsert:false});if(error)throw error;const {data}=sb.storage.from('news-images').getPublicUrl(path);$('image').value=data.publicUrl;$('uploadStatus').textContent='Image uploaded. Its public URL is attached to this article.';return data.publicUrl}
function form(imageUrl){return {headline:$('headline').value.trim(),slug:$('slug').value||slugify($('headline').value),category:$('category').value,country:$('country').value.trim(),summary:$('summary').value.trim(),body:$('body').value.trim(),author:$('author').value.trim()||'MAIKANO NEWS Desk',source_url:$('source').value.trim()||null,image_url:imageUrl||null,is_breaking:$('breakingFlag').checked,review_status:$('reviewStatus').value||'draft',updated_at:new Date().toISOString()}}async function save(state,mode='normal'){
 const id=$('articleId').value,previousStatus=$('originalStatus').value;
 let effectiveState=state;
 if(mode==='normal'&&state==='draft'&&previousStatus==='published')effectiveState='published';
 if(mode==='normal'&&state==='draft'&&previousStatus==='scheduled')effectiveState='scheduled';
 if(mode==='cancelSchedule'&&!confirm('Cancel this scheduled publication and return the article to drafts?'))return;
 if(mode==='unpublish'&&!confirm('Unpublish this article? It will disappear from the public website but remain as a draft.'))return;
 if((effectiveState==='published'||effectiveState==='scheduled')&&$('reviewStatus').value!=='approved'){status('This article must be approved before it can be published or scheduled.');return}
 if(mode==='submitReview'&&effectiveState!=='draft'){status('Only draft articles can be submitted for review.');return}
 if(effectiveState==='published'&&previousStatus!=='published'&&!confirm('Publish this article publicly on MAIKANO NEWS now?'))return;
 let scheduledAt=null;
 if(effectiveState==='scheduled'){
  const value=$('scheduledAt').value;
  // Interpret the datetime-local value explicitly as Nigeria time (WAT, UTC+1).
  const date=value?new Date(value+'+01:00'):null;
  if(!date||Number.isNaN(date.getTime())||date.getTime()<=Date.now()){status('Choose a valid future date and time in Nigeria (WAT).');return}
  scheduledAt=date.toISOString();
 }
 let imageUrl;try{imageUrl=await uploadArticleImage()}catch(err){status('Image upload failed: '+err.message);return}
 const row=form(imageUrl);row.status=effectiveState;row.scheduled_at=effectiveState==='scheduled'?scheduledAt:null;
 if(mode==='submitReview'){row.review_status='submitted';row.submitted_at=new Date().toISOString();row.reviewed_at=null;row.review_note=null}
 row.published_at=effectiveState==='published'?($('originalPublishedAt').value||new Date().toISOString()):null;
 const q=id?sb.from('articles').update(row).eq('id',id).select().single():sb.from('articles').insert(row).select().single();
 const {data,error}=await q;if(error){status('Save failed: '+error.message);return}
 $('articleId').value=data.id;$('originalStatus').value=data.status;$('originalPublishedAt').value=data.published_at||'';$('reviewStatus').value=data.review_status||'draft';$('reviewStatusLabel').textContent=$('reviewStatus').value.toUpperCase();$('submitReview').textContent=$('reviewStatus').value==='rejected'?'Resubmit for review':'Submit for review';
 $('unpublish').hidden=data.status!=='published';$('cancelSchedule').hidden=data.status!=='scheduled';
 $('publish').textContent=data.status==='published'?'Save & publish changes':'Publish article';
 status(mode==='submitReview'?'Article submitted for your editorial review.':data.status==='published'?'Published article saved.':data.status==='scheduled'?'Article scheduled for '+new Date(data.scheduled_at).toLocaleString('en-NG',{timeZone:'Africa/Lagos',dateStyle:'medium',timeStyle:'short'})+'.':'Draft saved.');
 await Promise.all([list(),loadAnalytics().catch(e=>status('Analytics error: '+e.message))]);
}$('articleForm').onsubmit=async e=>{e.preventDefault();await save('draft')};$('submitReview').onclick=async()=>{if($('articleForm').reportValidity())await save('draft','submitReview')};$('approveArticle').onclick=async()=>{const id=$('articleId').value;if(!id){status('Save the draft first.');return}if(!confirm('Approve this article? You can then publish or schedule it.'))return;const {data,error}=await sb.from('articles').update({review_status:'approved',reviewed_at:new Date().toISOString(),review_note:null}).eq('id',id).select('review_status').single();if(error){status('Approval failed: '+error.message);return}$('reviewStatus').value=data.review_status;$('reviewStatusLabel').textContent='APPROVED';$('reviewNote').value='';$('reviewNotePanel').hidden=true;status('Article approved. It is not public until you publish or schedule it.');await list()};$('rejectArticle').onclick=async()=>{const id=$('articleId').value;if(!id){status('Save the draft first.');return}const note=prompt('Why are you rejecting this draft? Add a short editorial note:');if(note===null)return;const {data,error}=await sb.from('articles').update({review_status:'rejected',reviewed_at:new Date().toISOString(),review_note:note.trim()||null}).eq('id',id).select('review_status,review_note').single();if(error){status('Rejection failed: '+error.message);return}$('reviewNote').value=data.review_note||'';$('reviewNotePanel').hidden=!data.review_note;$('reviewStatus').value=data.review_status;$('reviewStatusLabel').textContent='REJECTED';status('Article marked as rejected. Edit it and submit again when ready.');await list()};$('publish').onclick=async()=>{if($('articleForm').reportValidity())await save('published')};$('unpublish').onclick=()=>save('draft','unpublish');$('scheduleArticle').onclick=async()=>{if($('articleForm').reportValidity())await save('scheduled')};$('cancelSchedule').onclick=()=>save('draft','cancelSchedule');$('clear').onclick=()=>{$('articleForm').reset();$('articleId').value='';$('slug').value='';$('originalStatus').value='';$('originalPublishedAt').value='';$('scheduledAt').value='';$('reviewStatus').value='draft';$('reviewStatusLabel').textContent='DRAFT';$('submitReview').textContent='Submit for review';$('reviewNote').value='';$('reviewNotePanel').hidden=true;$('unpublish').hidden=true;$('cancelSchedule').hidden=true;$('publish').textContent='Publish article';$('imagePreview').innerHTML='';$('uploadStatus').textContent=''};$('imageFile').onchange=()=>{const file=$('imageFile').files&&$('imageFile').files[0];$('imagePreview').innerHTML='';if(!file)return;const url=URL.createObjectURL(file);const img=document.createElement('img');img.src=url;img.alt='Selected article image preview';img.style.cssText='max-width:220px;max-height:140px;object-fit:cover;border-radius:4px';img.onload=()=>URL.revokeObjectURL(url);$('imagePreview').appendChild(img);$('uploadStatus').textContent='Image selected. It will upload when you save or publish.'};function esc(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}let articleCache=[];
function renderArticleList(){
 const q=$('articleSearch').value.trim().toLowerCase();
 const category=$('filterCategory').value.toLowerCase();
 const state=$('filterStatus').value.toLowerCase();
 const country=$('filterCountry').value.trim().toLowerCase();
 const filtered=articleCache.filter(a=>
  (!q||[a.headline,a.category,a.country,a.author].some(v=>String(v||'').toLowerCase().includes(q)))&&
  (!category||String(a.category||'').toLowerCase()===category)&&
  (!state||String(a.status||'').toLowerCase()===state)&&
  (!country||String(a.country||'').toLowerCase().includes(country))
 );
 $('articleCount').textContent='Showing '+filtered.length+' of '+articleCache.length+' loaded articles · '+articleCache.filter(a=>a.status==='published').length+' published · '+articleCache.filter(a=>a.status==='draft').length+' drafts · '+articleCache.filter(a=>a.status==='scheduled').length+' scheduled';
 $('articleList').innerHTML=filtered.length?filtered.map(a=>'<div class="item"><b>'+esc(a.headline)+'</b><small>'+esc(a.category)+' · '+esc(a.country)+' · '+esc(a.status)+' · REVIEW: '+esc((a.review_status||'draft').toUpperCase())+(a.status==='scheduled'&&a.scheduled_at?' · '+esc(new Date(a.scheduled_at).toLocaleString()):'')+(a.is_breaking?' · BREAKING':'')+'</small><div class="buttons"><button class="secondary" data-edit="'+a.id+'">Edit</button><button class="secondary" data-history="'+a.id+'">History</button><button class="secondary" data-delete="'+a.id+'">Delete</button></div></div>').join(''):'<p class="meta">No articles match these filters.</p>';
}
async function loadAnalytics(){
 const {count:viewCount,error:viewCountError}=await sb.from('article_views').select('id',{count:'exact',head:true});
 if(viewCountError)throw viewCountError;$('statReaderViews').textContent=viewCount??0;
 const {data:viewRows,error:viewRowsError}=await sb.from('article_views').select('article_id,viewed_on').order('viewed_on',{ascending:false}).limit(10000);
 if(viewRowsError)throw viewRowsError;
 const {data:viewArticles,error:viewArticlesError}=await sb.from('articles').select('id,headline,published_at').eq('status','published').order('published_at',{ascending:false}).limit(1000);
 if(viewArticlesError)throw viewArticlesError;
 const viewTotals={};(viewRows||[]).forEach(v=>{viewTotals[v.article_id]=(viewTotals[v.article_id]||0)+1});
 const titles=new Map((viewArticles||[]).map(a=>[a.id,a.headline]));
 const topViews=Object.entries(viewTotals).sort((a,b)=>b[1]-a[1]).slice(0,5);
 $('topReadStories').innerHTML=topViews.length?topViews.map(([id,n],i)=>'<div class="barRow"><span>'+(i+1)+'.</span><div>'+esc(titles.get(id)||'Article no longer published')+'</div><b>'+n+'</b></div>').join(''):'<p class="meta">No reader views recorded yet.</p>';
 const now=new Date(),sevenAgo=new Date(now);sevenAgo.setDate(now.getDate()-7);const thirtyAgo=new Date(now);thirtyAgo.setDate(now.getDate()-30);
 const viewStats={};(viewRows||[]).forEach(v=>{const x=viewStats[v.article_id]||(viewStats[v.article_id]={total:0,last7:0,last30:0});x.total++;const d=new Date(v.viewed_on+'T00:00:00Z');if(d>=sevenAgo)x.last7++;if(d>=thirtyAgo)x.last30++});
 const ranked=(viewArticles||[]).map(a=>({id:a.id,headline:a.headline,...(viewStats[a.id]||{total:0,last7:0,last30:0})})).sort((a,b)=>b.total-a.total||a.headline.localeCompare(b.headline));
 $('articleViewsTable').innerHTML=ranked.length?'<div class="tableScroll"><table class="viewsTable"><thead><tr><th>Article</th><th>All-time</th><th>7 days</th><th>30 days</th></tr></thead><tbody>'+ranked.map(a=>'<tr><td>'+esc(a.headline)+'</td><td><b>'+a.total+'</b></td><td>'+a.last7+'</td><td>'+a.last30+'</td></tr>').join('')+'</tbody></table></div>':'<p class="meta">No published articles to report yet.</p>';
 const {data:countryRows,error:countryError}=await sb.rpc('editor_country_view_analytics');
 if(countryError)throw countryError;
 $('countryViewsTable').innerHTML=countryRows?.length?'<div class="tableScroll"><table class="viewsTable"><thead><tr><th>Country code</th><th>All-time</th><th>7 days</th><th>30 days</th></tr></thead><tbody>'+countryRows.map(r=>'<tr><td><b>'+esc(r.country_code)+'</b></td><td>'+r.all_time+'</td><td>'+r.last_7_days+'</td><td>'+r.last_30_days+'</td></tr>').join('')+'</tbody></table></div>':'<p class="meta">No readers have voluntarily selected a country yet.</p>';


 const ids=[['statPublished','published'],['statDrafts','draft'],['statScheduled','scheduled']];
 const counts=await Promise.all(ids.map(async([id,state])=>{
  const {count,error}=await sb.from('articles').select('id',{count:'exact',head:true}).eq('status',state);
  if(error)throw error;$(id).textContent=count??0;
 }));
 const trendStart=new Date();trendStart.setDate(trendStart.getDate()-6);trendStart.setHours(0,0,0,0);
 const trendDays=Array.from({length:7},(_,i)=>{const d=new Date(trendStart);d.setDate(d.getDate()+i);return {key:d.toISOString().slice(0,10),label:d.toLocaleDateString('en-NG',{timeZone:'Africa/Lagos',weekday:'short',day:'numeric'})}});
 const {data:trendRows,error:trendError}=await sb.from('article_views').select('viewed_on').gte('viewed_on',trendStart.toISOString().slice(0,10)).order('viewed_on',{ascending:true}).limit(10000);
 if(trendError)throw trendError;
 const trendCounts={};(trendRows||[]).forEach(v=>{trendCounts[v.viewed_on]=(trendCounts[v.viewed_on]||0)+1});
 const trendMax=Math.max(1,...trendDays.map(d=>trendCounts[d.key]||0));
 $('viewsTrendChart').innerHTML=trendDays.map(d=>'<div class="barRow"><span>'+d.label+'</span><div class="barTrack"><div class="barFill" style="width:'+((trendCounts[d.key]||0)/trendMax*100)+'%"></div></div><b>'+(trendCounts[d.key]||0)+'</b></div>').join('');
 const {count:breaking,error:breakingError}=await sb.from('articles').select('id',{count:'exact',head:true}).eq('status','published').eq('is_breaking',true);
 if(breakingError)throw breakingError;$('statBreaking').textContent=breaking??0;
 const since=new Date();since.setDate(since.getDate()-6);since.setHours(0,0,0,0);
 const {data,error}=await sb.from('articles').select('category,published_at').eq('status','published').gte('published_at',since.toISOString()).order('published_at',{ascending:true}).limit(1000);
 if(error)throw error;
 const days=Array.from({length:7},(_,i)=>{const d=new Date(since);d.setDate(d.getDate()+i);return d});
 const daily=days.map(d=>({label:d.toLocaleDateString(undefined,{weekday:'short'}),key:d.toISOString().slice(0,10),count:0}));
 (data||[]).forEach(a=>{const key=String(a.published_at||'').slice(0,10),day=daily.find(x=>x.key===key);if(day)day.count++});
 const max=Math.max(1,...daily.map(d=>d.count));
 $('weeklyChart').innerHTML=daily.map(d=>'<div class="barRow"><span>'+d.label+'</span><div class="barTrack"><div class="barFill" style="width:'+(d.count/max*100)+'%"></div></div><b>'+d.count+'</b></div>').join('');
 const {data:cats,error:catError}=await sb.from('articles').select('category').eq('status','published').order('published_at',{ascending:false}).limit(1000);
 if(catError)throw catError;
 const totals={};(cats||[]).forEach(a=>{const key=a.category||'Other';totals[key]=(totals[key]||0)+1});
 const sorted=Object.entries(totals).sort((a,b)=>b[1]-a[1]).slice(0,8),maxCat=Math.max(1,...sorted.map(x=>x[1]));
 $('categoryChart').innerHTML=sorted.length?sorted.map(([name,n])=>'<div class="barRow"><span>'+esc(name)+'</span><div class="barTrack"><div class="barFill" style="width:'+(n/maxCat*100)+'%"></div></div><b>'+n+'</b></div>').join(''):'<p class="meta">No published articles yet.</p>';
 $('analyticsNote').textContent='Status totals and reader-view total are exact counts. Publishing charts use up to 1,000 published articles. Article ranking uses up to 10,000 daily-unique view records; the headline total is an exact database count. Browser IDs are estimates, not verified people.';
}
$('refreshAnalytics').onclick=()=>loadAnalytics().catch(e=>status('Analytics error: '+e.message));
async function loadNewsletter(){const {data,error}=await sb.from('newsletter_signups').select('id,email,status,consent,consent_at,created_at').order('created_at',{ascending:false}).limit(2000);if(error)throw error;const rows=data||[];$('newsletterCount').textContent=rows.length+' sign-ups loaded'+(rows.length===2000?' · showing latest 2,000':'');$('newsletterList').innerHTML=rows.length?rows.map(r=>'<div class="moderationItem"><b>'+esc(r.email)+'</b><small>'+esc(r.status)+' · consent '+(r.consent?'yes':'not recorded')+' · '+new Date(r.consent_at||r.created_at).toLocaleString()+'</small><div class="buttons"><button type="button" class="secondary" data-newsletter-delete="'+r.id+'">Delete</button></div></div>').join(''):'<p class="meta">No newsletter sign-ups yet.</p>';window.newsletterRows=rows}
$('refreshNewsletter').onclick=()=>loadNewsletter().catch(e=>status('Newsletter error: '+e.message));
$('exportNewsletter').onclick=()=>{const rows=window.newsletterRows||[];if(!rows.length){status('There are no newsletter sign-ups to export.');return}const csv=['email,status,consent,consent_at,created_at',...rows.map(r=>[r.email,r.status,r.consent,r.consent_at,r.created_at].map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(','))].join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='maikano-news-newsletter-signups.csv';a.click();URL.revokeObjectURL(url);status('Newsletter sign-up CSV exported.')};
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-newsletter-delete]');if(!b||!sb)return;
 if(!confirm('Permanently delete this newsletter sign-up?'))return;
 const {error}=await sb.from('newsletter_signups').delete().eq('id',b.dataset.newsletterDelete);
 if(error){status('Could not delete sign-up: '+error.message);return}
 status('Newsletter sign-up deleted.');await loadNewsletter();
});

async function loadCampaignAudience(){
 const out=$('campaignAudience'),button=$('refreshCampaignAudience');
 if(!sb){out.textContent='Please sign in again as an editor.';return}
 out.textContent='Checking eligible recipients…';
 button.disabled=true;button.textContent='Checking…';
 try{
  const {data,error}=await sb.functions.invoke('newsletter-admin',{body:{action:'audience'}});
  if(error)throw error;
  if(data?.error)throw new Error(data.error);
  const count=Number(data?.eligible_recipients);
  if(!Number.isFinite(count))throw new Error('The server returned an unexpected audience count.');
  out.textContent=count+' eligible recipients · active, consented and confirmed email addresses only.';
 }catch(e){
  out.textContent='Could not check audience: '+(e?.message||'Unknown error')+'. Check your editor sign-in and try again.';
  throw e;
 }finally{
  button.disabled=false;button.textContent='Refresh audience count';
 }
}
$('refreshCampaignAudience').onclick=()=>loadCampaignAudience().catch(e=>console.warn('Audience count check failed:',e));
async function loadDeliveryQueueStatus(){
 $('deliveryQueueStatus').textContent='Checking private delivery queue…';
 const {data,error}=await sb.functions.invoke('newsletter-admin',{body:{action:'queue_status'}});
 if(error)throw error;if(data?.error)throw new Error(data.error);
 const c=data.counts||{};
 $('deliveryQueueStatus').textContent='Queued: '+(c.queued??0)+' · Sending: '+(c.sending??0)+' · Sent: '+(c.sent??0)+' · Failed: '+(c.failed??0)+' · Skipped: '+(c.skipped??0)+'. Delivery is disabled.';
}
$('refreshDeliveryQueue').onclick=()=>loadDeliveryQueueStatus().catch(e=>{$('deliveryQueueStatus').textContent='Queue check failed: '+e.message});
$('previewQueuePreparation').onclick=async()=>{
 const out=$('queuePreparationPreview');out.textContent='Checking campaign and recipient safeguards…';
 const campaignId=$('campaignId')?.value?.trim();
 if(!campaignId){out.textContent='Save a campaign draft first, then preview it.';return}
 const {data,error}=await sb.functions.invoke('newsletter-admin',{body:{action:'queue_preview',campaign_id:campaignId}});
 if(error||data?.error){out.textContent='Preview failed: '+(data?.error||error.message);return}
 const b=data.blockers||[];
 out.textContent='Preview only · '+data.eligible_recipients+' eligible recipients · '+data.missing_unsubscribe_tokens+' missing unsubscribe tokens · sender configured: '+(data.sender_configured?'yes':'no')+'. No queue rows created; no email sent. Blockers: '+b.join(' ');
};


async function checkCampaignReadiness(){
 $('campaignReadiness').textContent='Checking server configuration…';
 const {data,error}=await sb.functions.invoke('newsletter-admin',{body:{action:'readiness'}});
 if(error)throw error;if(data?.error)throw new Error(data.error);
 let unsubscribe={eligible_recipients:0,missing_unsubscribe_tokens:null,ready:false};
 try{
  const check=await sb.functions.invoke('newsletter-admin',{body:{action:'unsubscribe_readiness'}});
  if(check.error)throw check.error;
  if(check.data?.error)throw new Error(check.data.error);
  unsubscribe=check.data;
 }catch(e){console.warn('Unsubscribe readiness check failed',e)}
 const items=[
  ['Sender API key',data.resend_configured],
  ['Sender address configured',data.sender_configured],
  ['Eligible confirmed subscribers',data.eligible_recipients>0],
  ['Unsubscribe token records present',unsubscribe.missing_unsubscribe_tokens===0&&unsubscribe.eligible_recipients>0],
  ['Delivery mode',false]
 ];
 $('campaignReadiness').replaceChildren();
 items.forEach(([label,ok])=>{const p=document.createElement('p');p.textContent=(ok?'✓ ':'• ')+label+(label==='Eligible confirmed subscribers'?' ('+data.eligible_recipients+')':'');p.style.color=ok?'#187443':'#a15b00';$('campaignReadiness').appendChild(p)});
 const note=document.createElement('p');note.textContent='Sending remains disabled. Before any future campaign, the server must issue a fresh unique unsubscribe token per recipient and include that recipient’s unsubscribe link. Existing stored token hashes cannot be turned back into links. '+(unsubscribe.missing_unsubscribe_tokens===null?'Unsubscribe check could not be completed.':unsubscribe.missing_unsubscribe_tokens+' eligible address(es) are missing a stored unsubscribe token hash.');$('campaignReadiness').appendChild(note);
}
$('checkCampaignReadiness').onclick=()=>checkCampaignReadiness().catch(e=>{$('campaignReadiness').textContent='Readiness check failed: '+e.message});
async function loadCampaigns(){
 const {data,error}=await sb.from('newsletter_campaigns').select('id,subject,preheader,status,recipient_count,failed_count,created_at,updated_at,sent_at').order('updated_at',{ascending:false}).limit(200);
 if(error)throw error;
 const rows=data||[];$('campaignCount').textContent=rows.length+' saved campaigns';
 $('campaignList').innerHTML=rows.length?rows.map(c=>'<div class="moderationItem"><b>'+esc(c.subject)+'</b><small>'+esc(c.status)+' · updated '+new Date(c.updated_at).toLocaleString()+(c.status==='sent'?' · '+c.recipient_count+' recipients':'')+'</small><div class="buttons">'+(c.status==='draft'||c.status==='failed'?'<button type="button" class="secondary" data-campaign-edit="'+c.id+'">Edit</button><button type="button" class="secondary" data-campaign-delete="'+c.id+'">Delete</button>':'')+'</div></div>').join(''):'<p class="meta">No campaigns yet. Create your first draft above.</p>';
}
function readCampaignTemplate(){
 const url=id=>{const v=$(id).value.trim();if(!v)return '';try{const u=new URL(v);return u.protocol==='https:'?u.href:''}catch{return ''}};
 return {logo_url:url('campaignLogo'),hero_image_url:url('campaignHeroImage'),stories:[1,2,3].map(n=>({title:$('campaignStory'+n+'Title').value.trim(),url:url('campaignStory'+n+'Url')})).filter(s=>s.title&&s.url)};
}
function resetCampaign(){ $('campaignId').value='';$('campaignSubject').value='';$('campaignPreheader').value='';$('campaignBody').value='';['campaignLogo','campaignHeroImage','campaignStory1Title','campaignStory1Url','campaignStory2Title','campaignStory2Url','campaignStory3Title','campaignStory3Url'].forEach(id=>$(id).value='');$('campaignPreview').hidden=true;$('saveCampaign').textContent='Save draft';}
$('newCampaign').addEventListener('click',(event)=>{
 event.preventDefault();
 resetCampaign();
 $('campaignPreview').hidden=true;
 $('newCampaignFeedback').textContent='✓ Fresh draft ready. Enter an email subject and newsletter content below, then tap Save draft.';
 $('campaignSubject').focus({preventScroll:true});
 $('campaignSubject').scrollIntoView({behavior:'smooth',block:'center'});
});
$('clearCampaign').onclick=resetCampaign;
$('campaignForm').addEventListener('submit',async e=>{
 e.preventDefault();if(!sb)return;
 const subject=$('campaignSubject').value.trim(),preheader=$('campaignPreheader').value.trim(),body=$('campaignBody').value.trim();
 if(subject.length<3||body.length<10){status('Add a subject and at least 10 characters of content.');return}
 const id=$('campaignId').value;
 const template=readCampaignTemplate();const payload={subject,preheader,body,template,status:'draft',updated_at:new Date().toISOString()};
 const result=id
  ?await sb.from('newsletter_campaigns').update(payload).eq('id',id).eq('status','draft').select('id').single()
  :await sb.from('newsletter_campaigns').insert({...payload,created_by:(await sb.auth.getUser()).data.user?.id}).select('id').single();
 if(result.error){status('Could not save campaign: '+result.error.message);return}
 $('campaignId').value=result.data.id;
 $('saveCampaign').textContent='Update draft';
 $('newCampaignFeedback').textContent='✓ Draft saved. Your subject and content remain in the form; you can preview or continue editing.';
 status('Campaign draft saved. No email has been sent.');await loadCampaigns();
});
$('testCampaign').onclick=async()=>{
 const campaignId=$('campaignId').value;
 if(!campaignId){status('Save the campaign, then reopen it from Saved campaigns before sending a test.');return}
 if(!confirm('Send a test email for this saved draft only to the verified email address of the signed-in editor account?'))return;
 $('testCampaign').disabled=true;status('Sending test email to the signed-in editor account…');
 try{const {data,error}=await sb.functions.invoke('newsletter-admin',{body:{action:'test_send',campaign_id:campaignId}});
  if(error)throw error;if(data?.error)throw new Error(data.error);
  status('Test email accepted for '+data.recipient+'. Check that editor inbox. No subscribers were emailed.');
 }catch(e){status('Test email failed: '+e.message)}finally{$('testCampaign').disabled=false}
};
$('previewCampaign').onclick=()=>{
 const box=$('campaignPreview');box.hidden=false;box.replaceChildren();
 const t=readCampaignTemplate();
 const card=document.createElement('div');
 card.style.cssText='max-width:640px;margin:18px auto;background:#fff;color:#202124;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.08)';
 const mast=document.createElement('div');mast.style.cssText='background:#151515;padding:22px 26px;border-bottom:5px solid #b5121b;display:flex;align-items:center;justify-content:space-between;gap:12px';
 const brand=document.createElement('div');brand.textContent='MAIKANO NEWS';brand.style.cssText='font-size:18px;letter-spacing:3px;font-weight:800;color:#fff';
 const edition=document.createElement('div');edition.textContent='GLOBAL NEWS BRIEFING';edition.style.cssText='font-size:10px;letter-spacing:1.5px;color:#ddd;text-align:right';
 mast.append(brand,edition);card.appendChild(mast);
 const inner=document.createElement('div');inner.style.cssText='padding:28px 26px';
 const addText=(tag,value,css,parent=inner)=>{const el=document.createElement(tag);el.textContent=value;if(css)el.style.cssText=css;parent.appendChild(el);return el};
 if(t.logo_url){const img=document.createElement('img');img.src=t.logo_url;img.alt='MAIKANO NEWS logo';img.style.cssText='max-width:170px;max-height:58px;object-fit:contain;margin-bottom:16px';inner.appendChild(img)}
 addText('p','YOUR NEWSLETTER UPDATE','font-size:11px;font-weight:700;letter-spacing:2px;color:#b5121b;margin:0 0 10px');
 addText('h1',$('campaignSubject').value.trim()||'Newsletter subject','font-size:30px;line-height:1.18;margin:0 0 14px;color:#171717');
 const preheader=$('campaignPreheader').value.trim();if(preheader)addText('p',preheader,'font-size:16px;line-height:1.55;color:#666;margin:0 0 22px');
 if(t.hero_image_url){const img=document.createElement('img');img.src=t.hero_image_url;img.alt='Newsletter main image';img.style.cssText='display:block;width:100%;height:auto;max-height:300px;object-fit:cover;border-radius:5px;margin:18px 0 24px';inner.appendChild(img)}
 const body=addText('div',$('campaignBody').value,'white-space:pre-wrap;line-height:1.8;font-size:15px;color:#333');
 body.style.margin='20px 0 26px';
 if(t.stories.length){addText('h2','TOP STORIES','font-size:13px;letter-spacing:1.8px;border-top:1px solid #ddd;padding-top:20px;margin:22px 0 8px');t.stories.forEach(s=>{const a=document.createElement('a');a.textContent=s.title+'  →';a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';a.style.cssText='display:block;padding:15px 0;border-bottom:1px solid #e5e5e5;color:#a20f18;text-decoration:none;font-size:16px;font-weight:700';inner.appendChild(a)})}
 card.appendChild(inner);
 const foot=document.createElement('div');foot.style.cssText='background:#f4f4f4;padding:20px 26px;border-top:1px solid #e5e5e5';
 const note=document.createElement('p');note.textContent='You are receiving this email because you confirmed a MAIKANO NEWS newsletter subscription. An unsubscribe link will be included in any future delivered campaign.';note.style.cssText='font-size:12px;line-height:1.6;color:#666;margin:0';
 const brandFoot=document.createElement('p');brandFoot.textContent='MAIKANO NEWS · INDEPENDENT GLOBAL COVERAGE';brandFoot.style.cssText='font-size:10px;letter-spacing:1px;color:#888;margin:14px 0 0;font-weight:bold';
 foot.append(note,brandFoot);card.appendChild(foot);box.appendChild(card);
};
document.addEventListener('click',async e=>{
 const edit=e.target.closest('[data-campaign-edit]'),del=e.target.closest('[data-campaign-delete]');
 if(edit&&sb){const {data,error}=await sb.from('newsletter_campaigns').select('id,subject,preheader,body,template,status').eq('id',edit.dataset.campaignEdit).single();if(error){status(error.message);return}if(data.status!=='draft'&&data.status!=='failed'){status('Only draft or failed campaigns can be edited.');return}$('campaignId').value=data.id;$('campaignSubject').value=data.subject;$('campaignPreheader').value=data.preheader||'';$('campaignBody').value=data.body;const t=data.template||{};$('campaignLogo').value=t.logo_url||'';$('campaignHeroImage').value=t.hero_image_url||'';(t.stories||[]).forEach((s,i)=>{const n=i+1;if(n<=3){$('campaignStory'+n+'Title').value=s.title||'';$('campaignStory'+n+'Url').value=s.url||''}});$('saveCampaign').textContent='Update draft';$('campaignPreview').hidden=true;window.scrollTo({top:$('campaignPanel').offsetTop,behavior:'smooth'});}
 if(del&&sb&&confirm('Delete this campaign draft permanently?')){const {error}=await sb.from('newsletter_campaigns').delete().eq('id',del.dataset.campaignDelete).eq('status','draft');if(error){status('Could not delete campaign: '+error.message);return}status('Campaign draft deleted.');await loadCampaigns();}
});
async function loadComments(){
 const {data,error}=await sb.from('article_comments').select('id,article_id,author_name,body,status,created_at,articles(headline)').order('created_at',{ascending:false}).limit(200);
 if(error)throw error;
 $('commentModerationList').innerHTML=data?.length?data.map(c=>'<div class="moderationItem"><b>'+esc(c.author_name)+'</b><small>'+esc(c.articles?.headline||'Article removed')+' · '+esc(c.status)+' · '+new Date(c.created_at).toLocaleString()+'</small><p>'+esc(c.body)+'</p><div class="buttons">'+(c.status!=='approved'?'<button type="button" class="secondary" data-comment-approve="'+c.id+'">Approve</button>':'')+(c.status!=='rejected'?'<button type="button" class="secondary" data-comment-reject="'+c.id+'">Reject</button>':'')+'<button type="button" class="secondary" data-comment-delete="'+c.id+'">Delete</button></div></div>').join(''):'<p class="meta">No comments have been submitted yet.</p>';
}
$('refreshComments').onclick=()=>loadComments().catch(e=>status('Comments error: '+e.message));
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-comment-approve],[data-comment-reject],[data-comment-delete]');if(!b||!sb)return;
 const id=b.dataset.commentApprove||b.dataset.commentReject||b.dataset.commentDelete;
 if(b.dataset.commentDelete&&!confirm('Delete this comment permanently?'))return;
 let query;
 if(b.dataset.commentApprove)query=sb.from('article_comments').update({status:'approved'}).eq('id',id);
 else if(b.dataset.commentReject)query=sb.from('article_comments').update({status:'rejected'}).eq('id',id);
 else query=sb.from('article_comments').delete().eq('id',id);
 const {error}=await query;if(error){status('Comment moderation failed: '+error.message);return}
 status(b.dataset.commentApprove?'Comment approved.':b.dataset.commentReject?'Comment rejected.':'Comment deleted.');
 await loadComments();
});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-newsletter-delete]');if(!b||!sb)return;if(!confirm('Delete this email address from the newsletter list?'))return;const {error}=await sb.from('newsletter_signups').delete().eq('id',b.dataset.newsletterDelete);if(error){status('Could not delete sign-up: '+error.message);return}status('Newsletter sign-up deleted.');await loadNewsletter().catch(err=>status('Newsletter error: '+err.message))});
$('closeRevisionHistory').onclick=()=>{$('revisionHistoryPanel').hidden=true;$('revisionHistoryContent').innerHTML=''};
async function list(){
 const {data,error}=await sb.from('articles').select('id,headline,category,country,author,status,review_status,is_breaking,created_at,scheduled_at').order('created_at',{ascending:false}).limit(500);
 if(error){status(error.message);return}
 articleCache=data||[];renderArticleList();
}
['articleSearch','filterCategory','filterStatus','filterCountry'].forEach(id=>$(id).addEventListener('input',renderArticleList));
$('refreshArticles').onclick=list;
async function loadArticleHistory(articleId){
 const panel=$('revisionHistoryPanel'),content=$('revisionHistoryContent');
 panel.hidden=false;content.innerHTML='<p class="meta">Loading revision history…</p>';
 panel.scrollIntoView({behavior:'smooth',block:'start'});
 const {data,error}=await sb.from('article_revisions').select('id,editor_id,action,old_data,new_data,changed_at').eq('article_id',articleId).order('changed_at',{ascending:false}).limit(100);
 if(error){content.innerHTML='<p class="meta">Could not load history: '+esc(error.message)+'</p>';return}
 const fields=['headline','category','country','summary','body','author','source_url','image_url','status','is_breaking','scheduled_at','review_status','review_note'];
 const label=k=>({source_url:'Source URL',image_url:'Image URL',is_breaking:'Breaking news',scheduled_at:'Scheduled time'}[k]||k.replace(/_/g,' ').replace(/\\b\\w/g,c=>c.toUpperCase()));
 const value=v=>v===null||v===undefined?'—':typeof v==='object'?JSON.stringify(v):String(v);
 content.innerHTML=data.length?data.map(r=>{
  const changes=fields.filter(k=>JSON.stringify(r.old_data?.[k]??null)!==JSON.stringify(r.new_data?.[k]??null));
  const details=changes.map(k=>'<div class="item"><b>'+esc(label(k))+'</b><small>Before: '+esc(value(r.old_data?.[k]))+'</small><small>After: '+esc(value(r.new_data?.[k]))+'</small></div>').join('');
  const restoreButton=r.action==='UPDATE'&&r.old_data?'<div class="buttons"><button type="button" class="secondary" data-restore-revision="'+r.id+'" data-restore-article="'+articleId+'">Restore this version</button></div>':'';
  return '<article class="moderationItem"><b>'+esc(r.action==='INSERT'?'Article created':r.action==='DELETE'?'Article deleted':'Article updated')+'</b><small>'+esc(new Date(r.changed_at).toLocaleString('en-NG',{timeZone:'Africa/Lagos'}))+' · Editor ID: '+esc(r.editor_id?String(r.editor_id).slice(0,8):'System / scheduled task')+'</small>'+(details||'<p class="meta">No tracked editorial fields changed.</p>')+restoreButton+'</article>';
 }).join(''):'<p class="meta">No revisions recorded yet. New changes will appear here automatically.</p>';
}
async function restoreArticleRevision(revisionId,articleId){
 if(!confirm('Restore this older version? The current article will be replaced, and this restoration will itself be recorded in History.'))return;
 const {data:revision,error:revisionError}=await sb.from('article_revisions').select('old_data,action').eq('id',revisionId).eq('article_id',articleId).single();
 if(revisionError||!revision||revision.action!=='UPDATE'||!revision.old_data){status('This revision cannot be restored.');return}
 const snapshot=revision.old_data;
 const allowed=['slug','headline','category','country','summary','body','author','source_url','image_url','status','published_at','is_breaking','scheduled_at'];
 const row={updated_at:new Date().toISOString()};
 allowed.forEach(key=>{if(Object.prototype.hasOwnProperty.call(snapshot,key))row[key]=snapshot[key]});
 if(!row.headline||!row.summary||!row.body){status('Restore stopped: the saved revision is incomplete.');return}
 const {error}=await sb.from('articles').update(row).eq('id',articleId).select('id').single();
 if(error){status('Restore failed: '+error.message);return}
 status('Previous version restored. A new revision has been recorded.');
 await Promise.all([list(),loadAnalytics().catch(err=>status('Analytics error: '+err.message))]);
 await loadArticleHistory(articleId);
}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-edit],[data-delete],[data-history],[data-restore-revision]');if(!b||!sb)return;if(b.dataset.restoreRevision){await restoreArticleRevision(b.dataset.restoreRevision,b.dataset.restoreArticle);return}if(b.dataset.history){await loadArticleHistory(b.dataset.history);return}if(b.dataset.edit){const {data,error}=await sb.from('articles').select('*').eq('id',b.dataset.edit).single();if(error){status(error.message);return}for(const [k,v] of Object.entries({articleId:data.id,slug:data.slug,originalStatus:data.status,originalPublishedAt:data.published_at||'',reviewStatus:data.review_status||'draft',scheduledAt:data.scheduled_at?(()=>{const d=new Date(data.scheduled_at),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes())})():'',headline:data.headline,category:data.category,country:data.country,summary:data.summary,body:data.body,author:data.author,source:data.source_url,image:data.image_url,breakingFlag:data.is_breaking}))$(k).value=v||'';$('reviewStatusLabel').textContent=(data.review_status||'draft').toUpperCase();$('submitReview').textContent=data.review_status==='rejected'?'Resubmit for review':'Submit for review';$('reviewNote').value=data.review_note||'';$('reviewNotePanel').hidden=!data.review_note;$('unpublish').hidden=data.status!=='published';$('cancelSchedule').hidden=data.status!=='scheduled';$('publish').textContent=data.status==='published'?'Save & publish changes':'Publish article';$('imagePreview').innerHTML='';if(data.image_url){const img=document.createElement('img');img.src=data.image_url;img.alt='Current article image';img.style.cssText='max-width:220px;max-height:140px;object-fit:cover;border-radius:4px';$('imagePreview').appendChild(img)}window.scrollTo({top:0,behavior:'smooth'})}if(b.dataset.delete&&confirm('Delete permanently?')){const {error}=await sb.from('articles').delete().eq('id',b.dataset.delete);status(error?error.message:'Article deleted.');await Promise.all([list(),loadAnalytics().catch(e=>status('Analytics error: '+e.message))])}});init();