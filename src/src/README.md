# ShaderPocket 0.4 — experimental PWA

One build, same static dist/ on all supported browsers. No Rust or Vulkan SDK at runtime. Requires WebGL 2 for ShaderLab and WebAssembly. Unity compatibility is partial; compiler build and GPU parity have not been tested.

## Build once (GitHub Actions)
Create a repository, upload all files including .github/workflows/build.yml, then Actions → Build universal PWA → Run workflow. Download ShaderPocket-universal from Artifacts if successful. The workflow builds both C++ compilers with Emscripten. Alternatively use Linux/WSL with activated Emscripten 3.1.73, git, CMake, Node 22: `bash scripts/build-wasm.sh && npm install && npm run build`.

## Install on devices
Publish contents of dist/ on an HTTPS static host. Open same URL on each device. Edge/Chrome: install app from menu; Android: Install app; iPhone: Safari → Share → Add to Home Screen. First load online; wait for service worker installation before going offline. Browser storage may be evicted. No universal executable. No app-store package included.

## Test
Graph mode, then HLSL → Load Spatial Rift example → upload original transparent PNG → Rift slider. Screenshot reference is not original sprite. Compiler and URP compatibility need testing. Report actual build or compiler errors. Offline test: reload after service worker activation with network disabled.
