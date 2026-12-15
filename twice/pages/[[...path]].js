import Head from 'next/head'
import {useState} from 'react'
import published from '../lib/filter.mjs'
const site='https://www.tastelifetwice.blog',name='taste life twice',intro='삶을 두 번 음미하기 위해 글을 씁니다.'
const cats=['Taste','Life','Work']
const date=s=>new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(s).replace(/(\d+)\. (\d+)\. (\d+)\./,'$1년 $2월 $3일')
export async function getStaticPaths(){
 const {load}=await import('../lib/content.mjs')
 const posts=await load()
 return {paths:[{params:{path:[]}},...posts.map(p=>({params:{path:[p.slug]}})),...cats.map(c=>({params:{path:['tag',c.toLowerCase()]}})),{params:{path:['page','2']}}],fallback:'blocking'}
}
export async function getStaticProps({params}){
 const {load}=await import('../lib/content.mjs')
 const all=published({posts:await load(),includePages:true}).sort((a,b)=>b.date-a.date)
 const path=(params.path||[]).join('/'),post=all.find(p=>p.slug===path)||null
 if(post){const {existsSync}=await import('node:fs');post.shareCover=existsSync('public/share/'+post.slug+'.jpg')?'/share/'+post.slug+'.jpg':post.cover||'/share/default.jpg'}
 const list=all.filter(p=>p.type[0]==='Post').map(({title,date,slug,tags,html})=>({title,date,slug,tags,}))
 const cat=cats.find(c=>path.startsWith('tag/'+c.toLowerCase()))||''
 const prefix=cat?'tag/'+cat.toLowerCase():''
 const rows=list.filter(r=>!cat||r.tags.includes(cat))
 const page=path===prefix?1:Number(path.match(/(?:^|\/)page\/(\d+)$/)?.[1]||0)
 const pages=Math.max(1,Math.ceil(rows.length/13))
 if(!post && (page<1||page>pages||path!==[prefix,page>1?'page/'+page:''].filter(Boolean).join('/')))return {notFound:true,revalidate:120}
 return {props:{path,post,cat,page,pages,rows:rows.slice((page-1)*13,page*13)},revalidate:120}
}
export default function Site({path,post,cat,page,pages,rows}){
 const [list,setList]=useState([]),[search,set]=useState(false),[q,query]=useState('')
 const canonical=site+'/'+(path?path+'/':'')
 const link=n=>'/'+(cat?'tag/'+cat.toLowerCase()+'/':'')+(n>1?'page/'+n+'/':'')
 const title=post?.seo||post?.title||[cat,name,page>1?page:''].filter(Boolean).join(' · ')
 const shareImage=new URL(post?.shareCover||'/share/default.jpg',site).href
 const results=search?list.filter(p=>(p.title+' '+p.text).toLowerCase().includes(q.trim().toLowerCase())):rows
 return <><Head><title>{title}</title><link rel="canonical" href={canonical}/><meta name="description" content={post?.summary||intro}/><meta property="og:title" content={title}/><meta property="og:url" content={canonical}/><meta property="og:image" content={shareImage}/><meta property="og:image:secure_url" content={shareImage}/><meta property="og:image:type" content="image/jpeg"/><meta property="og:image:alt" content={post?.title||name}/><meta property="og:description" content={post?.summary||intro}/><meta property="og:type" content={post?"article":"website"}/><meta property="og:site_name" content={name}/><meta property="og:locale" content="ko_KR"/><meta name="twitter:card" content="summary_large_image"/><meta name="twitter:title" content={title}/><meta name="twitter:description" content={post?.summary||intro}/><meta name="twitter:image" content={shareImage}/></Head>
 <header><div><a className="brand" href="/">{name}<small>{intro}</small></a><nav>{['Home','About',...cats].map((c,i)=><a key={c} aria-current={(i===0?!post&&!cat:i===1?path==='about':cat===c||post?.tags.includes(c))?'page':undefined} href={['/','/about/'][i]||'/tag/'+c.toLowerCase()+'/'}>{c}</a>)}</nav><button aria-label={search?'검색 닫기':'검색'} onClick={()=>{if(!search)fetch('/api/search/').then(r=>r.json()).then(setList);set(!search);query('')}}>{search?'×':<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>}</button></div></header>
 <main>{search&&<input type="search" autoFocus placeholder="제목과 본문 검색" aria-label="글 검색" value={q} onChange={e=>query(e.target.value)} onKeyDown={e=>e.key==='Escape'&&set(false)}/>}
 {post&&!search?<article>{path!=='about'&&<><h1>{post.title}</h1><time>{date(post.date)}</time></>}{post.cover&&<figure className="post-cover"><img src={post.cover} alt={post.title} fetchPriority="high"/></figure>}<section dangerouslySetInnerHTML={{__html:post.html}}/><a href="/" className="back">← 전체 글</a></article>:<>
 {results.map(p=><a className="entry" key={p.slug} href={'/'+p.slug+'/'}><span>{p.title}</span><time>{date(p.date)}</time></a>)}
 {!results.length&&<p>검색 결과가 없습니다.</p>}
 {!search&&pages>1&&<div className="pager"><a href={page>1?link(page-1):undefined}>← 이전</a>{page} / {pages}<a href={page<pages?link(page+1):undefined}>다음 →</a></div>}</>}</main>
 <footer><a href="https://brunch.co.kr/@dpxadonai">Brunch</a> · <a href="https://www.linkedin.com/in/tastelife-twice">LinkedIn</a> · <a href="https://www.instagram.com/tastelife.twice">Instagram</a> · <a href="https://milin.kr">Podcast</a><small>© 2026 Myoungsung Jang. All rights reserved.</small></footer></>
}
