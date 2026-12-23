// Builds one triangle and a scene with two of it, traces three rays in a compute shader, and says what they hit.
#include <webgpu/wgpu_rays.h>
#include <stdio.h>
#include <string.h>
static WGPUAdapter A; static WGPUDevice D; static int bad, ready;
static void oa(WGPURequestAdapterStatus s, WGPUAdapter a, WGPUStringView m, void *u, void *v) { A = a; }
static void od(WGPURequestDeviceStatus s, WGPUDevice d, WGPUStringView m, void *u, void *v) { D = d; if (!d) printf("device: %.*s\n", (int)m.length, m.data); }
static void oe(WGPUDevice const *d, WGPUErrorType t, WGPUStringView m, void *u, void *v) { bad = 1; printf("GPU error: %.*s\n", (int)m.length, m.data); }
static void om(WGPUMapAsyncStatus s, WGPUStringView m, void *u, void *v) { ready = 1; }
int main(void) {
  WGPUInstance I = wgpuCreateInstance(NULL); wgpuInstanceRequestAdapter(I, NULL, (WGPURequestAdapterCallbackInfo){ .mode = WGPUCallbackMode_AllowSpontaneous, .callback = oa });
  WGPUFeatureName f = (WGPUFeatureName)WGPUNativeFeature_RayQuery; if (!A || !wgpuAdapterHasFeature(A, f)) { puts("no ray tracing on this GPU"); return 2; }
  wgpuAdapterRequestDevice(A, &(WGPUDeviceDescriptor){ .requiredFeatureCount = 1, .requiredFeatures = &f, .uncapturedErrorCallbackInfo = { .callback = oe } }, (WGPURequestDeviceCallbackInfo){ .mode = WGPUCallbackMode_AllowSpontaneous, .callback = od }); if (!D) return 1;
  WGPUQueue Q = wgpuDeviceGetQueue(D); float v[] = { -1, -1, 0, 1, -1, 0, 0, 1, 0 }; uint32_t ix[] = { 0, 1, 2 };
  WGPUBuffer vb = wgpuDeviceCreateBuffer(D, &(WGPUBufferDescriptor){ .size = sizeof v, .usage = WGPUBufferUsage_CopyDst | WGPUBufferUsage_Vertex | WGPUBufferUsage_BlasInput }); wgpuQueueWriteBuffer(Q, vb, 0, v, sizeof v);
  WGPUBuffer ib = wgpuDeviceCreateBuffer(D, &(WGPUBufferDescriptor){ .size = sizeof ix, .usage = WGPUBufferUsage_CopyDst | WGPUBufferUsage_Index | WGPUBufferUsage_BlasInput }); wgpuQueueWriteBuffer(Q, ib, 0, ix, sizeof ix);
  WGPUBuffer out = wgpuDeviceCreateBuffer(D, &(WGPUBufferDescriptor){ .size = 48, .usage = WGPUBufferUsage_Storage | WGPUBufferUsage_CopySrc }), map = wgpuDeviceCreateBuffer(D, &(WGPUBufferDescriptor){ .size = 48, .usage = WGPUBufferUsage_MapRead | WGPUBufferUsage_CopyDst });
  WGPUBlas bl = wgpuDeviceCreateBlas(D, &(WGPUBlasDescriptor){ .vertexCount = 3, .indexCount = 3, .opaque = 1 }); WGPUTlas tl = wgpuDeviceCreateTlas(D, 2);
  const char *w = "enable wgpu_ray_query; @group(0) @binding(0) var a: acceleration_structure; @group(0) @binding(1) var<storage, read_write> o: array<vec4f, 3>;\n@compute @workgroup_size(3) fn main(@builtin(local_invocation_index) i: u32) { var q: ray_query; rayQueryInitialize(&q, a, RayDesc(0u, 0xffu, 0.0, 100.0, vec3f(f32(i) * 10.0, 0.0, 5.0), vec3f(0.0, 0.0, -1.0))); while (rayQueryProceed(&q)) {} let h = rayQueryGetCommittedIntersection(&q); o[i] = vec4f(f32(h.kind), select(-1.0, h.t, h.kind != 0u), f32(h.instance_custom_data), h.barycentrics.x); }";
  WGPUShaderSourceWGSL s = { .chain = { .sType = WGPUSType_ShaderSourceWGSL }, .code = { w, strlen(w) } }; WGPUShaderModule m = wgpuDeviceCreateShaderModule(D, &(WGPUShaderModuleDescriptor){ .nextInChain = &s.chain });
  WGPUBindGroupLayoutEntryTlas lt = { { .sType = WGPUSType_BindGroupLayoutEntryTlas } }; WGPUBindGroupLayoutEntry le[] = { { .nextInChain = &lt.chain, .binding = 0, .visibility = WGPUShaderStage_Compute }, { .binding = 1, .visibility = WGPUShaderStage_Compute, .buffer = { .type = WGPUBufferBindingType_Storage } } };
  WGPUBindGroupLayout l = wgpuDeviceCreateBindGroupLayout(D, &(WGPUBindGroupLayoutDescriptor){ .entryCount = 2, .entries = le });
  WGPUBindGroupEntryTlas et = { { .sType = WGPUSType_BindGroupEntryTlas }, tl }; WGPUBindGroupEntry e[] = { { .nextInChain = &et.chain, .binding = 0 }, { .binding = 1, .buffer = out, .size = 48 } };
  WGPUBindGroup g = wgpuDeviceCreateBindGroup(D, &(WGPUBindGroupDescriptor){ .layout = l, .entryCount = 2, .entries = e });
  WGPUComputePipeline p = wgpuDeviceCreateComputePipeline(D, &(WGPUComputePipelineDescriptor){ .layout = wgpuDeviceCreatePipelineLayout(D, &(WGPUPipelineLayoutDescriptor){ .bindGroupLayoutCount = 1, .bindGroupLayouts = &l }), .compute = { .module = m, .entryPoint = { "main", 4 } } });
  WGPUCommandEncoder c = wgpuDeviceCreateCommandEncoder(D, NULL); WGPUTlasInstance in[] = { { bl, { 1,0,0,0, 0,1,0,0, 0,0,1,0 }, 7, 255 }, { bl, { 1,0,0,10, 0,1,0,0, 0,0,1,-3 }, 9, 255 } };
  wgpuCommandEncoderBuildAccelerationStructures(c, 1, &(WGPUBlasBuild){ bl, vb, 12, 0, ib, 0 }, tl, 2, in);
  WGPUComputePassEncoder cp = wgpuCommandEncoderBeginComputePass(c, NULL); wgpuComputePassEncoderSetPipeline(cp, p); wgpuComputePassEncoderSetBindGroup(cp, 0, g, 0, NULL); wgpuComputePassEncoderDispatchWorkgroups(cp, 1, 1, 1); wgpuComputePassEncoderEnd(cp);
  wgpuCommandEncoderCopyBufferToBuffer(c, out, 0, map, 0, 48); WGPUCommandBuffer cb = wgpuCommandEncoderFinish(c, NULL); wgpuQueueSubmit(Q, 1, &cb);
  wgpuBufferMapAsync(map, WGPUMapMode_Read, 0, 48, (WGPUBufferMapCallbackInfo){ .mode = WGPUCallbackMode_AllowSpontaneous, .callback = om }); while (!ready) wgpuDevicePoll(D, 1, NULL); const float *r = wgpuBufferGetConstMappedRange(map, 0, 48);
  for (int i = 0; i < 3; i++) printf("ray %d: kind %g, distance %g, instance %g\n", i, r[i*4], r[i*4+1], r[i*4+2]);
  int ok = !bad && r[1] == 5 && r[2] == 7 && r[5] == 8 && r[6] == 9 && r[8] == 0; puts(ok ? "ray tracing works" : "WRONG"); return !ok;
}
