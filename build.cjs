const {buildSync}=require('esbuild')
const fs=require('node:fs')
fs.mkdirSync('dist',{recursive:true})
buildSync({
 stdin:{contents:"export * from '@supabase/supabase-js'",resolveDir:process.cwd()},
 platform:'browser',bundle:true,minify:true,format:'iife',globalName:'supabase',outfile:'dist/supabase.js'
})
fs.copyFileSync('index.html','dist/index.html')

for(const file of ['manifest.webmanifest','SoftHour.js'])fs.copyFileSync(file,'dist/'+file)
for(const [size,png] of Object.entries(require('./icons.json')))fs.writeFileSync('dist/icon-'+size+'.png',Buffer.from(png,'base64'))
const hash=require('node:crypto').createHash('sha256')
for(const file of fs.readdirSync('dist').sort())if(file!=='sw.js')hash.update(fs.readFileSync('dist/'+file))
fs.writeFileSync('dist/sw.js',fs.readFileSync('sw.js','utf8').replace('__BUILD__',hash.digest('hex').slice(0,16)))
