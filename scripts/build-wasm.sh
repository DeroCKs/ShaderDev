#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
command -v emcmake >/dev/null || { echo 'Activate Emscripten SDK first'; exit 1; }
mkdir -p .build public/compiler
fetch(){ if [ ! -d ".build/$1/.git" ]; then git clone --depth 1 --branch "$3" "$2" ".build/$1"; fi; }
fetch glslang https://github.com/KhronosGroup/glslang.git 15.1.0
fetch spirv-cross https://github.com/KhronosGroup/SPIRV-Cross.git vulkan-sdk-1.4.304.1
flags='-sMODULARIZE=1 -sEXPORT_ES6=1 -sINVOKE_RUN=0 -sEXIT_RUNTIME=0 -sALLOW_MEMORY_GROWTH=1 -sFORCE_FILESYSTEM=1 -sEXPORTED_RUNTIME_METHODS=FS,callMain -sENVIRONMENT=worker'
emcmake cmake -S .build/glslang -B .build/glslang-build -DCMAKE_BUILD_TYPE=Release -DENABLE_OPT=OFF -DENABLE_HLSL=ON -DENABLE_GLSLANG_BINARIES=ON -DGLSLANG_TESTS=OFF -DCMAKE_EXECUTABLE_SUFFIX=.js "-DCMAKE_EXE_LINKER_FLAGS=$flags"
cmake --build .build/glslang-build --target glslang-standalone -j 4
emcmake cmake -S .build/spirv-cross -B .build/cross-build -DCMAKE_BUILD_TYPE=Release -DSPIRV_CROSS_ENABLE_TESTS=OFF -DSPIRV_CROSS_CLI=ON -DCMAKE_EXECUTABLE_SUFFIX=.js "-DCMAKE_EXE_LINKER_FLAGS=$flags"
cmake --build .build/cross-build --target spirv-cross -j 4
for pair in 'glslang-build glslang' 'cross-build spirv-cross'; do
 read -r dir name <<< "$pair"
 js=$(find ".build/$dir" -name "$name.js" -o -name "${name}Validator.js" | head -1)
 test -n "$js"; cp "$js" "public/compiler/$name.mjs"; cp "${js%.js}.wasm" public/compiler/
done
cp .build/glslang/LICENSE.txt public/compiler/glslang-LICENSE.txt
cp .build/spirv-cross/LICENSE public/compiler/spirv-cross-LICENSE.txt
