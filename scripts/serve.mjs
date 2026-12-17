import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root=process.argv[2],port=+process.argv[3]||8090;
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.JPG':'image/jpeg','.PNG':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.avif':'image/avif','.mp4':'video/mp4','.MP4':'video/mp4','.woff2':'font/woff2','.json':'application/json','.xml':'application/xml','.txt':'text/plain','.ico':'image/x-icon','.webmanifest':'application/manifest+json'};
http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);let f=path.join(root,p);
 if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
 if(!fs.existsSync(f)){ if(process.argv[4]==='spa'){f=path.join(root,'index.html')} else {const nf=path.join(root,'404.html'); r.writeHead(404,{'content-type':'text/html; charset=utf-8'}); return r.end(fs.existsSync(nf)?fs.readFileSync(nf):'404');} }
 const st=fs.statSync(f);const ext=path.extname(f);const range=q.headers.range;
 if(range&&/video/.test(types[ext]||'')){const [s,e]=range.replace('bytes=','').split('-');const start=+s,end=e?+e:st.size-1;r.writeHead(206,{'Content-Range':`bytes ${start}-${end}/${st.size}`,'Accept-Ranges':'bytes','Content-Length':end-start+1,'Content-Type':types[ext]});return fs.createReadStream(f,{start,end}).pipe(r);}
 r.writeHead(200,{'content-type':types[ext]||'application/octet-stream','content-length':st.size});fs.createReadStream(f).pipe(r);}).listen(port,()=>console.log('on',port));
