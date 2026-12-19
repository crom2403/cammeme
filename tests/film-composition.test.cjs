const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const source=html.slice(html.indexOf('        function renderComposition('),html.indexOf('        function capturePhoto('));
const calls=[];
const context={
    getCompositionSize:()=>({width:512,height:512}),
    hasFilm:()=>true,getFilmPreset:()=>({id:'sun400'}),
    state:{usingBgImage:false,facingMode:'user',mirrorCamera:true,activeAspect:'square',activeFilter:'main',filmAmount:.8,opacity:1,scale:1,flipFilter:false},
    video:{videoWidth:1920,videoHeight:1080},bgImage:{naturalWidth:1080,naturalHeight:1920},
    overlayPreviewImg:{complete:true,naturalWidth:1327,naturalHeight:1185},
    filmRenderer:{gl:{},apply:()=>calls.push('film')}
};
const ctx={imageSmoothingEnabled:true,imageSmoothingQuality:'high',globalAlpha:1};
for(const name of ['clearRect','save','restore','translate','scale'])ctx[name]=(...args)=>calls.push([name,...args]);
ctx.drawImage=(image,...args)=>calls.push([image===context.overlayPreviewImg?'meme':image===context.bgImage?'upload':'camera',...args]);
const canvas={width:512,height:512,getContext:()=>ctx};
vm.createContext(context);vm.runInContext(source,context);
assert.equal(context.renderComposition(canvas),true);
assert.ok(calls.findIndex(x=>x[0]==='camera')<calls.indexOf('film'));
assert.ok(calls.indexOf('film')<calls.findIndex(x=>x[0]==='meme'));
assert.ok(calls.some(x=>x[0]==='translate'&&x[1]===256&&x[2]===512));
calls.length=0;context.renderComposition(canvas,720,false);
assert.ok(calls.includes('film'));assert.ok(!calls.some(x=>x[0]==='meme'));
context.state.usingBgImage=true;calls.length=0;context.renderComposition(canvas);
assert.ok(calls.some(x=>x[0]==='upload'));assert.ok(!calls.some(x=>x[0]==='scale'&&x[1]===-1));
context.bgImage.naturalWidth=0;assert.equal(context.renderComposition(canvas),false);
console.log('Composition: camera/upload, mirror, film-before-meme, square bottom anchor and preview without meme passed.');
