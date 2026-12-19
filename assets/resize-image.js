"use strict";
(() => {
  const $ = id => document.getElementById(id), valid = ["image/png","image/jpeg","image/webp"];
  const field = $("image-file"), form = $("resize-form"), status = $("status"), w = $("width"), h = $("height");
  const max = 4096, maxPixels = 12e6;
  let source = null, inputURL = "", outputURL = "", revision = 0, name = "", last = w;
  const say = (message, error = false) => { status.textContent = message; status.classList.toggle("error", error); };
  function clearResult() {
    $("resize-result").hidden = true;
    $("image-preview").removeAttribute("src");
    $("image-download").removeAttribute("href");
    if (outputURL) URL.revokeObjectURL(outputURL);
    outputURL = "";
  }
  function clearSource() {
    if (inputURL) URL.revokeObjectURL(inputURL);
    inputURL = ""; source = null; form.hidden = true;
  }
  async function load(file) {
    const id = ++revision;
    clearResult(); clearSource(); $("resize-go").disabled = false;
    if (!file || (!valid.includes(file.type) && (file.type || !/\.(jpe?g|png|webp)$/i.test(file.name)))) return say("Choose a JPG, PNG or WebP image.", true);
    if (file.size > 15 * 1024 ** 2) return say("This file is over 15 MB.", true);
    const magic = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    if (id !== revision) return;
    const match = (bytes, at=0) => bytes.every((v,i)=>magic[at+i]===v);
    if (!(match([0xff,0xd8,0xff]) || match([137,80,78,71,13,10,26,10]) || (match([82,73,70,70]) && match([87,69,66,80],8)))) return say("This is not a supported JPG, PNG or WebP image.",true);
    say("Opening image…");
    inputURL = URL.createObjectURL(file);
    const img = new Image(); img.src = inputURL;
    try { await img.decode(); } catch { if (id===revision) { clearSource();say("Could not open this image.",true); } return; }
    if (id!==revision) return;
    const iw=img.naturalWidth, ih=img.naturalHeight;
    if (!iw || !ih || iw*ih>25e6) { clearSource();return say("Choose an image of up to 25 megapixels.",true); }
    source=img; name=file.name.replace(/\.[^.]+$/,"").replace(/[^\p{L}\p{N}_ -]+/gu,"").slice(0,72) || "image";
    const scale=Math.min(1,max/iw,max/ih,Math.sqrt(maxPixels/(iw*ih)));
    w.value=Math.max(1,Math.floor(iw*scale)); h.value=Math.max(1,Math.floor(ih*scale)); last=w;
    $("original-size").textContent="Original: "+iw+" × "+ih+" px";
    form.hidden=false;say("");
  }
  function dimensionsChanged(field) {
    clearResult(); last=field;
    if (!$("ratio").checked || !source || !field.valueAsNumber) return;
    const other=field===w?h:w, ratio=source.naturalWidth/source.naturalHeight;
    other.value=Math.max(1,Math.round(field.valueAsNumber*(field===w?1/ratio:ratio)));
  }
  field.addEventListener("change",()=>{if(field.files[0])load(field.files[0]).catch(()=>say("Could not read this image.",true));});
  w.addEventListener("input",()=>dimensionsChanged(w));h.addEventListener("input",()=>dimensionsChanged(h));
  $("ratio").addEventListener("change",()=>dimensionsChanged(last));
  $("format").addEventListener("change",clearResult);
  $("image-demo").addEventListener("click",()=>{
    const c=document.createElement("canvas");c.width=640;c.height=400;
    const ctx=c.getContext("2d");ctx.fillStyle="#183448";ctx.fillRect(0,0,640,400);
    ctx.fillStyle="#53d8b4";ctx.fillRect(95,82,450,237);
    ctx.fillStyle="#132940";ctx.font="bold 36px sans-serif";ctx.textAlign="center";ctx.fillText("ToolsInReach sample",320,217);
    c.toBlob(b=>{if(b){field.value="";load(new File([b],"toolsinreach-sample.png",{type:"image/png"})).catch(()=>say("Sample could not be opened.",true));}},"image/png");
  });
  form.addEventListener("submit",async e=>{
    e.preventDefault(); if(!source)return;
    const width=w.valueAsNumber,height=h.valueAsNumber;
    if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>max||height>max||width*height>maxPixels) return say("Use 1–4096 pixels per side and up to 12 megapixels.",true);
    clearResult(); const id=++revision, mime=$("format").value;
    $("resize-go").disabled=true;say("Resizing image…");
    try {
      const c=document.createElement("canvas");c.width=width;c.height=height;
      const ctx=c.getContext("2d");if(mime==="image/jpeg"){ctx.fillStyle="#fff";ctx.fillRect(0,0,width,height);}
      ctx.imageSmoothingQuality="high";ctx.drawImage(source,0,0,width,height);
      const blob=await new Promise(resolve=>c.toBlob(resolve,mime,.9));
      if(id!==revision)return;
      if(w.valueAsNumber!==width||h.valueAsNumber!==height||$("format").value!==mime){say("");return;}
      if(!blob || blob.type!==mime) return say("This browser could not create that format. Try PNG.",true);
      outputURL=URL.createObjectURL(blob);
      const dl=$("image-download");dl.href=outputURL;
      dl.download=name+"-"+width+"x"+height+"."+({"image/png":"png","image/jpeg":"jpg","image/webp":"webp"}[mime]);
      $("image-preview").src=outputURL;$("resize-size").textContent=width+" × "+height+" px · "+Math.max(1,Math.round(blob.size/1024))+" KB";
      $("resize-result").hidden=false;say("");$("resize-done").focus();
    } catch { if(id===revision)say("Could not resize this image. Try smaller dimensions.",true); }
    finally { if(id===revision)$("resize-go").disabled=false; }
  });
  window.addEventListener("pagehide",e=>{if(!e.persisted){clearResult();clearSource();}});
})();
