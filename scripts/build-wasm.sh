
#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

command -v emcmake >/dev/null || {
    echo "Activate Emscripten SDK first"
    exit 1
}

mkdir -p .build public/compiler

fetch() {
    if [ ! -d ".build/$1/.git" ]; then
        git clone --depth 1 --branch "$3" "$2" ".build/$1"
    fi
}

fetch glslang https://github.com/KhronosGroup/glslang.git 15.1.0
fetch spirv-cross https://github.com/KhronosGroup/SPIRV-Cross.git vulkan-sdk-1.4.304.1

flags='-sMODULARIZE=1 -sEXPORT_ES6=1 -sINVOKE_RUN=0 -sEXIT_RUNTIME=0 -sALLOW_MEMORY_GROWTH=1 -sFORCE_FILESYSTEM=1 -sEXPORTED_RUNTIME_METHODS=FS,callMain -sENVIRONMENT=worker'

emcmake cmake \
    -S .build/glslang \
    -B .build/glslang-build \
    -DCMAKE_BUILD_TYPE=Release \
    -DENABLE_OPT=OFF \
    -DENABLE_HLSL=ON \
    -DENABLE_GLSLANG_BINARIES=ON \
    -DGLSLANG_TESTS=OFF \
    -DCMAKE_EXECUTABLE_SUFFIX=.js \
    "-DCMAKE_EXE_LINKER_FLAGS=$flags"

cmake --build .build/glslang-build \
    --target glslang-standalone -j 4

emcmake cmake \
    -S .build/spirv-cross \
    -B .build/cross-build \
    -DCMAKE_BUILD_TYPE=Release \
    -DSPIRV_CROSS_ENABLE_TESTS=OFF \
    -DSPIRV_CROSS_CLI=ON \
    -DCMAKE_EXECUTABLE_SUFFIX=.js \
    "-DCMAKE_EXE_LINKER_FLAGS=$flags"

cmake --build .build/cross-build \
    --target spirv-cross -j 4

copy_compiler() {
    local dir="$1"
    local name="$2"
    local js=""
    local wasm=""

    echo "Searching compiler files in $dir"

    find "$dir" -type f \
        \( -name "*.js" -o -name "*.wasm" \)

    js=$(find "$dir" -type f \
        -name "$name.js" -print -quit)

    if [ -z "$js" ]; then
        js=$(find "$dir" -type f \
            -name "${name}Validator.js" -print -quit)
    fi

    wasm=$(find "$dir" -type f \
        -name "$name.wasm" -print -quit)

    if [ -z "$wasm" ]; then
        wasm=$(find "$dir" -type f \
            -name "${name}Validator.wasm" -print -quit)
    fi

    if [ -z "$js" ] || [ -z "$wasm" ]; then
        echo "ERROR: Compiler output missing: $name"
        exit 1
    fi

    echo "JS: $js"
    echo "WASM: $wasm"

    cp "$js" "public/compiler/$name.mjs"
    cp "$wasm" "public/compiler/$name.wasm"

    # Preserve the original WASM filename as well.
    if [ "$(basename "$wasm")" != "$name.wasm" ]; then
        cp "$wasm" "public/compiler/$(basename "$wasm")"
    fi
}

copy_compiler .build/glslang-build glslang
copy_compiler .build/cross-build spirv-cross

cp .build/glslang/LICENSE.txt \
    public/compiler/glslang-LICENSE.txt

cp .build/spirv-cross/LICENSE \
    public/compiler/spirv-cross-LICENSE.txt

echo "Compiler files ready:"
ls -lh public/compiler

echo "WASM BUILD SUCCESS"
