export function tripDTO(t){const x=t.toObject?t.toObject():t; return {...x,id:String(x._id),userId:String(x.userId),stops:(x.stops||[]).map(s=>({...s,id:String(s._id),activities:(s.activities||[]).map(a=>({...a,id:String(a._id)}))}))};}
export function userDTO(u){const x=u.toObject?u.toObject():u; return {id:String(x._id),name:x.name,email:x.email,createdAt:x.createdAt};}
