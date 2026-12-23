// For browsers without WebGPU: the part of a GPUDevice that host.js uses, over WebGL2. host.js fetches this file only when it finds no WebGPU, and with it
// wgsl.wasm (games/wgsl_lab), which turns WGSL into GLSL. There are no compute shaders: `lacks` is told, once, when a game draws with something that needs them.
// A game may still ask for compute shaders: what they would have written is marked as `owed`, and only a draw that reads such a thing ends the game.
// Pictures lie in memory as in WebGPU, first row on top: the vertex stage turns y over, so only the way to the screen turns them back.
const words = 2048 // of four numbers in a row of a data texture, as engine/wgsl reads them
const translator = async url => {
  const e = (await WebAssembly.instantiateStreaming(fetch(url), {})).instance.exports, enc = new TextEncoder(), dec = new TextDecoder(); e.__wasm_call_ctors?.()
  return (code, entry) => { const s = enc.encode(entry + '\n' + code), at = e.blood_alloc(s.length, 16) >>> 0; new Uint8Array(e.memory.buffer, at, s.length).set(s)
    const h = e.wgsl_run(at, s.length), n = Number(e.wgsl_len(h)), to = e.blood_alloc(n, 16) >>> 0; e.wgsl_take(h, to, n); const t = dec.decode(new Uint8Array(e.memory.buffer, to, n)); e.blood_free(at, s.length, 16); e.blood_free(to, n, 16)
    const [head, ...rest] = t.split('\n'); if (head !== 'ok') { const [, line, why] = /^no (\d+) ([^]*)$/.exec(t); throw Error(`${entry}, line ${line}: ${why}\n${code.split('\n')[line - 1]?.trim().slice(0, 200) ?? ''}`) }
    return { glsl: t.slice(t.indexOf('#version')), binds: rest.slice(0, rest.indexOf('')).map(l => l.split(' ')) } }
}
// Fetched as soon as this file is, so that a page which expects to need both has them early.
const translating = translator(new URL('./wgsl.wasm', import.meta.url)); translating.catch(() => {})
export async function open(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false })
  if (!gl) throw Error('there is no WebGL2'); if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw Error('WebGL2 is there but cannot draw into pictures of fractions')
  const translate = await translating, G = WebGL2RenderingContext
  const wide = !!gl.getExtension('OES_texture_float_linear'), aniso = gl.getExtension('EXT_texture_filter_anisotropic')
  // Name: how it is kept, what is written to it, bytes a texel, and whether it can be smoothed (s), is only read by texel (t) or is a depth (d).
  const F = { r8unorm: [G.R8, G.RED, G.UNSIGNED_BYTE, 1, 's'], rg8unorm: [G.RG8, G.RG, G.UNSIGNED_BYTE, 2, 's'], rgba8unorm: [G.RGBA8, G.RGBA, G.UNSIGNED_BYTE, 4, 's'], 'rgba8unorm-srgb': [G.SRGB8_ALPHA8, G.RGBA, G.UNSIGNED_BYTE, 4, 's'], bgra8unorm: [G.RGBA8, G.RGBA, G.UNSIGNED_BYTE, 4, 's'], 'bgra8unorm-srgb': [G.SRGB8_ALPHA8, G.RGBA, G.UNSIGNED_BYTE, 4, 's'], rgba8snorm: [G.RGBA8_SNORM, G.RGBA, G.BYTE, 4, 's'],
    r16float: [G.R16F, G.RED, G.HALF_FLOAT, 2, 's'], rg16float: [G.RG16F, G.RG, G.HALF_FLOAT, 4, 's'], rgba16float: [G.RGBA16F, G.RGBA, G.HALF_FLOAT, 8, 's'], r32float: [G.R32F, G.RED, G.FLOAT, 4, wide ? 's' : 't'], rg32float: [G.RG32F, G.RG, G.FLOAT, 8, wide ? 's' : 't'], rgba32float: [G.RGBA32F, G.RGBA, G.FLOAT, 16, wide ? 's' : 't'],
    r32uint: [G.R32UI, G.RED_INTEGER, G.UNSIGNED_INT, 4, 't'], rg32uint: [G.RG32UI, G.RG_INTEGER, G.UNSIGNED_INT, 8, 't'], rgba32uint: [G.RGBA32UI, G.RGBA_INTEGER, G.UNSIGNED_INT, 16, 't'], r8uint: [G.R8UI, G.RED_INTEGER, G.UNSIGNED_BYTE, 1, 't'], rgba8uint: [G.RGBA8UI, G.RGBA_INTEGER, G.UNSIGNED_BYTE, 4, 't'], r16uint: [G.R16UI, G.RED_INTEGER, G.UNSIGNED_SHORT, 2, 't'], rg16uint: [G.RG16UI, G.RG_INTEGER, G.UNSIGNED_SHORT, 4, 't'], r32sint: [G.R32I, G.RED_INTEGER, G.INT, 4, 't'],
    rg11b10ufloat: [G.R11F_G11F_B10F, G.RGB, G.UNSIGNED_INT_10F_11F_11F_REV, 4, 's'], rgb10a2unorm: [G.RGB10_A2, G.RGBA, G.UNSIGNED_INT_2_10_10_10_REV, 4, 's'],
    depth32float: [G.DEPTH_COMPONENT32F, G.DEPTH_COMPONENT, G.FLOAT, 4, 'd'], depth24plus: [G.DEPTH_COMPONENT24, G.DEPTH_COMPONENT, G.UNSIGNED_INT, 4, 'd'], depth16unorm: [G.DEPTH_COMPONENT16, G.DEPTH_COMPONENT, G.UNSIGNED_SHORT, 2, 'd'] }
  const V = { float32: [1, G.FLOAT], float32x2: [2, G.FLOAT], float32x3: [3, G.FLOAT], float32x4: [4, G.FLOAT], uint32: [1, G.UNSIGNED_INT], uint32x2: [2, G.UNSIGNED_INT], uint32x3: [3, G.UNSIGNED_INT], uint32x4: [4, G.UNSIGNED_INT], sint32: [1, G.INT], unorm8x4: [4, G.UNSIGNED_BYTE, true], snorm8x4: [4, G.BYTE, true], uint8x4: [4, G.UNSIGNED_BYTE], uint16x2: [2, G.UNSIGNED_SHORT], uint16x4: [4, G.UNSIGNED_SHORT], unorm16x2: [2, G.UNSIGNED_SHORT, true], unorm16x4: [4, G.UNSIGNED_SHORT, true], snorm16x2: [2, G.SHORT, true], snorm16x4: [4, G.SHORT, true], float16x2: [2, G.HALF_FLOAT], float16x4: [4, G.HALF_FLOAT] }
  const CMP = { never: G.NEVER, less: G.LESS, equal: G.EQUAL, 'less-equal': G.LEQUAL, greater: G.GREATER, 'not-equal': G.NOTEQUAL, 'greater-equal': G.GEQUAL, always: G.ALWAYS }, WRAP = { 'clamp-to-edge': G.CLAMP_TO_EDGE, repeat: G.REPEAT, 'mirror-repeat': G.MIRRORED_REPEAT }
  const FACTOR = { zero: G.ZERO, one: G.ONE, src: G.SRC_COLOR, 'one-minus-src': G.ONE_MINUS_SRC_COLOR, 'src-alpha': G.SRC_ALPHA, 'one-minus-src-alpha': G.ONE_MINUS_SRC_ALPHA, dst: G.DST_COLOR, 'dst-alpha': G.DST_ALPHA }, EQ = { add: G.FUNC_ADD, min: G.MIN, max: G.MAX }
  const TOPO = { 'triangle-list': G.TRIANGLES, 'triangle-strip': G.TRIANGLE_STRIP, 'line-list': G.LINES, 'line-strip': G.LINE_STRIP, 'point-list': G.POINTS }
  const heard = [], fail = m => { for (const f of heard) f({ error: { message: m } }) }
  let lost; const gone = new Promise(r => { lost = r }); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost({ message: 'WebGL lost its context' }) })
  gl.pixelStorei(G.UNPACK_ALIGNMENT, 1); gl.pixelStorei(G.PACK_ALIGNMENT, 1); gl.disable(G.DITHER)
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao)
  // Reading shared memory is not allowed here: such bytes are copied.
  const own = b => typeof SharedArrayBuffer !== 'undefined' && b.buffer instanceof SharedArrayBuffer ? b.slice() : b

  // Buffers live in memory; the graphics card gets what changed when it is next needed, once for each way it is used.
  const buffer = ({ size, usage }) => { const b = { size, usage, m: new Uint8Array(size + 255 & ~255), ways: {}, destroy() { for (const w of Object.values(b.ways)) w.t ? gl.deleteTexture(w.t) : gl.deleteBuffer(w.b); b.ways = {} }, mapAsync: async () => {}, getMappedRange: () => b.m.slice(0, size).buffer, unmap() {} }; return b }
  const touch = (b, from, to) => { for (const w of Object.values(b.ways)) { w.lo = Math.min(w.lo, from); w.hi = Math.max(w.hi, to) } }
  const as = (b, target) => { let w = b.ways[target]; if (!w) { w = b.ways[target] = { b: gl.createBuffer(), lo: 0, hi: b.m.length }; gl.bindBuffer(target, w.b); gl.bufferData(target, b.m.length, G.DYNAMIC_DRAW) } else gl.bindBuffer(target, w.b)
    if (w.hi > w.lo) { gl.bufferSubData(target, w.lo, b.m, w.lo, w.hi - w.lo); w.lo = b.m.length; w.hi = 0 } return w.b }
  const data = b => { const row = words * 16; let w = b.ways.data; if (!w) { const h = Math.ceil(b.m.length / row); if (h > gl.getParameter(G.MAX_TEXTURE_SIZE)) throw Error('a storage buffer is too large for WebGL2'); b.m = grown(b.m, h * row); w = b.ways.data = { t: gl.createTexture(), lo: 0, hi: b.m.length }; gl.bindTexture(G.TEXTURE_2D, w.t); gl.texStorage2D(G.TEXTURE_2D, 1, G.RGBA32UI, words, h) } else gl.bindTexture(G.TEXTURE_2D, w.t)
    if (w.hi > w.lo) { const y = w.lo / row | 0, n = Math.ceil(w.hi / row) - y; gl.texSubImage2D(G.TEXTURE_2D, 0, 0, y, words, n, G.RGBA_INTEGER, G.UNSIGNED_INT, new Uint32Array(b.m.buffer, y * row, n * words * 4)); w.lo = b.m.length; w.hi = 0 } }
  const grown = (m, n) => { if (m.length >= n) return m; const o = new Uint8Array(n); o.set(m); return o }

  let ids = 0; const frames = new Map()
  const texture = d => { const [w, h = 1, n = 1] = d.size, f = F[d.format]; if (!f) throw Error(`WebGL2 has no textures of ${d.format}`)
    const t = { id: ++ids, w, h, n, f, format: d.format, mips: d.mipLevelCount || 1, solid: d.dimension === '3d', cube: false, list: n > 1, t: null, createView: (v = {}) => { if (v.dimension === 'cube' && !t.t) t.cube = true; if (v.dimension === '2d-array' && !t.t) t.list = true; return { id: ++ids, t, dimension: v.dimension, mip: v.baseMipLevel || 0, mips: v.mipLevelCount || t.mips - (v.baseMipLevel || 0), layer: v.baseArrayLayer || 0 } }, destroy() { if (t.t) gl.deleteTexture(t.t); t.t = null; for (const [k, x] of frames) if (x.of.includes(t.id)) { gl.deleteFramebuffer(x.f); frames.delete(k) } } }; return t }
  // Made when first used: only then is it known whether it is a cube, or a list of one picture.
  const bind = t => { const flat = !t.solid && !t.list; t.kind ??= t.solid ? G.TEXTURE_3D : t.cube ? G.TEXTURE_CUBE_MAP : flat ? G.TEXTURE_2D : G.TEXTURE_2D_ARRAY
    if (t.t) gl.bindTexture(t.kind, t.t); else { t.t = gl.createTexture(); gl.bindTexture(t.kind, t.t); if (flat || t.cube) gl.texStorage2D(t.kind, t.mips, t.f[0], t.w, t.h); else gl.texStorage3D(t.kind, t.mips, t.f[0], t.w, t.h, t.n); t.lo = 0; t.hi = t.mips - 1 } return t.kind }
  const range = (t, lo, hi) => { if (t.lo !== lo) gl.texParameteri(t.kind, G.TEXTURE_BASE_LEVEL, t.lo = lo); if (t.hi !== hi) gl.texParameteri(t.kind, G.TEXTURE_MAX_LEVEL, t.hi = hi) }
  const turned = b => { const o = b.slice(); for (let i = 0; i + 3 < o.length; i += 4) { const r = o[i]; o[i] = o[i + 2]; o[i + 2] = r } return o }
  const writeTexture = ({ texture: t, mipLevel = 0, origin: [x, y, z] = [0, 0, 0] }, bytes, { bytesPerRow, rowsPerImage }, [w, h, n = 1]) => { const [, format, type, size] = t.f; let b = own(bytes); if (t.format.startsWith('bgra')) b = turned(b); gl.activeTexture(G.TEXTURE0); const kind = bind(t); gl.bindBuffer(G.PIXEL_UNPACK_BUFFER, null); gl.pixelStorei(G.UNPACK_ROW_LENGTH, bytesPerRow / size)
    const A = { [G.UNSIGNED_BYTE]: Uint8Array, [G.BYTE]: Int8Array, [G.UNSIGNED_SHORT]: Uint16Array, [G.HALF_FLOAT]: Uint16Array, [G.FLOAT]: Float32Array, [G.INT]: Int32Array }[type] ?? Uint32Array; if (b.byteOffset % A.BYTES_PER_ELEMENT) b = b.slice()
    for (let k = 0; k < n; k++) { const at = k * bytesPerRow * rowsPerImage, p = new A(b.buffer, b.byteOffset + at, Math.min(b.length - at, bytesPerRow * h) / A.BYTES_PER_ELEMENT | 0); if (kind === G.TEXTURE_2D) gl.texSubImage2D(kind, mipLevel, x, y, w, h, format, type, p); else if (kind === G.TEXTURE_CUBE_MAP) gl.texSubImage2D(G.TEXTURE_CUBE_MAP_POSITIVE_X + z + k, mipLevel, x, y, w, h, format, type, p); else gl.texSubImage3D(kind, mipLevel, x, y, z + k, w, h, 1, format, type, p) }
    gl.pixelStorei(G.UNPACK_ROW_LENGTH, 0) }
  // A framebuffer for these views, kept until one of their textures goes.
  const attach = (place, v) => { const t = v.t; gl.activeTexture(G.TEXTURE0); const kind = bind(t); if (kind === G.TEXTURE_2D) gl.framebufferTexture2D(G.FRAMEBUFFER, place, kind, t.t, v.mip); else if (kind === G.TEXTURE_CUBE_MAP) gl.framebufferTexture2D(G.FRAMEBUFFER, place, G.TEXTURE_CUBE_MAP_POSITIVE_X + v.layer, t.t, v.mip); else gl.framebufferTextureLayer(G.FRAMEBUFFER, place, t.t, v.mip, v.layer) }
  const frame = (colors, depth) => { const all = [...colors, depth], key = all.map(v => v ? `${v.t.id}.${v.mip}.${v.layer}` : '-').join(); let x = frames.get(key)
    if (!x) { x = { f: gl.createFramebuffer(), of: all.filter(Boolean).map(v => v.t.id) }; frames.set(key, x); gl.bindFramebuffer(G.FRAMEBUFFER, x.f); colors.forEach((v, i) => attach(G.COLOR_ATTACHMENT0 + i, v)); if (depth) attach(G.DEPTH_ATTACHMENT, depth); gl.drawBuffers(colors.length ? colors.map((_, i) => G.COLOR_ATTACHMENT0 + i) : [G.NONE])
      const s = gl.checkFramebufferStatus(G.FRAMEBUFFER); if (s !== G.FRAMEBUFFER_COMPLETE) fail(`WebGL2 cannot draw into ${all.filter(Boolean).map(v => v.t.format).join(', ')} (${s})`) }
    gl.bindFramebuffer(G.FRAMEBUFFER, x.f); return x.f }
  const blit = (from, to, [x0, y0, x1, y1], [u0, v0, u1, v1], depth) => { gl.bindFramebuffer(G.READ_FRAMEBUFFER, from); gl.bindFramebuffer(G.DRAW_FRAMEBUFFER, to); gl.disable(G.SCISSOR_TEST); gl.blitFramebuffer(x0, y0, x1, y1, u0, v0, u1, v1, depth ? G.DEPTH_BUFFER_BIT : G.COLOR_BUFFER_BIT, G.NEAREST) }
  const only = v => v.t.f[4] === 'd' ? frame([], v) : frame([v], null)

  const sampler = d => { const s = gl.createSampler(), smooth = d.magFilter === 'linear', p = (k, v) => gl.samplerParameteri(s, k, v); p(G.TEXTURE_WRAP_S, WRAP[d.addressModeU]); p(G.TEXTURE_WRAP_T, WRAP[d.addressModeV]); p(G.TEXTURE_WRAP_R, WRAP[d.addressModeW]); p(G.TEXTURE_MAG_FILTER, smooth ? G.LINEAR : G.NEAREST)
    p(G.TEXTURE_MIN_FILTER, d.minFilter === 'linear' ? d.mipmapFilter === 'linear' ? G.LINEAR_MIPMAP_LINEAR : G.LINEAR_MIPMAP_NEAREST : d.mipmapFilter === 'linear' ? G.NEAREST_MIPMAP_LINEAR : G.NEAREST_MIPMAP_NEAREST); gl.samplerParameterf(s, G.TEXTURE_MIN_LOD, d.lodMinClamp ?? 0); gl.samplerParameterf(s, G.TEXTURE_MAX_LOD, d.lodMaxClamp ?? 32)
    if (d.compare) { p(G.TEXTURE_COMPARE_MODE, G.COMPARE_REF_TO_TEXTURE); p(G.TEXTURE_COMPARE_FUNC, CMP[d.compare]) } if (aniso && d.maxAnisotropy > 1) gl.samplerParameterf(s, aniso.TEXTURE_MAX_ANISOTROPY_EXT, d.maxAnisotropy); return { s, compare: !!d.compare } }
  const texel = sampler({ addressModeU: 'clamp-to-edge', addressModeV: 'clamp-to-edge', addressModeW: 'clamp-to-edge', magFilter: 'nearest', minFilter: 'nearest', mipmapFilter: 'nearest' })

  // Programs are made when they are first drawn with: a game may make many that it never uses, some of which cannot exist here.
  const compile = (kind, glsl, name) => { const s = gl.createShader(kind); gl.shaderSource(s, glsl); gl.compileShader(s); return s }
  const program = q => { if (q.go !== undefined) return q.go; q.go = null; const d = q.d
    try { const vs = translate(d.vertex.module.code, d.vertex.entryPoint), fs = d.fragment ? translate(d.fragment.module.code, d.fragment.entryPoint) : { glsl: '#version 300 es\nvoid main() {}', binds: [] }
      const p = gl.createProgram(), a = compile(G.VERTEX_SHADER, vs.glsl), b = compile(G.FRAGMENT_SHADER, fs.glsl); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p)
      if (!gl.getProgramParameter(p, G.LINK_STATUS)) throw Error(`${d.vertex.entryPoint} ${d.fragment?.entryPoint ?? ''} does not run in WebGL2: ${[gl.getShaderInfoLog(a), gl.getShaderInfoLog(b), gl.getProgramInfoLog(p)].filter(Boolean).join('\n').slice(0, 1500)}`)
      gl.deleteShader(a); gl.deleteShader(b); gl.useProgram(p); const go = { p, inputs: {}, blocks: [], units: [], first: null, was: 0 }, seen = new Set()
      for (const l of [...vs.binds, ...fs.binds]) { const name = l.at(-1); if (seen.has(l.join())) continue; seen.add(l.join())
        if (l[0] === 'input') go.inputs[l[1]] = l[2] === 'i'; else if (l[0] === 'first') go.first = gl.getUniformLocation(p, 'u_first')
        else if (l[0] === 'uniform') { const i = gl.getUniformBlockIndex(p, name); if (i !== G.INVALID_INDEX) { gl.uniformBlockBinding(p, i, go.blocks.length); go.blocks.push([+l[1], +l[2], gl.getActiveUniformBlockParameter(p, i, G.UNIFORM_BLOCK_DATA_SIZE)]) } }
        else { const at = gl.getUniformLocation(p, name); if (at) { gl.uniform1i(at, go.units.length); go.units.push(l[0] === 'data' ? { data: [+l[1], +l[2]] } : { of: [+l[1], +l[2]], by: l[3] === '-' ? null : [+l[3], +l[4]] }) } } }
      q.go = go } catch (e) { q.why = e.message }
    return q.go }
  let told = false; const lack = why => { if (told) return; told = true; fail(why); device.lacks?.(why) }

  // A pass is played at once: whatever it reads was written before.
  const pass = d => {
    const colors = d.colorAttachments.map(a => a.view), z = d.depthStencilAttachment, all = [...colors, z?.view].filter(Boolean), t = all[0].t, W = Math.max(1, t.w >> all[0].mip), H = Math.max(1, t.h >> all[0].mip)
    let on = null, index = null, dirty = true; const groups = [], offsets = [], verts = []
    frame(colors, z?.view); gl.viewport(0, 0, W, H); gl.disable(G.SCISSOR_TEST); gl.colorMask(true, true, true, true); gl.depthMask(true); gl.depthRange(0, 1)
    d.colorAttachments.forEach((a, i) => { if (a.loadOp === 'clear') a.view.t.f[4] === 't' && /uint/.test(a.view.t.format) ? gl.clearBufferuiv(G.COLOR, i, a.clearValue) : gl.clearBufferfv(G.COLOR, i, a.clearValue) }); if (z?.depthLoadOp === 'clear') gl.clearBufferfv(G.DEPTH, 0, [z.depthClearValue])
    // Everything a draw needs is bound anew when something of it changed.
    const ready = (base, first) => { if (!on) return false; const go = program(on); if (!go) { lack(on.why); return false } const D = on.d
      if (dirty) { gl.useProgram(go.p); const s = D.depthStencil, c = D.primitive.cullMode, b = D.fragment?.targets[0]?.blend, m = D.fragment?.targets[0]?.writeMask ?? 15
        if (c === 'none') gl.disable(G.CULL_FACE); else { gl.enable(G.CULL_FACE); gl.cullFace(c === 'front' ? G.FRONT : G.BACK) } gl.frontFace(D.primitive.frontFace === 'cw' ? G.CCW : G.CW)
        if (s && z) { gl.enable(G.DEPTH_TEST); gl.depthFunc(CMP[s.depthCompare]); gl.depthMask(s.depthWriteEnabled) } else gl.disable(G.DEPTH_TEST); if (s?.depthBias || s?.depthBiasSlopeScale) { gl.enable(G.POLYGON_OFFSET_FILL); gl.polygonOffset(s.depthBiasSlopeScale, s.depthBias) } else gl.disable(G.POLYGON_OFFSET_FILL)
        gl.colorMask(!!(m & 1), !!(m & 2), !!(m & 4), !!(m & 8)); if (b) { gl.enable(G.BLEND); gl.blendEquationSeparate(EQ[b.color.operation], EQ[b.alpha.operation]); gl.blendFuncSeparate(FACTOR[b.color.srcFactor], FACTOR[b.color.dstFactor], FACTOR[b.alpha.srcFactor], FACTOR[b.alpha.dstFactor]) } else gl.disable(G.BLEND)
        const found = ([g, n]) => { const e = groups[g]?.at.get(n); if (!e) throw Error(`nothing is bound at group ${g}, binding ${n} for ${D.vertex.entryPoint} ${D.fragment?.entryPoint ?? ''}`); return owes(e.buffer ?? e.view?.t), e }, owes = x => { if (x?.owed) throw { owed: `${D.vertex.entryPoint} ${D.fragment?.entryPoint ?? ''} reads what the compute shader ${x.owed} writes, and WebGL2 has none` } }
        go.blocks.forEach(([g, n, size], i) => { const e = found([g, n]), at = e.offset + (offsets[g]?.[e.turn] ?? 0), b = as(e.buffer, G.UNIFORM_BUFFER); if (at + size > e.buffer.m.length) throw Error(`a uniform buffer is shorter than the ${size} bytes a shader reads`); gl.bindBufferRange(G.UNIFORM_BUFFER, i, b, at, size) })
        go.units.forEach((u, i) => { gl.activeTexture(G.TEXTURE0 + i); if (u.data) { const e = found(u.data); if (e.offset) throw { owed: 'a storage buffer is bound from its middle, which is not translated' }; data(e.buffer); gl.bindSampler(i, texel.s); return }
          const v = found(u.of).view, x = v.t; if (bind(x) !== G.TEXTURE_CUBE_MAP && v.layer) throw { owed: 'one layer of a texture is bound, which is not translated' }; range(x, v.mip, v.mip + v.mips - 1); const s = u.by ? found(u.by).sampler : texel; gl.bindSampler(i, x.f[4] === 's' || s.compare ? s.s : texel.s) }) }
      const key = base + ',' + first; if (dirty || on.key !== key) { on.key = key; for (let i = 0; i < 16; i++) gl.disableVertexAttribArray(i)
        D.vertex.buffers?.forEach((l, k) => { const v = verts[k]; if (!v) throw Error('a vertex buffer is missing'); as(v.b, G.ARRAY_BUFFER); const from = v.o + l.arrayStride * (l.stepMode === 'instance' ? first : base)
          for (const a of l.attributes) { if (!(a.shaderLocation in go.inputs)) continue; const [n, type, norm] = V[a.format], i = a.shaderLocation; gl.enableVertexAttribArray(i); if (go.inputs[i]) gl.vertexAttribIPointer(i, n, type, l.arrayStride, from + a.offset); else gl.vertexAttribPointer(i, n, type, !!norm, l.arrayStride, from + a.offset); gl.vertexAttribDivisor(i, l.stepMode === 'instance' ? 1 : 0) } }) }
      if (go.first && go.was !== first) gl.uniform1ui(go.first, go.was = first); dirty = false; return true }
    const mode = () => TOPO[on.d.primitive.topology], draw = (n, many, v, first) => { if (n && many && ready(0, first)) gl.drawArraysInstanced(mode(), v, n, many) }
    const indexed = (n, many, from, base, first) => { if (n && many && ready(base, first)) { as(index.b, G.ELEMENT_ARRAY_BUFFER); const big = index.f === 'uint32'; gl.drawElementsInstanced(mode(), n, big ? G.UNSIGNED_INT : G.UNSIGNED_SHORT, index.o + from * (big ? 4 : 2), many) } }
    const args = (b, o, n) => { if (b.owed) throw { owed: `how much is drawn is worked out by the compute shader ${b.owed}, and WebGL2 has none` }; return [...new Uint32Array(b.m.buffer, o, n)] }
    return { setPipeline: q => { if (on !== q) { on = q; dirty = true } }, setBindGroup: (i, g, o) => { groups[i] = g; offsets[i] = o; dirty = true }, setVertexBuffer: (i, b, o = 0) => { verts[i] = { b, o }; dirty = true }, setIndexBuffer: (b, f, o = 0) => { index = { b, f, o } },
      setViewport: (x, y, w, h, lo, hi) => { gl.viewport(x, y, w, h); gl.depthRange(lo, hi) }, setScissorRect: (x, y, w, h) => { gl.enable(G.SCISSOR_TEST); gl.scissor(x, y, w, h) }, draw, drawIndexed: indexed, drawIndirect: (b, o) => draw(...args(b, o, 4)), drawIndexedIndirect: (b, o) => indexed(...args(b, o, 5)),
      end: () => { gl.disable(G.SCISSOR_TEST); gl.depthMask(true); gl.colorMask(true, true, true, true); for (const a of d.colorAttachments) if (a.resolveTarget) { const v = a.resolveTarget, w = Math.max(1, v.t.w >> v.mip), h = Math.max(1, v.t.h >> v.mip), from = only(a.view); blit(from, only(v), [0, 0, w, h], [0, 0, w, h]) } } } }
  const encoder = () => { const list = []
    // The words of a submit are read to the end before anything of them happens, as WebGPU does.
    const rec = names => { const q = []; return [Object.fromEntries(names.map(n => [n, (...a) => { q.push([n, a]) }])), q] }
    return { beginRenderPass: d => { const [P, q] = rec(['setPipeline', 'setBindGroup', 'setVertexBuffer', 'setIndexBuffer', 'setViewport', 'setScissorRect', 'draw', 'drawIndexed', 'drawIndirect', 'drawIndexedIndirect', 'end']); list.push(() => { const p = pass(d); try { for (const [n, a] of q) p[n](...a) } catch (e) { if (e.owed) lack(e.owed); else fail(e.message); p.end() } }); return P },
      beginComputePass: () => { let q; const groups = [], owe = () => { const n = q?.d.compute.entryPoint, all = groups.filter(Boolean); list.push(() => { for (const g of all) for (const [k, e] of g.at) if (g.writes(k)) (e.buffer ?? e.view?.t ?? {}).owed = n }) }
        return { setPipeline: p => { q = p }, setBindGroup: (i, g) => { groups[i] = g }, end() {}, dispatchWorkgroups: owe, dispatchWorkgroupsIndirect: owe } },
      copyBufferToBuffer: (a, x, b, y, n) => list.push(() => { b.m.set(a.m.subarray(x, x + n), y); touch(b, y, y + n); b.owed = a.owed }), clearBuffer: (b, o = 0, n = b.size - o) => list.push(() => { b.m.fill(0, o, o + n); touch(b, o, o + n) }),
      copyBufferToTexture: ({ buffer: b, offset: o, ...l }, to, size) => list.push(() => { writeTexture(to, b.m.subarray(o), l, size); to.texture.owed = b.owed }),
      copyTextureToBuffer: ({ texture: t, mipLevel: mip = 0, origin: [x, y, z] = [0, 0, 0] }, { buffer: b, offset: o = 0, bytesPerRow: row }, [w, h]) => list.push(() => { const [, format, type, size] = t.f; only({ t, mip, layer: z }); gl.readBuffer(G.COLOR_ATTACHMENT0); gl.pixelStorei(G.PACK_ROW_LENGTH, row / size); const A = type === G.UNSIGNED_BYTE ? Uint8Array : type === G.FLOAT ? Float32Array : type === G.HALF_FLOAT ? Uint16Array : Uint32Array, p = new A(((h - 1) * row + w * size) / A.BYTES_PER_ELEMENT); gl.readPixels(x, y, w, h, format, type, p); gl.pixelStorei(G.PACK_ROW_LENGTH, 0); let u = new Uint8Array(p.buffer); if (t.format.startsWith('bgra')) u = turned(u); b.m.set(u, o); touch(b, o, o + u.length); b.owed = t.owed }),
      copyTextureToTexture: (a, b, [w, h, n = 1]) => list.push(() => { const [x, y, z] = a.origin ?? [0, 0, 0]; b.texture.owed = a.texture.owed; if (b.texture === screen) return blit(only({ t: a.texture, mip: 0, layer: 0 }), null, [0, 0, w, h], [0, h, w, 0]); const [u, v, q] = b.origin ?? [0, 0, 0]; for (let k = 0; k < n; k++) { const from = only({ t: a.texture, mip: a.mipLevel || 0, layer: z + k }), to = only({ t: b.texture, mip: b.mipLevel || 0, layer: q + k }); blit(from, to, [x, y, x + w, y + h], [u, v, u + w, v + h], a.texture.f[4] === 'd') } }),
      finish: () => list } }
  const screen = {}
  // Asking for errors makes the page wait for the graphics card, so only the first pictures ask, where new shaders come.
  let asked = 0; const submit = lists => { for (const l of lists) for (const f of l) try { f() } catch (e) { fail(e.message) } if (asked++ < 400) for (let e, i = 0; i < 4 && (e = gl.getError()); i++) if (e !== G.CONTEXT_LOST_WEBGL) fail('WebGL2: ' + ({ [G.INVALID_ENUM]: 'a wrong name', [G.INVALID_VALUE]: 'a wrong value', [G.INVALID_OPERATION]: 'a wrong step', [G.INVALID_FRAMEBUFFER_OPERATION]: 'a wrong target', [G.OUT_OF_MEMORY]: 'no memory left' }[e] ?? e)) }
  // Done is what a fence says; it is asked now and then, as nothing here may wait.
  const done = () => { const s = gl.fenceSync(G.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); return new Promise(r => { const ask = () => { const k = s && gl.clientWaitSync(s, 0, 0); if (!s || k !== G.TIMEOUT_EXPIRED) { gl.deleteSync(s); r() } else setTimeout(ask, 2) }; ask() }) }
  const most = gl.getParameter(G.MAX_TEXTURE_SIZE), pipe = d => ({ d, getBindGroupLayout: () => ({}) })
  const device = { webgl: gl, lost: gone, lacks: null, features: new Set(wide ? ['float32-filterable'] : []), addEventListener: (_, f) => heard.push(f),
    limits: { maxTextureDimension2D: Math.min(most, 8192), maxStorageBuffersPerShaderStage: 8, maxStorageBufferBindingSize: Math.min(most, 8192) * words * 16 / 4, minUniformBufferOffsetAlignment: 256, maxComputeInvocationsPerWorkgroup: 0, maxStorageTexturesPerShaderStage: 0, maxSampledTexturesPerShaderStage: gl.getParameter(G.MAX_TEXTURE_IMAGE_UNITS), maxColorAttachments: gl.getParameter(G.MAX_DRAW_BUFFERS) },
    context: { configure() {}, getCurrentTexture: () => screen },
    createBuffer: buffer, createTexture: texture, createSampler: d => ({ sampler: sampler(d) }), createShaderModule: ({ code }) => ({ code, getCompilationInfo: async () => ({ messages: [] }) }), pushErrorScope() {}, popErrorScope: async () => null,
    createBindGroupLayout: ({ entries }) => ({ entries }), createPipelineLayout: d => d, createRenderPipeline: pipe, createRenderPipelineAsync: async d => pipe(d), createComputePipeline: pipe, createComputePipelineAsync: async d => pipe(d),
    // `turn`: which of the offsets given with the group is this one's, counted by binding.
    createBindGroup: ({ layout, entries }) => { const moving = (layout.entries ?? []).filter(e => e.buffer?.hasDynamicOffset).map(e => e.binding).sort((a, b) => a - b); return { writes: k => { const e = layout.entries?.find(e => e.binding === k); return !e || e.buffer?.type === 'storage' || !!e.storageTexture }, at: new Map(entries.map(({ binding, resource: r }) => [binding, r.buffer ? { buffer: r.buffer, offset: r.offset || 0, turn: moving.indexOf(binding) } : r.sampler ? r : { view: r }])) } },
    createCommandEncoder: encoder, queue: { submit, writeTexture, onSubmittedWorkDone: done, writeBuffer: (b, o, bytes, from = 0, n = bytes.byteLength - from) => { b.owed = undefined; b.m.set(new Uint8Array(bytes.buffer, bytes.byteOffset + from, n), o); touch(b, o, o + n) } } }
  return device
}
