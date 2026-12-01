window.startEngineRecording=function(canvas){
 if(!new URLSearchParams(location.search).has('record'))return;
 const short=new URLSearchParams(location.search).get('record')==='short';
 const chunks=[],mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/mp4'].find(x=>MediaRecorder.isTypeSupported(x));
 const stream=canvas.captureStream(30),track=stream.getVideoTracks()[0];
 // Explicit frame requests preserve the engine's stationary end-screen, too.
 const frameTimer=setInterval(()=>{const g=window.previewEngine?.game;if(g&&['win','lose'].includes(g.state)&&!g.ceremony){g.wxUiDirty=true;g.draw();}track.requestFrame?.()},1000/30);
 const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:8000000}),started=Date.now();let finished=false;
 recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
 recorder.onstop=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(chunks,{type:mime}));a.download='新画面网页-连续原引擎-'+(mime.includes('mp4')?'录制.mp4':'录制.webm');a.textContent=short?'下载连续实录片段':'下载本局完整连续录像';a.style='position:fixed;z-index:1000;top:5px;right:5px;background:#fff;padding:10px';document.body.append(a);const b=document.createElement('a');b.href=URL.createObjectURL(new Blob([JSON.stringify({started,durationMs:Date.now()-started,viewport:{width:canvas.width,height:canvas.height},settlement:window.previewEngine?.game?.state,scope:short?'continuous excerpt, not full game':'complete natural run',visuals:window.previewEngine?.worldVisuals,audit:window.previewEngine?.audit,loading:window.webLoadProgress?.history},null,2)],{type:'application/json'}));b.download='网页实录记录.json';b.textContent='下载实录记录';b.style='position:fixed;z-index:1000;top:50px;right:5px;background:#fff;padding:10px';document.body.append(b)};
 recorder.start(1000);if(short){const stop=document.createElement('button');stop.textContent='结束片段录制';stop.style='position:fixed;right:8px;top:5px;z-index:1000';stop.onclick=()=>{finished=true;recorder.stop();clearInterval(frameTimer);clearInterval(timer);stop.remove()};document.body.append(stop);}
 const timer=setInterval(()=>{const g=window.previewEngine?.game;if(!finished&&g&&['win','lose'].includes(g.state)&&!g.ceremony){finished=true;setTimeout(()=>{track.requestFrame?.();recorder.stop();clearInterval(frameTimer);clearInterval(timer)},6500)}},500);
};
