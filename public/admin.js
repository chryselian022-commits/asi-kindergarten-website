
const loginPanel=document.getElementById("loginPanel"),dashboard=document.getElementById("dashboard"),loginMessage=document.getElementById("loginMessage");
const galleryNames={"home-hero":"Homepage – hero","home-philosophy":"Homepage – philosophy","summer-feature":"Homepage – summer feature","international-english":"International – English","international-math":"International – Math & Science","international-islamic":"International – Islamic Education","national-arabic":"National – Arabic","national-math":"National – Math & Science","national-islamic":"National – Islamic Education","summer-camp":"Summer Camp"};

async function api(url,options={}) {
  const r=await fetch(url,{credentials:"same-origin",...options});
  let data={};
  try { data=await r.json(); } catch {}
  if(!r.ok) throw new Error(data.error||"Something went wrong");
  return data;
}

async function checkSession() {
  try {
    await api("/api/admin/me");
    showDashboard();
  } catch {
    showLogin();
  }
}

function showLogin() {
  loginPanel.hidden=false;
  dashboard.hidden=true;
}

function showDashboard() {
  loginPanel.hidden=true;
  dashboard.hidden=false;
  loadMedia();
}

document.getElementById("loginForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const form=e.currentTarget;
  loginMessage.textContent="Signing in…";
  const fd=new FormData(form);
  try {
    await api("/api/admin/login",{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify(Object.fromEntries(fd))
    });
    form.reset();
    showDashboard();
  } catch(err) {
    loginMessage.textContent=err.message;
  }
});

document.getElementById("logoutButton").addEventListener("click",async()=>{
  try {
    await api("/api/admin/logout",{method:"POST"});
  } finally {
    showLogin();
  }
});

document.getElementById("uploadForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const form=e.currentTarget;
  const msg=document.getElementById("uploadMessage");
  const fd=new FormData(form);
  msg.textContent="Uploading…";
  try {
    const result=await api("/api/admin/upload",{method:"POST",body:fd});
    msg.textContent=`Uploaded ${result.uploaded} file(s).`;
    form.reset();
    await loadMedia();
  } catch(err) {
    msg.textContent=err.message;
  }
});

document.getElementById("galleryFilter").addEventListener("change",loadMedia);

async function loadMedia() {
  const list=document.getElementById("mediaList");
  const filter=document.getElementById("galleryFilter").value;
  list.innerHTML="<p>Loading…</p>";
  try {
    const items=await api("/api/media");
    const select=document.getElementById("galleryFilter");
    if(select.options.length===1) {
      Object.entries(galleryNames).forEach(([v,n])=>select.add(new Option(n,v)));
    }
    const shown=items.filter(x=>!filter||x.gallery===filter);
    if(!shown.length) {
      list.innerHTML="<p>No media uploaded for this section yet.</p>";
      return;
    }
    list.innerHTML=shown.map(x=>`<div class="admin-media-item"><div>${x.type==="video"?`<video src="${x.url}" controls></video>`:`<img src="${x.url}" alt="">`}</div><div><b>${escapeHtml(x.caption||x.filename)}</b><small>${escapeHtml(galleryNames[x.gallery]||x.gallery)} · ${new Date(x.createdAt).toLocaleDateString()}</small></div><button type="button" data-delete="${x.id}">Delete</button></div>`).join("");
  } catch(err) {
    list.innerHTML=`<p>${escapeHtml(err.message)}</p>`;
  }
}

document.getElementById("mediaList").addEventListener("click",async e=>{
  const btn=e.target.closest("[data-delete]");
  if(!btn)return;
  if(!confirm("Delete this media item from the website?"))return;
  try {
    await api("/api/admin/media/"+encodeURIComponent(btn.dataset.delete),{method:"DELETE"});
    await loadMedia();
  } catch(err) {
    alert(err.message);
  }
});

function escapeHtml(s) {
  return String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}

checkSession();

