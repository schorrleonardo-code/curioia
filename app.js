let selectedMode = "ia";
document.querySelectorAll(".mode").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".mode").forEach(b => b.classList.remove("selected"));
    btn.classList.add("selected");
    selectedMode = btn.dataset.mode;
  });
});

function makePlan(topic, duration, style) {
  const modeName = selectedMode === "ia" ? "Vídeo com cenas geradas por IA" : "Montagem com imagens e narração";
  const hook = `Você sabia? ${topic}? Fique até o final para descobrir!`;
  const seconds = Number(duration);
  const scenes = seconds <= 10 ? 2 : seconds <= 30 ? 3 : 4;
  const sceneLines = [];
  for (let i=0;i<scenes;i++) {
    const start = Math.round(i*seconds/scenes);
    const end = Math.round((i+1)*seconds/scenes);
    const desc = i===0 ? "Abertura chamativa que apresenta o tema" : i===scenes-1 ? "Revelação principal e encerramento com convite para seguir o canal" : "Imagem ou cena ilustrativa que explica uma informação interessante";
    sceneLines.push({start,end,desc});
  }
  return {modeName, topic, duration, style, hook, scenes:sceneLines};
}
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function renderPlan(p) {
  const el=document.getElementById("resultText");
  el.innerHTML = `<p><b>Tema:</b> ${escapeHtml(p.topic)}</p><p><b>Modo:</b> ${escapeHtml(p.modeName)}</p><p><b>Estilo:</b> ${escapeHtml(p.style)} · <b>Duração:</b> ${p.duration}s</p><h3>Gancho inicial</h3><p>${escapeHtml(p.hook)}</p><h3>Plano de cenas</h3>` +
    p.scenes.map((s,i)=>`<p><b>${i+1}. ${s.start}–${s.end}s:</b> ${s.desc}.</p>`).join("") +
    `<h3>Orientação visual</h3><p>Formato vertical 9:16, imagens claras, cortes dinâmicos, texto grande e fácil de ler. Use música de fundo livre de direitos e confira os fatos antes de publicar.</p><h3>Final</h3><p>“Gostou? Siga o canal para mais curiosidades!”</p>`;
  document.getElementById("result").hidden=false;
  window.currentPlan = p;
}
document.getElementById("create").addEventListener("click",()=>{
  const topic=document.getElementById("topic").value.trim();
  if(!topic){alert("Digite o tema do vídeo primeiro.");return;}
  const p=makePlan(topic,document.getElementById("duration").value,document.getElementById("style").value);
  renderPlan(p);
  document.getElementById("result").scrollIntoView({behavior:"smooth",block:"start"});
});
function planText(p){
  return `CURIOIA — PLANO DE VÍDEO\nTema: ${p.topic}\nModo: ${p.modeName}\nDuração: ${p.duration} segundos\nEstilo: ${p.style}\n\nGANCHO\n${p.hook}\n\nCENAS\n${p.scenes.map((s,i)=>`${i+1}. ${s.start}–${s.end}s: ${s.desc}.`).join("\n")}\n\nVISUAL\nFormato vertical 9:16, imagens claras, cortes dinâmicos, texto grande e fácil de ler. Use música livre de direitos e confira os fatos antes de publicar.\n\nFINAL\nGostou? Siga o canal para mais curiosidades!`;
}
document.getElementById("copy").addEventListener("click",async()=>{
  if(!window.currentPlan)return;
  try{await navigator.clipboard.writeText(planText(window.currentPlan));alert("Roteiro copiado!");}
  catch(e){alert("Não foi possível copiar automaticamente. Use Baixar .txt.");}
});
document.getElementById("download").addEventListener("click",()=>{
  if(!window.currentPlan)return;
  const blob=new Blob([planText(window.currentPlan)],{type:"text/plain;charset=utf-8"});
  const url=URL.createObjectURL(blob);const a=document.createElement("a");
  a.href=url;a.download="roteiro-curioia.txt";a.click();URL.revokeObjectURL(url);
});
if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));}
