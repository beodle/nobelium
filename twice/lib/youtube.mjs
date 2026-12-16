export function youtubeEmbedUrl(value){
 try{
  const u=new URL(value)
  if(!['https:','http:'].includes(u.protocol))return null
  const host=u.hostname.toLowerCase(),parts=u.pathname.split('/').filter(Boolean)
  let id
  if(['youtu.be','www.youtu.be'].includes(host))id=parts[0]
  else if(['youtube.com','www.youtube.com','m.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'].includes(host)){
   if(['embed','shorts','live'].includes(parts[0]))id=parts[1]
   else if(parts[0]==='watch')id=u.searchParams.get('v')
  }
  if(!/^[A-Za-z0-9_-]{11}$/.test(id||''))return null
  const embed=new URL('https://www.youtube-nocookie.com/embed/'+id)
  const start=u.searchParams.get('start')||u.searchParams.get('t')
  if(start){
   const m=/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(start)
   const seconds=/^\d+$/.test(start)?Number(start):m?Number(m[1]||0)*3600+Number(m[2]||0)*60+Number(m[3]||0):0
   if(seconds>0)embed.searchParams.set('start',String(seconds))
  }
  return embed.href
 }catch{return null}
}
