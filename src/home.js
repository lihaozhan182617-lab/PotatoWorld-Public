import {profile,works} from './portfolio.js';
const byId=id=>document.getElementById(id);
byId('signature').textContent=profile.name;
byId('bio').textContent=profile.bio;
if(profile.email){
  byId('contact').hidden=false;
  byId('contact').href='mailto:'+profile.email;
}
for(const [image,title,tag,description,note] of works){
 const article=document.createElement('article');
 article.innerHTML=`<img loading="lazy" src="./mac/${image}.webp" alt="${title}"><small>${tag}</small><h3>${title}</h3><p>${description}</p><details><summary>制作手记</summary><p>${note}</p></details>`;
 if(image==='books'||image==='room'){
   const jump=document.createElement('a');
   jump.href=image==='books'?'./room.html?view=lower':'./room.html';
   jump.textContent=image==='books'?'去书架翻书　↗':'进入书房　↗';
   article.querySelector('details').append(jump);
 }
 byId('cards').append(article);
}
