const fs = require('fs');
const ts = require('typescript');
function load(f){const src=fs.readFileSync('C:/Users/HYDROFOLLIES/confettis-cake/src/i18n/locales/'+f+'.ts','utf8');
 const out=ts.transpileModule(src,{compilerOptions:{module:'commonjs'}}).outputText;const m={exports:{}};new Function('module','exports','require',out)(m,m.exports,require);return m.exports.default||Object.values(m.exports)[0];}
function flat(o,p='',r={}){for(const k in o){const v=o[k];const key=p?p+'.'+k:k;if(v&&typeof v==='object')flat(v,key,r);else r[key]=v;}return r;}
const fr=flat(load('fr'));
for(const l of ['en','de','es','it','pt']){const x=flat(load(l));const miss=Object.keys(fr).filter(k=>!(k in x));console.log(l,miss.length);if(l==='en')fs.writeFileSync('C:/Users/HYDROFOLLIES/miss_en.json',JSON.stringify(miss,null,0));}
