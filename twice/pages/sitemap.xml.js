import published from '../lib/filter.mjs'
import {load} from '../lib/content.mjs'
export default function Sitemap(){return null}
export async function getServerSideProps({res}){
 const all=published({posts:await load(),includePages:true})
 const paths=['','tag/life/','tag/taste/','tag/work/',...all.map(x=>x.slug+'/')]
 res.setHeader('Content-Type','application/xml; charset=utf-8')
 res.setHeader('Cache-Control','public, s-maxage=120')
 res.end('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(p=>'<url><loc>https://www.tastelifetwice.blog/'+p+'</loc></url>').join('')+'</urlset>')
 return {props:{}}
}
