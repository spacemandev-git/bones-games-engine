// node bend.mjs intro.mp4 FOLDER: the same film turned, without sound, and damaged in all the ways that happen
import fs from 'node:fs';const [,,from,to]=process.argv,film=fs.readFileSync(from);
const find=(b,path,o=0,e=b.length)=>{const [name,...rest]=path.split('/');const [n,k='0']=name.split(':');let i=0;while(o<e-7){const s=b.readUInt32BE(o),t=b.toString('latin1',o+4,o+8);if(t==n&&i++==+k)return rest.length?find(b,rest.join('/'),o+8,o+s):[o,s];o+=s}throw Error(path)};
const put=(name,b)=>fs.writeFileSync(`${to}/${name}`,b);const copy=()=>Buffer.from(film);
for(const [deg,m] of [[90,[0,1,-1,0,360,0]],[180,[-1,0,0,-1,640,360]],[270,[0,-1,1,0,0,640]]]){const b=copy(),[o]=find(b,'moov/trak:0/tkhd');const q=o+48;[0,1,3,4,6,7].forEach((k,i)=>b.writeInt32BE(m[i]*65536,q+k*4));put(`turn${deg}.mp4`,b)}
{const b=copy(),[o]=find(b,'moov/trak:1');b.write('free',o+4,'latin1');put('nosound.mp4',b)}
{const b=copy(),[o]=find(b,'moov/trak:0');b.write('free',o+4,'latin1');put('nofilm.mp4',b)}
{const b=copy(),[o]=find(b,'moov');b.write('free',o+4,'latin1');put('nomoov.mp4',b)}
{const b=copy(),[o,s]=find(b,'mdat');for(let i=o+8+(s>>1);i<o+8+(s>>1)+3000;i++)b[i]=(i*7919)&255;put('hole.mp4',b);put('half.mp4',film.subarray(0,o+(s>>1)))}
{const b=copy(),[o,s]=find(b,'mdat');b.fill(0xa5,o+8);put('noise.mp4',b)}
put('empty.mp4',Buffer.alloc(0));put('text.mp4',Buffer.from('this is no film\n'.repeat(500)));put('cut.mp4',film.subarray(0,900));
{const b=copy(),i=b.indexOf('avc1',find(b,'moov')[0]);b.write('zz99',i,'latin1');put('strange.mp4',b)}
{const b=copy();for(let i=0;i<400;i++)b[40+(i*7907)%5600]=(i*31)&255;put('moovnoise.mp4',b)}
