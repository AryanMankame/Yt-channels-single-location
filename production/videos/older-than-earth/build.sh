# usage: build.sh 1a -> build/1a/film.js (body + planet maps + shared code + scene)
cd "$(dirname "$0")"; mkdir -p build/$1; [ build/maps.js -nt assets/heat.jpg ] && [ build/maps.js -nt assets/space.jpg ] || node -e "const fs=require('fs'),o={};for(const f of fs.readdirSync('assets'))if(f.endsWith('.jpg'))o[f.slice(0,-4)]=fs.readFileSync('assets/'+f,'base64');fs.writeFileSync('build/maps.js','const MAPS='+JSON.stringify(o)+';\n')"
# a scene can ask for more shared files in its first line, e.g.  // uses: beast_data place beasts
X=$(sed -n "1s/.*uses: *//p" src/$1.js | tr " " "\n" | sed "/^$/d;s|.*|src/&.js|"); cat src/human.js build/maps.js src/common.js $X src/$1.js > build/$1/film.js
