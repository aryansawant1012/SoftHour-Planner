const {buildSync}=require('esbuild')
const fs=require('node:fs')
fs.mkdirSync('dist',{recursive:true})
buildSync({
 stdin:{contents:"export * from '@supabase/supabase-js'",resolveDir:process.cwd()},
 platform:'browser',bundle:true,minify:true,format:'iife',globalName:'supabase',outfile:'dist/supabase.js'
})
fs.copyFileSync('index.html','dist/index.html')
