#!/bin/sh
# Junta as partes e atualiza a versão dos ficheiros no index.html (evita cache antiga)
cd "$(dirname "$0")"
JS=$(md5sum app.js | cut -c1-8); CSS=$(md5sum app.css | cut -c1-8)
sed -i -E "s#app\.js(\?v=[a-f0-9]+)?\"#app.js?v=$JS\"#; s#app\.css(\?v=[a-f0-9]+)?\"#app.css?v=$CSS\"#" index.html
grep -o 'app\.\(js\|css\)?v=[a-f0-9]*' index.html
