const assert = require('node:assert/strict');
require('../film-engine.js');
const { presets,grade,getLut,sample,Renderer } = global.FilmEngine;
assert.equal(presets.length,10);
for(const preset of presets) {
    const lut=getLut(preset);
    assert.equal(lut.length,33**3*4);
    for(const color of [[0,0,0],[1,1,1],[.72,.5,.36],[.1,.7,.24],[.08,.16,.3],[1,0,0]]) {
        const exact=grade(color,preset), mapped=sample(lut,...color);
        mapped.forEach((value,i) => {
            assert.ok(Number.isFinite(value) && value>=0 && value<=1);
            assert.ok(Math.abs(value-exact[i])<.012,`${preset.id} LUT interpolation error`);
        });
    }
    let previous=-1;
    for(let x=0;x<=255;x++) {
        const color=sample(lut,x/255,x/255,x/255);
        const luminance=color.reduce((sum,v,i) => sum+v*[.2126,.7152,.0722][i],0);
        assert.ok(luminance>=previous-.00001,`${preset.id} gray ramp reverses`);
        previous=luminance;
        if(preset.id==='silver400' || preset.id==='memorybw') assert.ok(Math.max(...color)-Math.min(...color)<.00001);
    }
}
// CPU fallback keeps alpha and mixes intensity without modifying the original input.
global.document={createElement:()=>({getContext:()=>null})};
const renderer=new Renderer();
assert.equal(renderer.gl,null);
const input={width:2,height:2};
const original=new Uint8ClampedArray([180,128,90,255,20,70,90,128,250,240,220,255,0,0,0,0]);
let result;
const context={getImageData:()=>({data:original.slice()}),putImageData:image=>{result=image.data;}};
renderer.apply(input,context,presets[1],1);
for(let i=3;i<original.length;i+=4) assert.equal(result[i],original[i]);
const full=result.slice();
renderer.apply(input,context,presets[1],.5);
for(let i=0;i<original.length;i++) if(i%4!==3) assert.ok(Math.abs(result[i]-(original[i]+full[i])/2)<=1);
result=null;
renderer.apply(input,context,presets[1],0);
assert.equal(result,null);
renderer.apply(input,context,presets[0],1);
assert.equal(result,null);
console.log('Film engine: LUT bounds, interpolation, neutral ramps, mono, fallback alpha and intensity passed.');
// A GL upload/render failure must reach the CPU path, never export a black GPU frame.
const calls=[];
renderer.gl={NO_ERROR:0,UNPACK_FLIP_Y_WEBGL:1,TEXTURE0:0,TEXTURE1:1,TEXTURE_2D:2,RGBA:3,UNSIGNED_BYTE:4,TRIANGLE_STRIP:5,
    isContextLost:()=>false,getError:()=>1,
    viewport(){},activeTexture(){},bindTexture(){},texImage2D(){},uniform1f(){},drawArrays(){},
    pixelStorei:(key,value)=>calls.push([key,value])};
renderer.textures=[{},{},{}];renderer.uniforms={};renderer.texturePreset=presets[1].id;
result=null;renderer.apply(input,context,presets[1],1);
assert.equal(renderer.gl,null);assert.ok(result);
assert.deepEqual(calls,[[1,true],[1,false]]);
// Verify the flattened LUT shader's two bilinear slices equal CPU trilinear sampling.
function shaderLookup(table,color) {
    const c=color.map(x=>x*32),z=Math.floor(c[2]),z2=Math.min(z+1,32);
    function bilinear(slice) {
        const px=slice*33+c[0],py=c[1],x=Math.floor(px),y=Math.floor(py),fx=px-x,fy=py-y;
        const out=[0,0,0];
        for(let yy=0;yy<2;yy++)for(let xx=0;xx<2;xx++)for(let k=0;k<3;k++) {
            const offset=(Math.min(y+yy,32)*1089+Math.min(x+xx,1088))*4+k;
            out[k]+=table[offset]/255*(xx?fx:1-fx)*(yy?fy:1-fy);
        }
        return out;
    }
    const a=bilinear(z),b=bilinear(z2),f=c[2]-z;
    return a.map((v,i)=>v+(b[i]-v)*f);
}
for(const preset of presets)for(const color of [[.13,.71,.22],[.8,.5,.3],[0,0,0],[1,1,1],[.6,.3,.975]]) {
    const table=getLut(preset),cpu=sample(table,...color),gpu=shaderLookup(table,color);
    cpu.forEach((value,i)=>assert.ok(Math.abs(value-gpu[i])<1e-12));
}
console.log('GPU atlas interpolation math, upload Y-flip and render-failure CPU fallback passed.');
