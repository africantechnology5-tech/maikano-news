import { createClient } from "npm:@supabase/supabase-js@2";
const ORIGIN="https://africantechnology5-tech.github.io";
const cors={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.headers.get("origin")!==ORIGIN)return reply({error:"Origin not allowed"},403);
 if(req.method!=="POST")return reply({error:"Method not allowed"},405);
 const auth=req.headers.get("authorization")||"";
 const token=auth.replace(/^Bearer\s+/i,"");
 if(!token||token===auth)return reply({error:"Sign in as an editor first."},401);
 try{
  const url=Deno.env.get("SUPABASE_URL")!,anon=Deno.env.get("SUPABASE_ANON_KEY")!,service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const userClient=createClient(url,anon,{global:{headers:{Authorization:auth}},auth:{persistSession:false}});
  const {data:{user},error:userError}=await userClient.auth.getUser(token);
  if(userError||!user)return reply({error:"Your session is invalid or expired."},401);
  if(user.app_metadata?.role!=="editor")return reply({error:"Editor permission required."},403);
  const admin=createClient(url,service,{auth:{persistSession:false}});
  const p=await req.json();
  if(p.action==="audience"){
   const {count,error}=await admin.from("newsletter_signups").select("id",{count:"exact",head:true}).eq("status","active").eq("consent",true).not("confirmed_at","is",null);
   if(error)throw error;
   return reply({ok:true,eligible_recipients:count??0});
  }

  if(p.action==="test_send"){
   if(!user.email||!user.email_confirmed_at)return reply({error:"A verified editor email address is required for test delivery."},400);
   const campaignId=String(p.campaign_id||"");
   if(!/^[0-9a-f-]{36}$/i.test(campaignId))return reply({error:"Select a saved campaign first."},400);
   const {data:campaign,error:campaignError}=await admin.from("newsletter_campaigns").select("id,subject,preheader,body,template,status").eq("id",campaignId).single();
   if(campaignError||!campaign)return reply({error:"Campaign not found."},404);
   if(campaign.status!=="draft")return reply({error:"Only saved draft campaigns can be test-sent."},409);
   const apiKey=Deno.env.get("RESEND_API_KEY"),from=Deno.env.get("NEWSLETTER_FROM_EMAIL");
   if(!apiKey||!from)return reply({error:"Email delivery is not configured. Add the Resend API key and sender address in Supabase Edge Function secrets."},503);
   const {count:recent,error:limitError}=await admin.from("newsletter_test_send_log").select("id",{count:"exact",head:true}).eq("editor_id",user.id).gte("created_at",new Date(Date.now()-60*60*1000).toISOString());
   if(limitError)throw limitError;
   if((recent??0)>=3)return reply({error:"Test email limit reached. Try again after one hour."},429);
   const esc=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
   const safeUrl=(v:unknown)=>{try{const u=new URL(String(v||""));return u.protocol==="https:"?u.href:""}catch{return ""}};
   const t=campaign.template&&typeof campaign.template==="object"?campaign.template:{};
   const logo=safeUrl(t.logo_url),hero=safeUrl(t.hero_image_url);
   const stories=Array.isArray(t.stories)?t.stories.slice(0,3).filter((s:any)=>s&&String(s.title||"").trim()&&safeUrl(s.url)):[];
   const storyHtml=stories.map((s:any)=>'<p style="padding:12px 0;border-top:1px solid #ddd"><a style="color:#b5121b;font-weight:bold" href="'+esc(safeUrl(s.url))+'">'+esc(String(s.title).slice(0,140))+'</a></p>').join("");
   const html='<div style="max-width:620px;margin:auto;padding:24px;background:#fff;color:#202124;font-family:Arial,sans-serif"><p style="font-size:12px;color:#b5121b;font-weight:bold;letter-spacing:2px">MAIKANO NEWS · TEST EMAIL</p>'+(logo?'<img alt="MAIKANO NEWS" style="max-width:180px;max-height:65px" src="'+esc(logo)+'">':'')+'<h1 style="font-size:25px">'+esc(campaign.subject)+'</h1><p style="color:#666">'+esc(campaign.preheader||"")+'</p>'+(hero?'<img alt="" style="width:100%;height:auto" src="'+esc(hero)+'">':'')+'<div style="white-space:pre-wrap;line-height:1.65">'+esc(campaign.body)+'</div>'+storyHtml+'<hr><p style="font-size:12px;color:#666">This is a test preview sent only to the signed-in editor account. It is not a subscriber campaign.</p></div>';
   const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+apiKey,"Content-Type":"application/json","Idempotency-Key":"maikano-test/"+crypto.randomUUID()},body:JSON.stringify({from,to:[user.email],subject:"[TEST] "+campaign.subject,html})});
   const result=await response.json().catch(()=>({}));
   if(!response.ok){console.error("Resend test email failed",response.status);return reply({error:"Email provider rejected the test. Check sender verification and API configuration."},502)}
   const {error:logError}=await admin.from("newsletter_test_send_log").insert({editor_id:user.id,campaign_id:campaign.id});
   if(logError)console.error("Test email audit log failed",logError.message);
   return reply({ok:true,recipient:user.email,email_id:result.id||null,message:"Test email accepted by the email provider."});
  }
  if(p.action==="send")return reply({error:"Campaign sending is not enabled yet. Configure and verify the sender domain before enabling delivery."},503);
  return reply({error:"Unknown action."},400);
 }catch(e){console.error("Newsletter admin error",e instanceof Error?e.message:"unknown");return reply({error:"The request could not be completed."},500)}
});