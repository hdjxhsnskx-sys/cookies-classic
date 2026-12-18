/*
  كوكيز كلاسك - الواجهة الأمامية
  ضع رابط مشروع Supabase ومفتاح anon في الإعدادات أدناه بعد إنشاء المشروع.
*/
const SUPABASE_URL = "ضع_رابط_مشروعك_هنا";
const SUPABASE_ANON_KEY = "ضع_مفتاح_anon_هنا";
const API_URL = SUPABASE_URL + "/functions/v1/store-api";

let products = [], settings = {store_name:"كوكيز كلاسك", whatsapp:"966500000000", hero_title:"لحظات حلوة تبدأ من هنا", hero_subtitle:"كوكيز طازج وحلى يضيف لمسة سعادة ليومك.", theme_color:"#6a4330"};
let cart = {}, activeCategory = "الكل", adminToken = sessionStorage.getItem("cc_admin_token") || "";

const $ = id => document.getElementById(id);
const money = n => `${Number(n || 0).toFixed(2).replace(/\.00$/,"")} ر.س`;
const configured = () => SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("ضع_");

async function api(action, data={}, auth=false) {
  if (!configured()) throw new Error("أكمل إعدادات Supabase أولاً في ملف app.js");
  const headers = {"Content-Type":"application/json","apikey":SUPABASE_ANON_KEY};
  if (auth && adminToken) headers["x-admin-token"] = adminToken;
  const res = await fetch(API_URL, {method:"POST",headers,body:JSON.stringify({action,...data})});
  const result = await res.json().catch(()=>({error:"استجابة غير مفهومة"}));
  if (!res.ok) throw new Error(result.error || "حدث خطأ في الاتصال");
  return result;
}
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2500)}
function safe(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function applySettings(){
  $("brandName").textContent=settings.store_name || "كوكيز كلاسك";
  $("heroTitle").innerHTML=safe(settings.hero_title || "لحظات حلوة تبدأ من هنا").replace("تبدأ من هنا","<em>تبدأ من هنا</em>");
  $("heroSubtitle").textContent=settings.hero_subtitle || "";
  document.documentElement.style.setProperty("--brown",settings.theme_color || "#4b2e22");
}
async function loadStore(){
  try{
    if(!configured()){products=demoProducts(); render(); $("products").insertAdjacentHTML("afterbegin",'<div class="loading">معاينة تجريبية: اربط قاعدة البيانات لتفعيل الحفظ والمزامنة الفورية.</div>');return}
    const data=await api("public_store");
    products=data.products||[]; settings={...settings,...(data.settings||{})}; applySettings(); render();
  }catch(e){$("products").innerHTML=`<div class="loading">${safe(e.message)}</div>`}
}
function demoProducts(){return [
{id:"d1",name:"كوكيز كلاسيك",price:8,category:"كوكيز",description:"كوكيز طري بقطع الشوكولاتة.",image_url:"",available:true},
{id:"d2",name:"كوكيز دبل شوكولاتة",price:10,category:"كوكيز",description:"لعشاق الشوكولاتة الغنية.",image_url:"",available:true},
{id:"d3",name:"بوكس كوكيز",price:28,category:"بوكسات",description:"تشكيلة لذيذة للمشاركة.",image_url:"",available:true}
]}
function render(){
  const cats=["الكل",...new Set(products.map(p=>p.category).filter(Boolean))];
  $("categories").innerHTML=cats.map(c=>`<button class="category-btn ${activeCategory===c?"active":""}" data-category="${safe(c)}">${safe(c)}</button>`).join("");
  const shown=products.filter(p=>(activeCategory==="الكل"||p.category===activeCategory)&&p.available!==false);
  $("products").innerHTML=shown.length?shown.map(p=>`<article class="product-card"><div class="product-image">${p.image_url?`<img src="${safe(p.image_url)}" alt="${safe(p.name)}">`:"🍪"}</div><div class="product-info"><h3>${safe(p.name)}</h3><p>${safe(p.description||"طازج ولذيذ، محضّر بعناية.")}</p><div class="product-bottom"><span class="price">${money(p.price)}</span><button class="add-btn" data-add="${safe(p.id)}">+ أضف للسلة</button></div></div></article>`).join(""):'<div class="loading">لا توجد منتجات في هذا القسم حالياً.</div>';
  $("cartCount").textContent=Object.values(cart).reduce((a,b)=>a+b,0);
}
function renderCart(){
 const rows=Object.entries(cart).filter(([id,q])=>q>0).map(([id,q])=>({p:products.find(p=>String(p.id)===id),q})).filter(x=>x.p);
 $("cartItems").innerHTML=rows.length?rows.map(({p,q})=>`<div class="cart-row"><div><b>${safe(p.name)}</b><small>${money(p.price)} × ${q}</small></div><div class="qty"><button data-qty="${safe(p.id)}" data-delta="-1">−</button><b>${q}</b><button data-qty="${safe(p.id)}" data-delta="1">+</button></div></div>`).join(""):'<div class="empty">سلتك فارغة حالياً 🍪</div>';
 const total=rows.reduce((s,x)=>s+Number(x.p.price)*x.q,0);$("cartTotal").textContent=money(total);$("cartCount").textContent=rows.reduce((s,x)=>s+x.q,0);
}
function show(id){$(id).classList.add("show")}function hide(id){$(id).classList.remove("show")}
function openAdmin(){show("adminOverlay");$("adminLogin").hidden=!!adminToken;$("adminPanel").hidden=!adminToken;if(adminToken)loadAdmin()}
async function login(){
 try{const r=await api("admin_login",{password:$("adminPassword").value});adminToken=r.token;sessionStorage.setItem("cc_admin_token",adminToken);$("adminLogin").hidden=true;$("adminPanel").hidden=false;loadAdmin();$("loginMsg").textContent=""}
 catch(e){$("loginMsg").textContent=e.message}
}
async function loadAdmin(){
 try{const d=await api("admin_data",{},true);products=d.products||[];settings={...settings,...(d.settings||{})};applySettings();render();renderAdminProducts();fillSettings();renderOrders(d.orders||[])}
 catch(e){toast(e.message);if(e.message.includes("صلاحية"))logout()}
}
function renderAdminProducts(){
 $("adminProducts").innerHTML=products.map(p=>`<div class="admin-item"><div><b>${safe(p.name)}</b><small>${money(p.price)} • ${safe(p.category)} • ${p.available===false?"غير متوفر":"متوفر"}</small></div><div><button class="edit-btn" data-edit="${safe(p.id)}">تعديل</button><button class="delete-btn" data-delete="${safe(p.id)}">حذف</button></div></div>`).join("")||'<p class="muted">لم تضف منتجات بعد.</p>';
}
function fillSettings(){$("sName").value=settings.store_name||"";$("sPhone").value=settings.whatsapp||"";$("sTitle").value=settings.hero_title||"";$("sSubtitle").value=settings.hero_subtitle||"";$("sColor").value=settings.theme_color||"#6a4330"}
function renderOrders(orders){$("ordersList").innerHTML=orders.length?orders.map(o=>`<div class="admin-item"><div><b>${safe(o.customer_name||"عميل")} • ${money(o.total)}</b><small>${safe(o.created_at||"")}<br>${safe(o.items_text||"")}</small></div><span class="muted">${safe(o.status||"جديد")}</span></div>`).join(""):'<p class="muted">لا توجد طلبات مسجلة من المتجر حتى الآن.</p>'}
function resetForm(){$("productForm").reset();$("productId").value="";$("pAvailable").checked=true}
async function saveProduct(e){
 e.preventDefault();
 try{
  const id=$("productId").value, file=$("pImage").files[0];let image_url="";
  if(file){if(file.size>4*1024*1024)throw new Error("حجم الصورة يجب ألا يتجاوز 4 ميجابايت");const base64=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)});const up=await api("upload_image",{file_data:base64,file_name:file.name},true);image_url=up.url}
  const old=products.find(p=>String(p.id)===id);
  await api("save_product",{product:{id:id||null,name:$("pName").value.trim(),price:Number($("pPrice").value),category:$("pCategory").value.trim(),description:$("pDescription").value.trim(),available:$("pAvailable").checked,image_url:image_url||old?.image_url||""}},true);
  resetForm();await loadAdmin();toast("تم حفظ المنتج");
 }catch(e){toast(e.message)}
}
function editProduct(id){const p=products.find(x=>String(x.id)===id);if(!p)return;$("productId").value=p.id;$("pName").value=p.name;$("pPrice").value=p.price;$("pCategory").value=p.category;$("pDescription").value=p.description||"";$("pAvailable").checked=p.available!==false;window.scrollTo({top:0,behavior:"smooth"})}
async function deleteProduct(id){if(!confirm("هل تريد حذف هذا المنتج؟"))return;try{await api("delete_product",{id},true);await loadAdmin();toast("تم حذف المنتج")}catch(e){toast(e.message)}}
async function saveSettings(e){e.preventDefault();try{settings={store_name:$("sName").value.trim(),whatsapp:$("sPhone").value.trim(),hero_title:$("sTitle").value.trim(),hero_subtitle:$("sSubtitle").value.trim(),theme_color:$("sColor").value};await api("save_settings",{settings},true);applySettings();toast("تم حفظ الإعدادات")}catch(e){toast(e.message)}}
function logout(){adminToken="";sessionStorage.removeItem("cc_admin_token");$("adminPanel").hidden=true;$("adminLogin").hidden=false}
async function checkout(){
 const rows=Object.entries(cart).map(([id,q])=>({p:products.find(p=>String(p.id)===id),q})).filter(x=>x.p&&x.q>0);
 if(!rows.length)return toast("أضف منتجاً إلى السلة أولاً");
 const name=$("customerName").value.trim();if(!name)return toast("اكتب اسمك لإكمال الطلب");
 const total=rows.reduce((s,x)=>s+Number(x.p.price)*x.q,0);
 const lines=rows.map(x=>`• ${x.p.name} × ${x.q} = ${money(x.p.price*x.q)}`).join("\n");
 const message=`طلب جديد - كوكيز كلاسك\nالاسم: ${name}\n\n${lines}\n\nالإجمالي: ${money(total)}\nملاحظات: ${$("orderNotes").value||"لا يوجد"}`;
 try{if(configured())await api("create_order",{customer_name:name,total,items:rows.map(x=>({id:x.p.id,name:x.p.name,price:x.p.price,quantity:x.q})),notes:$("orderNotes").value||""})}catch(e){toast("تعذر حفظ الطلب في لوحة الإدارة، سيتم فتح واتساب");}
 const phone=(settings.whatsapp||"966500000000").replace(/\D/g,"");window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`,"_blank");cart={};renderCart();hide("cartOverlay");
}
document.addEventListener("click",e=>{
 const add=e.target.closest("[data-add]");if(add){const id=add.dataset.add;cart[id]=(cart[id]||0)+1;renderCart();toast("أُضيف المنتج إلى السلة")}
 const qty=e.target.closest("[data-qty]");if(qty){const id=qty.dataset.qty;cart[id]=(cart[id]||0)+Number(qty.dataset.delta);if(cart[id]<=0)delete cart[id];renderCart()}
 const cat=e.target.closest("[data-category]");if(cat){activeCategory=cat.dataset.category;render()}
 const edit=e.target.closest("[data-edit]");if(edit)editProduct(edit.dataset.edit);
 const del=e.target.closest("[data-delete]");if(del)deleteProduct(del.dataset.delete);
 const close=e.target.closest("[data-close]");if(close)hide(close.dataset.close);
 const tab=e.target.closest("[data-tab]");if(tab){document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===tab));document.querySelectorAll(".tab-content").forEach(x=>x.hidden=x.id!==`tab-${tab.dataset.tab}`)}
});
$("openCart").onclick=()=>{renderCart();show("cartOverlay")};$("adminOpen").onclick=openAdmin;$("adminLoginBtn").onclick=login;$("productForm").onsubmit=saveProduct;$("resetProduct").onclick=resetForm;$("settingsForm").onsubmit=saveSettings;$("adminLogout").onclick=logout;$("checkout").onclick=checkout;$("year").textContent=new Date().getFullYear();
loadStore();
if(configured()&&window.supabase?.createClient){/* realtime can be enabled by including supabase-js; public reload fallback is available */}
