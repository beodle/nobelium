import published from '../../lib/filter.mjs'
import {load} from '../../lib/content.mjs'
export default async function handler(req,res){
 const posts=published({posts:await load(),includePages:false})
 res.status(200).json(posts.map(({title,slug,date,html})=>({title,slug,date,text:html.replace(/<[^>]*>/g,' ')})).sort((a,b)=>b.date-a.date))
}
