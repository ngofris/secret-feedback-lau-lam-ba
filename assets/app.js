import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./config.js";
const $=s=>document.querySelector(s), form=$("#lookup"), msg=$("#message"), result=$("#result"), btn=$("#submit");
if(!SUPABASE_URL.startsWith("https://")||SUPABASE_PUBLISHABLE_KEY.startsWith("PASTE_")){msg.textContent="Trang chưa được kết nối với hệ thống. Vui lòng liên hệ người quản trị.";btn.disabled=true;}
else{
 const db=createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY);
 $("#code").addEventListener("input",e=>e.target.value=e.target.value.replace(/\D/g,"").slice(0,6));
 form.addEventListener("submit",async e=>{e.preventDefault();result.classList.add("hidden");const code=$("#code").value.trim();if(!/^\d{6}$/.test(code)){msg.textContent="Vui lòng nhập đúng mã cá nhân gồm 6 chữ số.";return;}btn.disabled=true;btn.textContent="Đang kiểm tra...";msg.textContent="";
 try{const {data,error}=await db.functions.invoke("lookup-feedback",{body:{code}});if(error||!data?.ok){msg.textContent=data?.message||"Mã không hợp lệ hoặc lời nhắn chưa sẵn sàng.";return;}
 const teamName=data.member.team||"Thành viên Lầu Lâm Ba";
 const teamTranslations={"production":"Sản xuất","art":"Mỹ thuật","camera":"Máy quay","lighting":"Ánh sáng","sound":"Âm thanh","post-production":"Hậu kỳ","post production":"Hậu kỳ","makeup":"Trang điểm","costume":"Trang phục"};
 $("#name").textContent=data.member.name;$("#team").textContent=teamTranslations[teamName.trim().toLowerCase()]||teamName;$("#strengths").textContent=data.feedback.strengths||"Chưa có nội dung.";$("#improvements").textContent=data.feedback.improvements||"Chưa có nội dung.";$("#peer").textContent=data.feedback.peer_feedback||"";$("#peer-wrap").classList.toggle("hidden",!data.feedback.peer_feedback);$("#closing").textContent=data.feedback.closing_note||"";$("#closing").classList.toggle("hidden",!data.feedback.closing_note);result.classList.remove("hidden");msg.textContent="Đã mở lời nhắn của bạn.";msg.className="ok";result.scrollIntoView({behavior:"smooth"});
 }catch(_){msg.textContent="Không thể kết nối. Vui lòng thử lại.";}finally{btn.disabled=false;btn.textContent="Mở lời nhắn →";}});
}
$("#close").addEventListener("click",()=>{result.classList.add("hidden");$("#code").value="";msg.textContent="";window.scrollTo({top:0,behavior:"smooth"});});
