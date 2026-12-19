/* Original artistic film-inspired grades; no stock LUTs or measured film claims. */
(function (root) {
    'use strict';
    const SIZE = 33;
    const clamp = x => Math.max(0, Math.min(1, x));
    const mix = (a, b, t) => a + (b - a) * t;
    const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
    const presets = [
        { id: 'original', name: 'Gốc', description: 'Màu nguyên bản', swatch: '#9a9b99' },
        { id: 'sun400', name: 'Nắng 400', description: 'Da ấm · xanh olive · sáng mềm', swatch: '#d5a36c', curve: [.018,.072,.205,.43,.65,.825,.94,.982], saturation: .94, warmth: .026, shadow: [-.012,.006,.012], highlight: [.022,.008,-.019], green: [.025,.003,-.018], grain: .009, vignette: .035 },
        { id: 'pastel160', name: 'Sương 160', description: 'Pastel · bóng mịn · tương phản dịu', swatch: '#cab9ab', curve: [.038,.091,.215,.43,.635,.805,.922,.976], saturation: .77, warmth: .012, shadow: [.009,.008,.022], highlight: [.016,.006,-.009], green: [.013,.004,.006], grain: .006, vignette: .018 },
        { id: 'night800', name: 'Đêm 800', description: 'Bóng xanh petrol · đèn vàng hổ phách', swatch: '#668f93', curve: [.014,.046,.15,.375,.64,.835,.946,.986], saturation: .91, warmth: .007, shadow: [-.027,.014,.027], highlight: [.039,.006,-.027], green: [-.015,.005,.014], grain: .012, vignette: .06 },
        { id: 'oldletter', name: 'Thư cũ', description: 'Vàng phai · giấy cũ · hạt rõ', swatch: '#aa9070', curve: [.065,.105,.20,.385,.575,.75,.875,.94], saturation: .48, warmth: .027, shadow: [.025,.013,-.009], highlight: [.022,.009,-.030], green: [.010,-.004,-.012], grain: .075, vignette: .085 },
        { id: 'rainyday', name: 'Ngày mưa', description: 'Xanh xám · nhạt màu · man mác', swatch: '#7e8e8c', curve: [.048,.085,.17,.35,.55,.735,.865,.94], saturation: .48, warmth: -.006, shadow: [-.014,.006,.023], highlight: [.003,.008,.012], green: [-.009,.002,.008], grain: .055, vignette: .065 },
        { id: 'lastsummer', name: 'Hè năm ấy', description: 'Nắng tàn · đỏ nâu · kỷ niệm cũ', swatch: '#b38c7a', curve: [.055,.10,.205,.40,.595,.765,.88,.945], saturation: .60, warmth: .032, shadow: [.022,.005,.011], highlight: [.032,.008,-.025], green: [.020,-.008,-.020], grain: .065, vignette: .075 },
        { id: 'quietnight', name: 'Đêm vắng', description: 'Xanh lạnh · tối trầm · hạt nhiễu', swatch: '#697580', curve: [.030,.060,.12,.285,.49,.70,.85,.935], saturation: .52, warmth: -.014, shadow: [-.020,.004,.030], highlight: [.008,.005,-.003], green: [-.012,.002,.012], grain: .085, vignette: .10 },
        { id: 'memorybw', name: 'Ký ức bạc', description: 'Đen trắng phai · hạt thô · góc tối', swatch: '#898984', curve: [.06,.10,.18,.35,.555,.74,.865,.945], saturation: 0, warmth: 0, shadow: [0,0,0], highlight: [0,0,0], green: [0,0,0], grain: .095, vignette: .10 },
        { id: 'silver400', name: 'Bạc 400', description: 'Đen trắng · bạc sáng · hạt mịn', swatch: '#b6b8b3', curve: [.014,.048,.155,.39,.665,.85,.955,.991], saturation: 0, warmth: 0, shadow: [0,0,0], highlight: [0,0,0], green: [0,0,0], grain: .013, vignette: .045 }
    ];
    const inputPoints = [0,.07,.2,.4,.6,.8,.93,1];
    function curve(x, points) {
        for (let i = 1; i < inputPoints.length; i++) {
            if (x <= inputPoints[i]) return mix(points[i - 1], points[i], (x - inputPoints[i - 1]) / (inputPoints[i] - inputPoints[i - 1]));
        }
        return points[points.length - 1];
    }
    function grade(rgb, preset) {
        if (preset.id === 'original') return rgb.slice();
        const [r,g,b] = rgb;
        const luma = .2126 * r + .7152 * g + .0722 * b;
        // Protect warm skin hues from the stronger foliage/cyan adjustments.
        const skin = smooth(0,.12,r - b) * (1 - smooth(.08,.27,Math.abs(r - g - .08))) * smooth(.12,.35,luma);
        const saturation = mix(preset.saturation, .98, skin * (preset.saturation ? .65 : 0));
        const foliage = smooth(.015,.18,g - Math.max(r,b)) * (1 - skin);
        const shadows = 1 - smooth(.06,.48,luma);
        const highlights = smooth(.48,.95,luma);
        const rolloff = 1 - .3 * smooth(.72,1,luma);
        const result = rgb.map((channel, i) => {
            let value = curve(mix(luma,channel,saturation),preset.curve);
            value += preset.shadow[i] * shadows + preset.highlight[i] * highlights;
            value += preset.green[i] * foliage;
            value += (i === 0 ? 1 : i === 2 ? -1 : .1) * preset.warmth * (1 - shadows * .5) * rolloff;
            return clamp(value);
        });
        return result;
    }
    const tables = new Map();
    function getLut(preset) {
        if (tables.has(preset.id)) return tables.get(preset.id);
        const table = new Uint8Array(SIZE * SIZE * SIZE * 4);
        for (let b = 0; b < SIZE; b++) for (let g = 0; g < SIZE; g++) for (let r = 0; r < SIZE; r++) {
            const offset = (g * SIZE * SIZE + b * SIZE + r) * 4;
            const color = grade([r / (SIZE - 1),g / (SIZE - 1),b / (SIZE - 1)],preset);
            color.forEach((value,i) => { table[offset + i] = Math.round(value * 255); });
            table[offset + 3] = 255;
        }
        tables.set(preset.id,table);
        return table;
    }
    function sample(table,r,g,b) {
        const coords = [r,g,b].map(x => clamp(x) * (SIZE - 1));
        const [ri,gi,bi] = coords.map(Math.floor);
        const [rf,gf,bf] = coords.map((x,i) => x - Math.floor(x));
        const result = [0,0,0];
        for (let z = 0; z < 2; z++) for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
            const offset = (Math.min(gi+y,SIZE-1)*SIZE*SIZE + Math.min(bi+z,SIZE-1)*SIZE + Math.min(ri+x,SIZE-1))*4;
            const weight = (x ? rf : 1-rf)*(y ? gf : 1-gf)*(z ? bf : 1-bf);
            for (let c = 0; c < 3; c++) result[c] += table[offset+c]/255*weight;
        }
        return result;
    }
    const noise = new Uint8Array(128 * 128 * 4);
    let seed = 348921;
    for (let i = 0; i < noise.length; i += 4) {
        seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
        noise[i] = noise[i+1] = noise[i+2] = seed >>> 24;
        noise[i+3] = 255;
    }
    class Renderer {
        constructor() {
            this.canvas = document.createElement('canvas');
            this.gl = this.canvas.getContext('webgl', { alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false });
            this.texturePreset = null;
            if (this.gl) {
                try { this.initGL(); } catch (_) { this.gl = null; }
                this.canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); this.gl = null; });
            }
        }
        initGL() {
            const gl = this.gl;
            const compile = (type,code) => {
                const shader = gl.createShader(type); gl.shaderSource(shader,code); gl.compileShader(shader);
                if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw new Error('film-shader');
                return shader;
            };
            const program = gl.createProgram();
            gl.attachShader(program,compile(gl.VERTEX_SHADER,'attribute vec2 position; varying vec2 uv; void main(){ uv=(position+1.0)*0.5; gl_Position=vec4(position,0.,1.); }'));
            gl.attachShader(program,compile(gl.FRAGMENT_SHADER,`
                precision highp float; varying vec2 uv;
                uniform sampler2D source; uniform sampler2D lut; uniform sampler2D noiseTexture;
                uniform float amount; uniform float grain; uniform float vignette;
                vec3 lookup(vec3 color){
                    vec3 c=clamp(color,0.,1.)*32.; float z=floor(c.b); float z2=min(z+1.,32.);
                    vec2 p=vec2((z*33.+c.r+.5)/1089.,(c.g+.5)/33.);
                    vec2 q=vec2((z2*33.+c.r+.5)/1089.,(c.g+.5)/33.);
                    return mix(texture2D(lut,p).rgb,texture2D(lut,q).rgb,fract(c.b));
                }
                void main(){
                    vec3 original=texture2D(source,uv).rgb; vec3 color=lookup(original);
                    vec2 topUV=vec2(uv.x,1.-uv.y);
                    float n=texture2D(noiseTexture,fract(topUV*4.)).r-.5;
                    float luma=dot(color,vec3(.2126,.7152,.0722));
                    color+=n*grain*(.35+.65*(1.-abs(2.*luma-1.)));
                    vec2 d=(uv-.5)*2.; color*=1.-vignette*dot(d,d)*.5;
                    gl_FragColor=vec4(mix(original,clamp(color,0.,1.),amount),1.);
                }`));
            gl.linkProgram(program);
            if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error('film-program');
            gl.useProgram(program);
            const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
            gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
            const position = gl.getAttribLocation(program,'position'); gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
            this.uniforms = {};
            ['amount','grain','vignette'].forEach(name => { this.uniforms[name]=gl.getUniformLocation(program,name); });
            this.textures = ['source','lut','noiseTexture'].map((name,i) => {
                const texture=gl.createTexture(); gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(gl.TEXTURE_2D,texture);
                gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,i===2?gl.NEAREST:gl.LINEAR);
                gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,i===2?gl.NEAREST:gl.LINEAR);
                gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
                gl.uniform1i(gl.getUniformLocation(program,name),i); return texture;
            });
            gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,128,128,0,gl.RGBA,gl.UNSIGNED_BYTE,noise);
        }
        apply(input,context,preset,amount) {
            if (!preset || preset.id === 'original' || amount <= 0) return;
            if (this.gl && !this.gl.isContextLost()) {
                try {
                    const gl=this.gl;
                    if(this.canvas.width!==input.width) this.canvas.width=input.width;
                    if(this.canvas.height!==input.height) this.canvas.height=input.height;
                    gl.viewport(0,0,input.width,input.height);
                    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,this.textures[0]); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
                    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,input);
                    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
                    if(this.texturePreset!==preset.id){
                        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,this.textures[1]);
                        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,SIZE*SIZE,SIZE,0,gl.RGBA,gl.UNSIGNED_BYTE,getLut(preset)); this.texturePreset=preset.id;
                    }
                    gl.uniform1f(this.uniforms.amount,amount); gl.uniform1f(this.uniforms.grain,preset.grain); gl.uniform1f(this.uniforms.vignette,preset.vignette);
                    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
                    if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) throw new Error('film-render');
                    context.drawImage(this.canvas,0,0); return;
                } catch (_) { this.gl=null; }
            }
            const image=context.getImageData(0,0,input.width,input.height), table=getLut(preset), data=image.data;
            for(let y=0;y<input.height;y++) for(let x=0;x<input.width;x++) {
                const i=(y*input.width+x)*4, original=[data[i]/255,data[i+1]/255,data[i+2]/255], color=sample(table,...original);
                const n=noise[((Math.floor(y/input.height*512)%128)*128+Math.floor(x/input.width*512)%128)*4]/255-.5;
                const luma=.2126*color[0]+.7152*color[1]+.0722*color[2];
                const edge=((x/input.width-.5)*2)**2+((y/input.height-.5)*2)**2;
                for(let c=0;c<3;c++) data[i+c]=255*mix(original[c],clamp((color[c]+n*preset.grain*(.35+.65*(1-Math.abs(2*luma-1))))*(1-preset.vignette*edge*.5)),amount);
            }
            context.putImageData(image,0,0);
        }
    }
    root.FilmEngine = { presets, Renderer, grade, getLut, sample };
})(typeof window !== 'undefined' ? window : globalThis);
