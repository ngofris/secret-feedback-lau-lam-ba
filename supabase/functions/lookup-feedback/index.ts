import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
async function sha(s){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return reply({ok:false,message:"Method not allowed."},405);
 try{
  const url=Deno.env.get("SUPABASE_URL");
  const secrets=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}");
  const key=secrets.default||Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!url||!key)return reply({ok:false,message:"Server configuration error."},500);
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const body=await req.json().catch(()=>({}));
  const code=String(body.code||"").trim();
  if(!/^\d{6}$/.test(code))return reply({ok:false,message:"Mã không hợp lệ."},400);
  const ip=req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||req.headers.get("x-real-ip")||"unknown";
  const ipHash=await sha(ip+(Deno.env.get("RATE_LIMIT_SALT")||""));
  const since=new Date(Date.now()-15*60*1000).toISOString();
  const {count,error:rateErr}=await db.from("lookup_attempts").select("id",{count:"exact",head:true}).eq("ip_hash",ipHash).gte("attempted_at",since);
  if(rateErr)return reply({ok:false,message:"Không thể xác thực lúc này. Vui lòng thử lại."},503);
  if((count||0)>=12)return reply({ok:false,message:"Bạn đã thử quá nhiều lần. Vui lòng đợi 15 phút."},429);
  const {error:attemptErr}=await db.from("lookup_attempts").insert({ip_hash:ipHash});
  if(attemptErr)return reply({ok:false,message:"Không thể xác thực lúc này."},503);
  const {data:member,error}=await db.from("members").select("id,name,team,feedbacks(strengths,improvements,peer_feedback,closing_note)").eq("access_code_hash",await sha(code)).maybeSingle();
  const f=Array.isArray(member?.feedbacks)?member.feedbacks[0]:member?.feedbacks;
  if(error||!member||!f)return reply({ok:false,message:"Mã không hợp lệ hoặc feedback chưa sẵn sàng. Vui lòng kiểm tra với Host."},404);
  const {error:logErr}=await db.from("view_logs").insert({member_id:member.id});
  if(logErr)return reply({ok:false,message:"Chưa thể ghi nhận lượt xem. Vui lòng thử lại."},503);
  return reply({ok:true,member:{name:member.name,team:member.team},feedback:{strengths:f.strengths,improvements:f.improvements,peer_feedback:f.peer_feedback,closing_note:f.closing_note}});
 }catch(_){return reply({ok:false,message:"Có lỗi xảy ra. Vui lòng thử lại."},500);}
});
