#!/bin/sh
# Builds the browser version into site/. Needs zig, or: pip install ziglang
set -eu
cd "$(dirname "$0")/.."
zig=${ZIG:-$(command -v zig || echo "python3 -m ziglang")}
bonus="checker.c get_next_line.c get_next_line_utils.c ss.c pb.c rb.c rrb.c"

sources=$(for file in *.c; do case " $bonus " in *" $file "*) ;; *) echo "$file" ;; esac; done)
mkdir -p site
$zig cc -target wasm32-wasi -O2 -s -w $sources -o site/push_swap.wasm
cp web/index.html web/style.css web/play.js web/preview.png site
echo "Done. Try it with: python3 -m http.server --directory site"
