R12_BUNDLE(48,function(window,document,self,navigator,location,performance,localStorage,sessionStorage,indexedDB,fetch,XMLHttpRequest,Image,HTMLCanvasElement,OffscreenCanvas,createImageBitmap,setInterval,clearInterval,queueMicrotask,TextDecoder,TextEncoder,URL,Blob,atob,btoa,structuredClone,devicePixelRatio,innerWidth,innerHeight,addEventListener,removeEventListener,postMessage,screen,crypto,frames,parent,top,opener,alert,origin,history,getComputedStyle,matchMedia,DOMMatrix,Path2D,ImageData,Worker,MessageChannel,FileReader,globalThis,GameGlobal,wx,requestAnimationFrame,cancelAnimationFrame,DEFINE){DEFINE({
"art-bat-preview/game.js":function(require,module,exports){const env=require('../runtime');env.runtime.onlineBatArtBN=env.window.batWaveCandidateBN;env.runtime.ensureBatCargoReadyBN=()=>env.runtime.batCargoReadyPromiseBN=env.window.batWaveCandidateBN?.preloadCargo?.()||Promise.resolve();env.runtime.ensureBatCargoReadyBN().catch(()=>{});env.runtime.batArtReadyBN=true;

}
});});
