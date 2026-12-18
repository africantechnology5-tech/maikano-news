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
  if(p.action==="send")return reply({error:"Campaign sending is not enabled yet. Configure and verify the sender domain before enabling delivery."},503);
  return reply({error:"Unknown action."},400);
 }catch(e){console.error("Newsletter admin error",e instanceof Error?e.message:"unknown");return reply({error:"The request could not be completed."},500)}
});