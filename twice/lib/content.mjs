import data from './archive.mjs'
import {youtubeEmbedUrl} from './youtube.mjs'
const escape=s=>String(s||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const url=s=>/^https?:\/\//i.test(s)?escape(s):''
const plain=p=>p?.rich_text?.map(x=>x.plain_text).join('')||''
async function api(path,body){
 await new Promise(resolve=>setTimeout(resolve,350))
 const r=await fetch('https://api.notion.com/v1/'+path,{headers:{Authorization:'Bearer '+process.env.NOTION_TOKEN,'Notion-Version':'2025-09-03','Content-Type':'application/json'},method:body?'POST':'GET',body:body?JSON.stringify(body):undefined})
 if(r.status===429){await new Promise(resolve=>setTimeout(resolve,Math.max(1,Number(r.headers.get('retry-after'))||1)*1000));return api(path,body)}
 if(!r.ok)throw Error('Notion '+r.status)
 return r.json()
}
async function pages(path,body){
 let rows=[],cursor
 do{
 const r=await api(path+(!body&&cursor?'?start_cursor='+cursor:''),body?{...body,start_cursor:cursor}:undefined)
 rows.push(...r.results);cursor=r.next_cursor
 }while(cursor)
 return rows
}
function rich(items=[]){
 return items.map(x=>{
 let s=escape(x.plain_text).replaceAll('\n','<br>')
 if(x.annotations?.code)s='<code>'+s+'</code>'
 if(x.annotations?.bold)s='<strong>'+s+'</strong>'
 if(x.annotations?.italic)s='<em>'+s+'</em>'
 if(x.annotations?.underline)s='<u>'+s+'</u>'
 if(x.annotations?.color?.endsWith('_background'))s='<mark>'+s+'</mark>'
 return url(x.href)?'<a href="'+url(x.href)+'">'+s+'</a>':s
 }).join('')
}
async function render(id){
 let html=''
 for(const b of await pages('blocks/'+id+'/children')){
 const k=b.type,v=b[k],tag=({heading_1:'h1',heading_2:'h2',heading_3:'h3',quote:'blockquote',callout:'blockquote',code:'pre',bulleted_list_item:'li',numbered_list_item:'li'})[k]||'p'
 const raw=v?.external?.url||v?.file?.url||v?.url
 const src=url(raw)
 const standalone=k==='paragraph'&&v?.rich_text?.length===1?v.rich_text[0].href||v.rich_text[0].text?.link?.url:null
 const youtube=youtubeEmbedUrl(raw||standalone)
 if(youtube){
  html+='<figure class="youtube-embed"><iframe src="'+escape(youtube)+'" title="YouTube video player" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></figure>'
  if(v.caption?.length)html+='<figcaption>'+rich(v.caption)+'</figcaption>'
  continue
 }
 const linked=raw||standalone
 if(linked&&url(linked)&&!['image','file','pdf','audio'].includes(k)){
  let parsed
  try{parsed=new URL(linked)}catch{}
  if(parsed&&/\.(mp4|m4v|webm)$/i.test(parsed.pathname)){
   html+='<figure class="video-embed"><video controls playsinline preload="metadata" src="'+url(linked)+'"></video></figure>';continue
  }
  if(parsed&&['paragraph','bookmark','embed','link_preview'].includes(k)){
   const label=(v.rich_text||[]).map(x=>x.plain_text).join('')||(v.caption||[]).map(x=>x.plain_text).join('')||parsed.hostname
   const lines=label.split(/\n+/).filter(Boolean)
   html+='<a class="link-card" href="'+url(linked)+'" target="_blank" rel="noopener noreferrer"><strong>'+escape(lines[0])+'</strong>'+(lines.length>1?'<span>'+escape(lines.slice(1).join(' '))+'</span>':'')+'<small>'+escape(parsed.hostname)+'</small></a>';continue
  }
 }
 if(k==='quote'){html+='<blockquote>'+rich(v.rich_text)+(b.has_children?await render(b.id):'')+'</blockquote>';continue}
 if(k==='table'){html+='<div class="table-wrap"><table><tbody>'+await render(b.id)+'</tbody></table></div>';continue}
 if(k==='table_row'){html+='<tr>'+v.cells.map(cell=>'<td>'+rich(cell)+'</td>').join('')+'</tr>';continue}
 if(k==='to_do'){html+='<p class="check-item">'+(v.checked?'✓ ':'□ ')+rich(v.rich_text)+'</p>';continue}
 if(k==='image'&&src){
  const caption=v.caption||[]
  html+='<figure><img src="'+src+'" alt="'+escape(caption.map(t=>t.plain_text).join(''))+'">'+(caption.length?'<figcaption>'+rich(caption)+'</figcaption>':'')+'</figure>'
 }
 else if(k==='divider')html+='<hr>'
 else if(k==='video'&&src&&/youtube.com\/embed\//.test(raw))html+='<iframe src="'+src+'" title="YouTube" loading="lazy" allowfullscreen></iframe>'
 else if(k==='video'&&src)html+='<video controls preload="metadata" src="'+src+'"></video>'
 else if(src)html+='<p><a href="'+src+'">'+src+'</a></p>'
 else if(v?.rich_text)html+='<'+tag+'>'+rich(v.rich_text)+'</'+tag+'>'
 if(b.has_children&&!['child_page','child_database','synced_block'].includes(k))html+=await render(b.id)
 }
 return html
}
let pending,until=0
async function live(){
 const db=await api('databases/'+process.env.NOTION_PAGE_ID)
 const source=db.data_sources[0].id
 const rows=await pages('data_sources/'+source+'/query',{filter:{and:[{property:'status',select:{equals:'Published'}},{or:[{property:'ghostId',rich_text:{is_not_empty:true}},{property:'tags',multi_select:{contains:'Life'}},{property:'tags',multi_select:{contains:'Taste'}},{property:'tags',multi_select:{contains:'Work'}}]}]}})
 const result=[]
 for(const row of rows){
 const p=row.properties,old=data.find(a=>a.id===plain(p.ghostId)),slug=plain(p.slug),title=p.title.title.map(x=>x.plain_text).join(''),date=Date.parse(p.date.date?.start)
 if(!title||!Number.isFinite(date)||date>Date.now()||!/^[a-z0-9-]+$/.test(slug)||(!old&&!p.tags.multi_select.some(x=>['Life','Work','Taste'].includes(x.name))))continue
 if(result.some(a=>a.slug===slug))throw Error('Duplicate slug: '+slug)
 const html=await render(row.id)
 result.push({slug,title,date,html,summary:plain(p.summary)||old?.summary||html.replace(/<[^>]+>/g,' ').slice(0,125),seo:plain(p.seoTitle)||title,type:[p.type.select?.name||'Post'],status:['Published'],tags:p.tags.multi_select.map(x=>x.name),cover:p.cover?.url||old?.cover||''})
 }
 return result
}
export async function load(){
 if(!process.env.NOTION_TOKEN&&!process.env.NOTION_PAGE_ID)return data.map(p=>({...p,date:Date.parse(p.date)}))
 if(!process.env.NOTION_TOKEN||!process.env.NOTION_PAGE_ID)throw Error('Set both Notion variables')
 if(!pending||Date.now()>until){until=Infinity;pending=live().then(rows=>{until=Date.now()+10000;return rows}).catch(e=>{pending=null;throw e})}
 return pending
}
