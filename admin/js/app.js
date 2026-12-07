const {createClient}=supabase;
const db=createClient(window.SUPABASE_URL,window.SUPABASE_PUBLISHABLE_KEY);
const $=id=>document.getElementById(id);
let rooms=[],blogs=[],toastTimer;
const blogEditor = new Quill("#blogContentEditor", {
 theme: "snow",
 modules: { toolbar: "#blogToolbar" },
 placeholder: "Write your blog article here..."
});
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const slugify=s=>s.toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
function toast(s){$("toast").textContent=s;$("toast").classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").classList.remove("show"),3000)}
function showLogin(){ $("app").classList.add("hidden");$("recoveryScreen").classList.add("hidden");$("loginScreen").classList.remove("hidden"); }
function showRecovery(){ $("loginScreen").classList.add("hidden");$("app").classList.add("hidden");$("recoveryScreen").classList.remove("hidden"); }
function showApp(){ $("loginScreen").classList.add("hidden");$("recoveryScreen").classList.add("hidden");$("app").classList.remove("hidden"); }
function currentRedirect(){return window.location.origin+window.location.pathname;}
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();$("loginError").textContent="";const {error}=await db.auth.signInWithPassword({email:$("loginEmail").value.trim(),password:$("loginPassword").value});if(error){$("loginError").textContent=error.message;return;}await boot();});
$("forgotPasswordBtn").addEventListener("click",async()=>{
 const email=$("loginEmail").value.trim(); if(!email){$("loginError").textContent="Enter your account email first.";return;}
 $("loginError").textContent="Sending recovery email…";
 const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:currentRedirect()});
 $("loginError").textContent=error?error.message:"Password reset email sent. Open the newest email and use its link.";
});
$("recoveryForm").addEventListener("submit",async e=>{
 e.preventDefault();$("recoveryMessage").textContent="";
 const p=$("newPassword").value, c=$("confirmPassword").value;
 if(p.length<8){$("recoveryMessage").textContent="Use at least 8 characters.";return;}
 if(p!==c){$("recoveryMessage").textContent="The passwords do not match.";return;}
 const {error}=await db.auth.updateUser({password:p});
 if(error){$("recoveryMessage").textContent=error.message;return;}
 await db.auth.signOut();history.replaceState({},document.title,currentRedirect());
 $("newPassword").value="";$("confirmPassword").value="";showLogin();
 $("loginError").textContent="Password updated. Please sign in with your new password.";
});
db.auth.onAuthStateChange(async(event,session)=>{
 if(event==="PASSWORD_RECOVERY"){showRecovery();return;}
 if(event==="SIGNED_OUT"){showLogin();}
});
async function boot(){
 const {data:{user}}=await db.auth.getUser();if(!user){showLogin();return;}
 const {data:p,error}=await db.from("profiles").select("full_name,role").eq("id",user.id).single();
 if(error||!p){await db.auth.signOut();$("loginError").textContent="Admin profile not found. Check public.profiles.";return;}
 $("userName").textContent=p.full_name||user.email;showApp();await refresh();
}
async function refresh(){await Promise.all([loadRooms(),loadBlogs()]);render();}
async function loadRooms(){const {data,error}=await db.from("rooms").select("id,slug,name,price,is_active,sort_order").order("sort_order").order("name");if(error){toast("Rooms: "+error.message);rooms=[];}else rooms=data||[];}
async function loadBlogs(){const {data,error}=await db.from("blogs").select("id,title,slug,status,updated_at,excerpt,content,featured_image_url,seo_title,meta_description").order("updated_at",{ascending:false});if(error){toast("Blogs: "+error.message);blogs=[];}else blogs=data||[];}
function render(){
 $("statRooms").textContent=rooms.filter(x=>x.is_active).length;$("statRates").textContent=rooms.length;
 $("statPublished").textContent=blogs.filter(x=>x.status==="Published").length;$("statDrafts").textContent=blogs.filter(x=>x.status==="Draft").length;
 $("dashRooms").innerHTML=rooms.map(r=>`<tr><td>${esc(r.name)}</td><td>₹${Number(r.price).toLocaleString("en-IN")}</td></tr>`).join("")||'<tr><td colspan="2" class="empty">No room records yet.</td></tr>';
 $("pricingTable").innerHTML=rooms.map(r=>`<tr><td>${esc(r.name)}<br><small>${esc(r.slug)}</small></td><td><input type="number" min="0" step="1" id="price-${r.id}" value="${r.price}"></td><td><select id="availability-${r.id}" class="availability-select"><option value="true" ${r.is_active?"selected":""}>Available</option><option value="false" ${!r.is_active?"selected":""}>Not available</option></select></td><td><button data-save="${r.id}">Save</button></td></tr>`).join("")||'<tr><td colspan="4" class="empty">No rooms in database. Add room records in Supabase first.</td></tr>';
 $("blogsTable").innerHTML=blogs.map(b=>`<tr><td>${esc(b.title)}</td><td>${esc(b.status)}</td><td>${b.updated_at?new Date(b.updated_at).toLocaleDateString():"—"}</td><td><button data-edit="${b.id}">Edit</button> <button data-del="${b.id}">Delete</button></td></tr>`).join("")||'<tr><td colspan="4" class="empty">No blog posts yet.</td></tr>';
 document.querySelectorAll("[data-save]").forEach(b=>b.onclick=()=>saveRoom(b.dataset.save));
 document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>openBlog(blogs.find(x=>x.id===b.dataset.edit)));
 document.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>deleteBlog(b.dataset.del));
}
async function saveRoom(id){const price=Number($("price-"+id).value);const is_active=$("availability-"+id).value==="true";if(!Number.isFinite(price)||price<0){toast("Enter a valid price.");return;}const {error}=await db.from("rooms").update({price,is_active}).eq("id",id);if(error)toast(error.message);else{toast("Room price and availability saved.");await refresh();}}
function openBlog(b=null){$("blogForm").reset();$("blogId").value=b?.id||"";$("blogDialogHeading").textContent=b?"Edit blog":"New blog";$("blogTitle").value=b?.title||"";$("blogSlug").value=b?.slug||"";$("blogExcerpt").value=b?.excerpt||"";blogEditor.root.innerHTML=b?.content||"";$("blogImage").value=b?.featured_image_url||"";$("seoTitle").value=b?.seo_title||"";$("metaDescription").value=b?.meta_description||"";$("blogStatus").value=b?.status||"Draft";$("blogDialog").showModal();}
$("newBlogBtn").onclick=()=>openBlog();$("cancelBlogBtn").onclick=()=>$("blogDialog").close();
$("blogTitle").addEventListener("input",()=>{if(!$("blogId").value)$("blogSlug").value=slugify($("blogTitle").value)});
$("blogForm").addEventListener("submit",async e=>{e.preventDefault();const id=$("blogId").value||null,status=$("blogStatus").value;const articleText=blogEditor.getText().trim();if(!articleText){toast("Please write the blog content.");return;}const payload={title:$("blogTitle").value.trim(),slug:slugify($("blogSlug").value),excerpt:$("blogExcerpt").value,content:blogEditor.root.innerHTML,featured_image_url:$("blogImage").value||null,seo_title:$("seoTitle").value,meta_description:$("metaDescription").value,status,published_at:status==="Published"?new Date().toISOString():null};let result;if(id)result=await db.from("blogs").update(payload).eq("id",id);else{const {data:{user}}=await db.auth.getUser();result=await db.from("blogs").insert({...payload,author_id:user.id});}if(result.error){toast(result.error.message);return;}$("blogDialog").close();toast("Blog saved.");await refresh();});
async function deleteBlog(id){if(!confirm("Delete this blog permanently?"))return;const {error}=await db.from("blogs").delete().eq("id",id);if(error)toast(error.message);else{toast("Blog deleted.");await refresh();}}
document.querySelectorAll("[data-page]").forEach(b=>b.onclick=()=>{document.querySelectorAll(".page").forEach(p=>p.classList.add("hidden"));$("page-"+b.dataset.page).classList.remove("hidden");$("pageTitle").textContent=b.textContent.trim();});
$("logoutBtn").onclick=async()=>{await db.auth.signOut();showLogin();};
boot();
