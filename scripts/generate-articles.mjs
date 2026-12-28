import fs from 'node:fs/promises';
import path from 'node:path';

const root=process.cwd();
const config=await fs.readFile(path.join(root,'supabase-config.js'),'utf8');
const url=config.match(/MAIKANO_SUPABASE_URL\s*=\s*['"]([^'"]+)/)?.[1];
const key=config.match(/MAIKANO_SUPABASE_ANON_KEY\s*=\s*['"]([^'"]+)/)?.[1];
if(!url||!key) throw new Error('Supabase public URL/key not found in supabase-config.js');

const endpoint=new URL('/rest/v1/articles',url);
endpoint.search=new URLSearchParams({
  select:'slug,title,summary,content,source_url,cover_image,published_at,category:categories(name),author:authors(name),publisher:publishers(name),article_media(media_url,media_type,position)',
  status:'eq.published',order:'published_at.desc',limit:'500'
}).toString();
const response=await fetch(endpoint,{headers:{apikey:key,Authorization:'Bearer '+key}});
if(!response.ok) throw new Error('Supabase article fetch failed: '+response.status+' '+(await response.text()).slice(0,500));
const rawArticles=await response.json();
const articles=rawArticles.map(a=>{
  const media=(a.article_media||[]).filter(m=>m.media_type==='image').sort((x,y)=>(x.position||0)-(y.position||0))[0];
  return {...a,headline:a.title,category:a.category?.name||'World',country:'',summary:a.summary||'',body:a.content||'',author:a.author?.name||a.publisher?.name||'BREAKING NEWS Desk',image_url:a.cover_image||media?.media_url||''};
});
const base='https://breaking-news-git-main-africantechnology5-2999.vercel.app/';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeSlug=value=>String(value||'').trim().toLowerCase().replace(/[^a-z0-9-]+/g,'-').replace(/^-+|-+$/g,'');
const safeHttp=value=>{try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}};
const safeHttps=value=>{const url=safeHttp(value);return url.startsWith('https://')?url:''};
const valid=articles.filter(a=>safeSlug(a.slug)&&a.headline);
await fs.rm(path.join(root,'articles'),{recursive:true,force:true});
const sitemapEntries=[...[base,base+'about.html',base+'editorial-standards.html',base+'contact.html',base+'privacy.html'].map(loc=>({loc})),...valid.map(a=>{const date=a.published_at?new Date(a.published_at):null;return {loc:base+'articles/'+encodeURIComponent(safeSlug(a.slug))+'/',lastmod:date&&!Number.isNaN(date.getTime())?date.toISOString().slice(0,10):''};})];

for(const a of valid){
  const related=valid.filter(b=>b!==a).map(b=>({b,score:(b.country&&a.country&&b.country.toLowerCase()===a.country.toLowerCase()?2:0)+(b.category&&a.category&&b.category.toLowerCase()===a.category.toLowerCase()?1:0)})).filter(x=>x.score>0).sort((x,y)=>y.score-x.score).slice(0,3);
  const relatedHtml=related.length?'<section class="relatedStories"><h2>Related stories</h2>'+related.map(({b})=>'<a href="../'+encodeURIComponent(safeSlug(b.slug))+'/"><span>'+esc(b.category||'News')+'</span><strong>'+esc(b.headline)+'</strong></a>').join('')+'</section>':'';

  const slug=safeSlug(a.slug),canonical=base+'articles/'+encodeURIComponent(slug)+'/';
  const title=esc(a.headline)+' | MAIKANO NEWS';
  const description=esc(String(a.summary||'').replace(/\s+/g,' ').slice(0,160));
  const imageUrl=safeHttps(a.image_url),sourceUrl=safeHttp(a.source_url);
  const imagePreload=imageUrl?'<link rel="preload" as="image" href="'+esc(imageUrl)+'" fetchpriority="high">':'';
  const image=imageUrl?'<meta property="og:image" content="'+esc(imageUrl)+'"><meta property="og:image:alt" content="'+esc(a.headline)+'"><meta name="twitter:image" content="'+esc(imageUrl)+'"><meta name="twitter:image:alt" content="'+esc(a.headline)+'">':'';
  const paragraphs=String(a.body||'').split(/\r?\n\s*\r?\n/).filter(Boolean).map(p=>'<p>'+esc(p).replace(/\r?\n/g,'<br>')+'</p>').join('\n');
  const date=a.published_at?new Date(a.published_at):null;
  const dateText=date&&!Number.isNaN(date.getTime())?date.toISOString():'';
  const dateLabel=dateText?new Date(dateText).toLocaleString('en-GB',{dateStyle:'long',timeStyle:'short',timeZone:'UTC'})+' UTC':'';
  const jsonLd={'@context':'https://schema.org','@type':'NewsArticle',headline:a.headline,description:a.summary||'',datePublished:dateText||undefined,author:{'@type':'Organization',name:a.author||'MAIKANO NEWS'},publisher:{'@type':'Organization',name:'MAIKANO NEWS'},mainEntityOfPage:canonical,image:imageUrl?[imageUrl]:undefined};
  const jsonText=JSON.stringify(jsonLd).replace(/</g,'\\u003c');
  const breadcrumbLd={'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:base},{'@type':'ListItem',position:2,name:a.headline,item:canonical}]};
  const breadcrumbText=JSON.stringify(breadcrumbLd).replace(/</g,'\\u003c');
  const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+'</title><meta name="description" content="'+description+'"><link rel="canonical" href="'+canonical+'"><meta name="robots" content="index,follow"><meta property="og:type" content="article"><meta property="og:site_name" content="MAIKANO NEWS"><meta property="og:title" content="'+title+'"><meta property="og:description" content="'+description+'"><meta property="og:url" content="'+canonical+'">'+imagePreload+image+'<meta name="twitter:card" content="'+(imageUrl?'summary_large_image':'summary')+'"><meta name="twitter:title" content="'+title+'"><meta name="twitter:description" content="'+description+'"><script type="application/ld+json">'+jsonText+'</scr'+'ipt><script type="application/ld+json">'+breadcrumbText+'</scr'+'ipt><link rel="stylesheet" href="../../styles.css"></head><body><div class="top"><div class="wrap"><span>MAIKANO NEWS • ARTICLE</span><span>INDEPENDENT JOURNALISM</span></div></div><header><div class="wrap"><div class="mast"><a class="brand" href="../../index.html">MAIKANO<span> NEWS</span><small>THE WORLD. IN FOCUS.</small></a></div></div></header><main class="wrap" style="max-width:900px;padding-top:32px"><p><a href="../../index.html">← Back to MAIKANO NEWS</a></p><article class="articlePage"><div class="kicker">'+esc(a.category||'News')+(a.country?' • '+esc(a.country):'')+'</div><h1>'+esc(a.headline)+'</h1><p class="meta">'+esc(a.author||'MAIKANO NEWS Desk')+(dateLabel?' · '+esc(dateLabel):'')+'</p>'+(imageUrl?'<img class="articleHeroImage" src="'+esc(imageUrl)+'" alt="'+esc(a.headline)+'" loading="eager" fetchpriority="high" decoding="async">':'')+'<p class="articleSummary">'+esc(a.summary||'')+'</p><div class="articleBody">'+paragraphs+'</div>'+(sourceUrl?'<p class="sourceCredit">Source: <a href="'+esc(sourceUrl)+'" target="_blank" rel="noopener noreferrer">Original reporting / reference</a></p>':'')+relatedHtml+'<p class="meta">Published by MAIKANO NEWS. Contact the newsroom for corrections or clarifications.</p></article></main><footer><div class="wrap foot"><div><strong>MAIKANO<span> NEWS</span></strong><p>Independent Journalism. Global Perspective.</p></div><div class="footlinks"><a href="../../about.html">About</a><a href="../../editorial-standards.html">Editorial Standards</a><a href="../../contact.html">Contact</a><a href="../../privacy.html">Privacy</a></div></div></footer></body></html>';
  const dir=path.join(root,'articles',slug);
  await fs.mkdir(dir,{recursive:true});
  await fs.writeFile(path.join(dir,'index.html'),html);
}
const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+sitemapEntries.map(entry=>'  <url><loc>'+esc(entry.loc)+'</loc>'+(entry.lastmod?'<lastmod>'+esc(entry.lastmod)+'</lastmod>':'')+'</url>').join('\n')+'\n</urlset>\n';
await fs.writeFile(path.join(root,'sitemap.xml'),xml);

const feedItems=valid.map(a=>{
  const slug=safeSlug(a.slug),link=base+'articles/'+encodeURIComponent(slug)+'/';
  const date=a.published_at?new Date(a.published_at):null;
  const pubDate=date&&!Number.isNaN(date.getTime())?'<pubDate>'+esc(date.toUTCString())+'</pubDate>':'';
  const category=a.category?'<category>'+esc(a.category)+'</category>':'';
  const author=a.author?'<author>'+esc(a.author)+'</author>':'';
  return '<item><title>'+esc(a.headline)+'</title><link>'+esc(link)+'</link><guid isPermaLink="true">'+esc(link)+'</guid><description>'+esc(a.summary||'')+'</description>'+pubDate+category+author+'</item>';
}).join('\n');
const rss='<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>MAIKANO NEWS</title><link>'+esc(base)+'</link><description>Published news and analysis from MAIKANO NEWS.</description><language>en</language><lastBuildDate>'+esc(new Date().toUTCString())+'</lastBuildDate>'+feedItems+'</channel></rss>\n';
await fs.writeFile(path.join(root,'feed.xml'),rss);
console.log('Generated '+valid.length+' SEO article pages, sitemap entries and RSS feed.');
