import { createClient } from "npm:@supabase/supabase-js@2";
const SITE="https://africantechnology5-tech.github.io/maikano-news/";
const ORIGIN="https://africantechnology5-tech.github.io";
const admin=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false}});
const cors={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join("");
async function hash(v:string){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v))),b=>b.toString(16).padStart(2,"0")).join("")}
async function mail(to:string,subject:string,html:string){
 const key=Deno.env.get("RESEND_API_KEY"),from=Deno.env.get("NEWSLETTER_FROM_EMAIL");
 if(!key||!from)throw new Error("Email provider not configured");
 const r=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({from,to:[to],subject,html})});
 if(!r.ok){console.error("Resend error",r.status,(await r.text()).slice(0,200));throw new Error("Email delivery failed")}
}
async function limit(req:Request){
 const ip=req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"unknown";
 const key=await hash(ip+"|"+(Deno.env.get("RATE_LIMIT_SALT")||"mn-rate-limit"));
 const now=new Date();
 const {data,error}=await admin.from("newsletter_request_limits").select("window_started_at,request_count").eq("key_hash",key).maybeSingle();
 if(error)throw error;
 if(!data||now.getTime()-new Date(data.window_started_at).getTime()>3600000){
  const {error:e}=await admin.from("newsletter_request_limits").upsert({key_hash:key,window_started_at:now.toISOString(),request_count:1});if(e)throw e;return true;
 }
 if(data.request_count>=8)return false;
 const {error:e}=await admin.from("newsletter_request_limits").update({request_count:data.request_count+1}).eq("key_hash",key);if(e)throw e;return true;
}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.headers.get("origin")!==ORIGIN)return reply({error:"Origin not allowed"},403);
 if(req.method!=="POST")return reply({error:"Method not allowed"},405);
 try{
  if(!await limit(req))return reply({error:"Too many requests. Try again later."},429);
  const p=await req.json(),action=String(p.action||"");
  if(action==="subscribe"){
   const email=String(p.email||"").trim().toLowerCase();
   if(email.length<6||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||p.consent!==true)return reply({error:"Enter a valid email and give consent."},400);
   if(!Deno.env.get("RESEND_API_KEY")||!Deno.env.get("NEWSLETTER_FROM_EMAIL"))return reply({error:"Email confirmation is not configured yet."},503);
   const {data:old,error:lookup}=await admin.from("newsletter_signups").select("id,status").eq("email",email).maybeSingle();if(lookup)throw lookup;
   if(old?.status==="active")return reply({ok:true,message:"If this address can be subscribed, a confirmation email will arrive shortly."});
   const confirmToken=token(),unsubToken=token(),now=new Date().toISOString();
   const row={email,status:"pending",consent:true,consent_at:now,confirmation_token_hash:await hash(confirmToken),confirmation_expires_at:new Date(Date.now()+86400000).toISOString(),unsubscribe_token_hash:await hash(unsubToken),unsubscribed_at:null};
   const saved=old?await admin.from("newsletter_signups").update(row).eq("id",old.id):await admin.from("newsletter_signups").insert(row);
   if(saved.error)throw saved.error;
   const url=SITE+"newsletter-action.html?action=confirm&token="+confirmToken;
   await mail(email,"Confirm your MAIKANO NEWS subscription",'<div style="font-family:Arial;line-height:1.6"><h2>Confirm your subscription</h2><p>Someone entered this address to receive MAIKANO NEWS updates.</p><p><a href="'+url+'">Confirm subscription</a></p><p>This link expires in 24 hours. Ignore this message if you did not request it.</p></div>');
   return reply({ok:true,message:"Check your inbox for a confirmation link."});
  }
  if(action==="confirm"||action==="unsubscribe"){
   const raw=String(p.token||"");if(!/^[a-f0-9]{64}$/.test(raw))return reply({error:"This link is invalid or expired."},400);
   const col=action==="confirm"?"confirmation_token_hash":"unsubscribe_token_hash";
   const {data:row,error}=await admin.from("newsletter_signups").select("id,email,status,confirmation_expires_at").eq(col,await hash(raw)).maybeSingle();
   if(error)throw error;if(!row)return reply({error:"This link is invalid, expired, or already used."},404);
   if(action==="confirm"){
    if(!row.confirmation_expires_at||new Date(row.confirmation_expires_at).getTime()<Date.now())return reply({error:"Confirmation link expired. Please subscribe again."},410);
    const {error:e}=await admin.from("newsletter_signups").update({status:"active",confirmed_at:new Date().toISOString(),confirmation_token_hash:null,confirmation_expires_at:null}).eq("id",row.id);if(e)throw e;
    const rawUnsub=token();const {error:u}=await admin.from("newsletter_signups").update({unsubscribe_token_hash:await hash(rawUnsub)}).eq("id",row.id);if(u)throw u;
    const unsubUrl=SITE+"newsletter-action.html?action=unsubscribe&token="+rawUnsub;
    try{await mail(row.email,"You are subscribed to MAIKANO NEWS",'<div style="font-family:Arial;line-height:1.6"><h2>Subscription confirmed</h2><p>You will receive MAIKANO NEWS briefings when our newsletter launches.</p><p><a href="'+unsubUrl+'">Unsubscribe at any time</a>.</p></div>')}catch(e){console.error("Welcome email could not be sent",e)}
    return reply({ok:true,message:"Your email is confirmed. You are now subscribed."});
   }
   const {error:e}=await admin.from("newsletter_signups").update({status:"unsubscribed",unsubscribed_at:new Date().toISOString(),unsubscribe_token_hash:null,confirmation_token_hash:null,confirmation_expires_at:null}).eq("id",row.id);if(e)throw e;
   return reply({ok:true,message:"You have been unsubscribed successfully."});
  }
  return reply({error:"Unknown action."},400);
 }catch(e){console.error("Newsletter operation failed:",e instanceof Error?e.message:"unknown");return reply({error:"The request could not be completed. Try again later."},500)}
});