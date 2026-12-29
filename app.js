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

(() => {
  const botao = document.createElement("button");
  botao.textContent = "🎬 Gerar vídeo";
  botao.className = "primary";

  const midias = document.getElementById("midias");
  midias.parentElement.appendChild(botao);

  botao.addEventListener("click", async () => {
    const plano = window.currentPlan;
    const arquivos = Array.from(midias.files)
      .filter(f => f.type.startsWith("image/"));

    if (!plano) {
      alert("Crie o roteiro primeiro.");
      return;
    }

    if (!arquivos.length) {
      alert("Selecione pelo menos uma imagem.");
      return;
    }

    if (!window.MediaRecorder) {
      alert("Seu navegador não suporta essa gravação.");
      return;
    }

    botao.disabled = true;
    botao.textContent = "Gerando vídeo...";

    try {
      const imagens = await Promise.all(
        arquivos.map(f => createImageBitmap(f))
      );

      const canvas = document.createElement("canvas");
      canvas.width = 720;
      canvas.height = 1280;

      const ctx = canvas.getContext("2d");
      const stream = canvas.captureStream(24);
      const gravador = new MediaRecorder(stream);
      const partes = [];

      gravador.ondataavailable = e => {
        if (e.data.size) partes.push(e.data);
      };

      gravador.onstop = () => {
        const blob = new Blob(partes, {
          type: gravador.mimeType
        });

        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = "video-curioia.webm";
        link.textContent = "⬇ Baixar vídeo pronto";
        botao.after(link);

        stream.getTracks().forEach(t => t.stop());
        imagens.forEach(img => img.close());
        botao.disabled = false;
        botao.textContent = "🎬 Gerar outro vídeo";
      };

      const inicio = performance.now();
      const duracao = Number(plano.duration) * 1000;

      gravador.start();

      function desenhar(agora) {
        const tempo = agora - inicio;
        const segundos = tempo / 1000;

        const indice = Math.min(
          plano.scenes.length - 1,
          Math.floor(segundos / Number(plano.duration) *
          plano.scenes.length)
        );

        const img = imagens[indice % imagens.length];

        const escala = Math.max(
          canvas.width / img.width,
          canvas.height / img.height
        );

        const w = img.width * escala;
        const h = img.height * escala;

        ctx.drawImage(
          img,
          (720 - w) / 2,
          (1280 - h) / 2,
          w,
          h
        );

        ctx.fillStyle = "rgba(0,0,0,0.65)";
        ctx.fillRect(0, 920, 720, 360);

        ctx.fillStyle = "white";
        ctx.font = "bold 38px sans-serif";
        ctx.textAlign = "center";

        const texto = indice === 0
          ? plano.hook
          : plano.scenes[indice].desc;

        const palavras = texto.split(" ");
        let linha = "";
        let y = 1010;

        for (const palavra of palavras) {
          const teste = linha + palavra + " ";

          if (ctx.measureText(teste).width > 640) {
            ctx.fillText(linha, 360, y);
            linha = palavra + " ";
            y += 52;
          } else {
            linha = teste;
          }
        }

        ctx.fillText(linha, 360, y);

        if (tempo < duracao) {
          requestAnimationFrame(desenhar);
        } else {
          gravador.stop();
        }
      }

      requestAnimationFrame(desenhar);

    } catch (erro) {
      alert("Não foi possível gerar o vídeo.");
      botao.disabled = false;
      botao.textContent = "🎬 Gerar vídeo";
    }
  });
})();  
