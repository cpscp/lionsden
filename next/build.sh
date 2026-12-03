#!/bin/sh
# Minifica app.js/app.css (esbuild) e atualiza a versão dos ficheiros no index.html (evita cache antiga)
cd "$(dirname "$0")"
if command -v esbuild >/dev/null 2>&1; then
  esbuild app.js --minify --target=es2020 --log-level=warning --outfile=app.min.js
  esbuild app.css --minify --log-level=warning --outfile=app.min.css
else
  cp app.js app.min.js; cp app.css app.min.css
fi
JS=$(md5sum app.min.js | cut -c1-8); CSS=$(md5sum app.min.css | cut -c1-8)
sed -i -E "s#app\.min\.js(\?v=[a-f0-9]+)?\"#app.min.js?v=$JS\"#; s#app\.min\.css(\?v=[a-f0-9]+)?\"#app.min.css?v=$CSS\"#" index.html
grep -o 'app\.min\.\(js\|css\)?v=[a-f0-9]*' index.html
# A app é a principal: gera ../index.html a partir de next/index.html com caminhos para next/
sed -E 's#(href|src)="(app\.min\.(js|css)\?v=[a-f0-9]+|logo\.svg|icon-192\.png)"#\1="next/\2"#g' index.html > ../index.html
grep -n 'next/' ../index.html | head -6
