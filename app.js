'use strict';
const $ = selector => document.querySelector(selector);
const search = $('#search');
const details = $('#details');
const tabs = {recipes:'Recipes', items:'Items & blocks', cooking:'Cooking', skills:'Skills', saved:'Saved'};
const lists = {recipes:guide.recipes, items:guide.items, cooking:guide.foods, skills:guide.skills};
const itemByName = new Map(guide.items.map(item=>[item.name,item]));
let tab = '', filter = 'All', active = '', saved = new Set();
let slotA = 'cooked_beef', slotB = 'golden_apple';
try {saved = new Set(JSON.parse(localStorage.getItem('keeper-stars') || '[]'));} catch {}
const iconNames = {Mining:'octarine_pickaxe', Melee:'scarlet_sword', Vitality:'gloam_heart', Cooking:'dish', Running:'tin_boots', Ranged:'burrower_fang', Gardening:'glowcap', Fishing:'shardbloom'};
const stationInfo = {'Ooze Statue':'Use a Gloam Heart on the statue north of the Core.', 'Burrower Statue':'Use a Burrower Fang on the statue east of the Core.', 'Summoner Statue':'Use a Lich Sigil on the statue west of the Core.'};
const colors = {
    'Copper Ingot':['#a05032','#e5905e','#ffceb0'],'Gold Ingot':['#b67c10','#ffcc34','#fff7a5'],
    'Lapis Lazuli':['#244299','#3379ed','#97d6ff'],'Cobbled Deepslate':['#3c4658','#66758a','#98a6bd'],
    'Slime Block':['#248860','#69ce70','#b3f19e'],'any planks':['#795034','#bf894f','#f6d796'],
    Stick:['#77482b','#bf8351','#eeb171']
};
const symbols = {};
// Small hand-drawn material symbols distinguish the cells in a crafting pattern.
for (const [name,palette] of Object.entries(colors)) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 12;
    const pen = canvas.getContext('2d');
    const fill = (x,y,w,h,i)=>{pen.fillStyle=palette[i];pen.fillRect(x,y,w,h);};
    if(name==='Stick'){
        for(let i=0;i<9;i++){fill(1+i,9-i,2,2,0);fill(1+i,9-i,1,1,i%3?1:2);}
    } else if(name.endsWith('Ingot')){
        for(let i=0;i<4;i++) fill(1+i,6-i,7,4,i<3?0:1);
        fill(1,6,7,2,1);fill(2,5,7,2,2);fill(3,4,7,1,2);fill(5,3,5,1,2);fill(1,7,2,1,2);
    } else if(name==='Lapis Lazuli'){
        for(let i=0;i<5;i++){fill(5-i,i+1,3+2*i,10-2*i,0);fill(5-i,i+1,2+2*i,8-2*i,1);}
        fill(4,3,2,3,2);fill(3,5,1,2,2);
    } else {
        fill(1,1,10,10,0);fill(1,1,9,9,1);fill(1,1,9,1,2);fill(1,2,1,8,2);
        if(name==='Slime Block'){fill(4,4,4,4,0);fill(4,4,3,3,1);}
        else for(let i=0;i<3;i++){fill(1,4+i*3,10,1,0);fill(i%2?3:7,2+i*3,1,2,0);fill(2+i,2+i*3,2,1,2);}
    }
    symbols[name]=canvas.toDataURL();
}
function icon(name, fallback){
    const id=itemByName.get(name)?.id || iconNames[name] || fallback;
    const src=symbols[name] || (id && `icons/${id}.png`);
    return src ? `<img class="icon" alt="" src="${src}">` : '';
}
function star(key){
    const on=saved.has(key);
    return `<button type="button" class="star" data-save="${key}" aria-label="${on?'Remove from saved':'Save entry'}" aria-pressed="${on}">${on?'★':'☆'}</button>`;
}
const href=(type,entry)=>`#${type}/${entry.id}`;
function craft(r){
    const cells=r.grid ? r.grid.flat().concat(Array(9-r.grid.length*3).fill('')) : [];
    if(!cells.length) return '';
    return `<div class="craft"><div class="board" role="img" aria-label="${cells.map(n=>n || 'empty').join(', ')}">${cells.map(n=>`<div class="cell" title="${n||'Empty'}">${icon(n)}</div>`).join('')}</div><span class="yield" aria-hidden="true"></span><div class="output">${icon(r.name)}${r.count>1?`<b>${r.count}</b>`:''}</div></div>`;
}
const materials=r=>Object.entries(r.ingredients).map(([name,n])=>`${n} × ${name}`).join(' · ');
const baseEffects=f=>f.effects.map(([name,n])=>name+roman(n)).join(' · ') || 'Flower effect';
function card(type,e){
    let tag,desc,image,grid='';
    if(type==='recipes'){
        tag=e.station;
        desc=materials(e);
        grid=craft(e);
        if(!grid)image=icon(e.name,e.station.endsWith('Statue')?'statue':null);
    } else if(type==='items'){
        tag=e.kind;
        desc=e.source;
        image=icon(e.name);
    } else if(type==='skills'){
        tag='8 talents';
        desc=e.passive;
        image=icon(e.name);
    } else {
        tag=e.rarity+' · '+e.hunger+' hunger';
        desc=baseEffects(e);
        image=icon(e.name);
    }
    const key=type+'/'+e.id;
    return `<article class="card"><a href="#${key}"><div class="row">${image||''}<div><span class="kicker">${tag}</span><h3>${e.count>1?e.count+' × ':''}${e.name}</h3></div></div>${grid}<p class="sub ${grid?'':'desc'}">${desc}</p></a>${star(key)}</article>`;
}
const roman=n=>['','',' II',' III',' IV',' V'][n] || '';
const duration=ticks=>{
    const seconds=Math.floor(ticks/20);
    return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
};
const bonuses={
    'Melee Damage':['+5%','+10%'],'Damage':['+3%','+6%'],'Ranged Damage':['+5%','+10%'],
    'Flat Armor':['+1','+2'],'Armor Bonus':['+10%'],'Boss Protection':['10% less damage'],
    'Boss Damage':['+10%'],'Attack Speed':['+5%','+10%'],'Crit Chance':['+5 points'],
    'Crit Damage':['+0.15','+0.30'],'Regeneration Bonus':['+20%'],'Life On Hit':['½ heart','1 heart'],
    'Thorns':['½ heart'],'Knockback':['15% chance'],'Ranged Charge':['5% faster','10% faster'],
    'Extra Fish':['+5%','+10%'],'Sprint Efficiency':['15% less exhaustion'],
    'Healing Aura':['½ heart every 3s'],'Weapon Damage Aura':['+5%']
};
function effects(entries){
    return entries.map(([name,n,time])=>{
        const bonus=bonuses[name]?.[n-1];
        const bad=['Hunger','Poison','Nausea'].includes(name);
        return `<div class="line ${bad?'negative':''}"><span>${name}${roman(n)}${bonus?' · '+bonus:''}</span><b>${duration(time)}</b></div>`;
    }).join('');
}
const food=id=>guide.foods.find(f=>f.id===id);
function calculate(a,b){
    const buffs=new Map();
    for(const [name,n,t] of a.effects.concat(b.effects)){
        const old=buffs.get(name);
        if(!old) buffs.set(name,[name,n,t]);
        else {
            const winner=(n>old[1] || (n===old[1] && t>old[2])) ? [name,n,t] : old;
            buffs.set(name,[name,winner[1],winner[2]*3]);
        }
    }
    const pair=[a.id,b.id];
    if(pair.includes('cooked_beef') && pair.includes('golden_apple')) buffs.set('aura',['Weapon Damage Aura',1,1200]);
    const rarity=[a.rarity,b.rarity].includes('epic')?'epic':[a.rarity,b.rarity].includes('rare')?'rare':'common';
    const multiplier={common:1,rare:1.3,epic:1.6}[rarity];
    return {rarity, hunger:Math.round((a.hunger+b.hunger)*1.25),sat:Math.round((a.sat+b.sat)*12.5)/10,
        buffs:[...buffs.values()].map(([name,n,t])=>[name,n,Math.round(t*multiplier)]),stew:pair.includes('suspicious_stew')};
}
function renderDish(){
    const a=food(slotA),b=food(slotB);
    const dish=calculate(a,b);
    $('#dishResult').innerHTML=`<div class="row" style="gap:15px">${icon('Dish')}<div><strong>${a.name}${a===b?'':' & '+b.name} Stew</strong><p class="kicker">${dish.rarity} · ${dish.hunger} hunger · ${dish.sat} saturation</p></div></div>${effects(dish.buffs)}
        ${dish.stew?'<p>The stew’s flower adds its own effect. A matching effect can change the duration shown.</p>':''}
        ${dish.buffs.some(([n])=>n.includes('Aura'))?'<p class="sub">Auras affect you and living teammates within six blocks.</p>':''}`;
}
function kitchen(){
    const select=(label,id,selected)=>`<label>${label}<select id="${id}">${guide.foods.map(f=>`<option value="${f.id}" ${selected===f.id?'selected':''}>${f.name}</option>`).join('')}</select></label>`;
    return `<div class="dish" id="pot"><div><h3>Cooking Pot</h3><div class="pair">${select('First ingredient','first',slotA)}${select('Second ingredient','second',slotB)}</div><p class="sub">Use one of each ingredient, or the same one twice. Matching effects triple the stronger effect’s duration. Results use default settings before skill bonuses.</p><p><a class="link" href="#recipes/cooking_pot">How to craft the pot</a></p></div><div aria-live="polite" id="dishResult"></div></div>`;
}
function stats(obj){
    return `<div class="stats">${Object.entries(obj).map(([label,value])=>`<div><span>${label}</span>${value}</div>`).join('')}</div>`;
}
function itemLink(name){
    const item=itemByName.get(name);
    return item?`<a class="link" href="${href('items',item)}">${name}</a>`:name;
}
function recipeDetails(e){
    const item=itemByName.get(e.name);
    return craft(e)+`<h3>Ingredients</h3>`+Object.entries(e.ingredients).map(([name,n])=>`<div class="line"><div class="row">${icon(name)}${itemLink(name)}</div><b>× ${n}</b></div>`).join('')+
    stats({Output:`${e.count} × ${e.name}`,...(e.seconds?{'Cook time':e.seconds+' s',XP:e.xp}:{})})+
    (stationInfo[e.station]?`<p>${stationInfo[e.station]} Right-click the powered statue and choose this recipe.</p>`:'')+
    (item?`<p class="entries">${item.notes}</p><div class="actions"><a class="action" href="${href('items',item)}">View item</a>${e.id==='cooking_pot'?'<a class="action" href="#cooking">Try a dish</a>':''}</div>`:'');
}
function itemDetails(e){
    const makes=guide.recipes.filter(r=>r.name===e.name);
    const used=guide.recipes.filter(r=>Object.hasOwn(r.ingredients,e.name));
    const ingredient=guide.foods.find(f=>f.name===e.name);
    const links=(label,rs)=>rs.length?`<h3>${label}</h3>`+rs.map(r=>`<a class="line" href="${href('recipes',r)}"><span>${r.name}</span><span>${r.station}</span></a>`).join(''):'';
    return `<p class="explain">${e.notes}</p><h3>How to get it</h3><p>${e.source}</p>${stats(e.stats)}${links('Recipes',makes)}${links('Used in',used)}
    ${ingredient?`<a class="action" href="${href('cooking',ingredient)}">Ingredient effects</a>`:''}
    ${['dish','cooking_pot'].includes(e.id)?'<a class="action" href="#cooking">Explore dish combinations</a>':''}
    <p class="sub desc">keeper:${e.id}</p>`;
}
function skillDetails(e){
    return `<h3>Earn mastery</h3><p>${e.training}</p>${stats({'Mastery for next level':e.bar})}<h3>Passive bonus</h3><p>${e.passive}</p>
    <h3>Talent tree</h3><p class="sub">Spend 5 points in a talent to open the tier below in its column. Ranks are uncapped.</p>
    <div class="tree">${e.talents.map(([tier,col,name,effect])=>`<section><span class="kicker">Tier ${tier} · Column ${col}</span><h3>${name}</h3><p>${effect}</p></section>`).join('')}</div>`+
    (e.id==='mining'?'<h3>Archaeologist finds</h3><p>Each discovery yields one item. Coal 25%, diamond 2%, emerald 4%, iron nugget 25%, gold nugget 17%, redstone dust 17%, slimeball 10%.</p>':'');
}
function foodDetails(e){
    return stats({'Hunger':e.hunger,'Saturation':e.sat,'Rarity':e.rarity})+'<h3>Base effects</h3>'+ (effects(e.effects)||'<p>Depends on the flower used to make the stew.</p>')+
        (['pufferfish','poisonous_potato'].includes(e.id)?'<p class="entries">Immunity requires Keeper Dimension. The harmful effects still apply.</p>':'')+
        `<div class="actions"><button class="action" data-food="${e.id}">Use in Cooking Pot</button></div>`;
}
const detailViews={recipes:recipeDetails,items:itemDetails,skills:skillDetails,cooking:foodDetails};
function modal(type,entry){
    active=type+'/'+entry.id;
    const label=entry.station||entry.mod||(type==='skills'?'Skill tree':'Ingredient');
    details.innerHTML=`<div class="inside"><div class="modalbar"><div class="row">${icon(entry.name)}<div><span class="kicker">${label}</span><h2 id="dialog-title">${entry.name}</h2></div></div><div class="actions">${star(active)}<button class="close" aria-label="Close">×</button></div></div>${detailViews[type](entry)}</div>`;
    if(!details.open)details.showModal();
    details.scrollTop=0;
    document.body.style.overflow='hidden';
}
function group(type,e){
    if(type==='recipes') return e.station.endsWith('Statue')?'Statues':e.station;
    if(type==='items') return e.kind;
    if(type==='cooking')return e.rarity==='rare'?'Rare':'Common';
    return '';
}
function render(){
    const query=search.value.trim().toLowerCase();
    $('#clear').hidden=!search.value;
    $('kbd').hidden=!!search.value;
    $('#total').textContent=saved.size;
    document.querySelectorAll('header a').forEach(a=>a.classList.toggle('current',!query&&a.hash==='#'+tab&&!a.classList.contains('brand')));
    let count=0,html='';
    const global=!!query || tab==='saved';
    for(const [type,all] of Object.entries(lists)){
        if(!global && type!==tab)continue;
        const entries=all.filter(e=>{
            if(query) {
                const text=JSON.stringify(e).toLowerCase()+(e.id==='cooked_beef'?' steak':'');
                return query.split(/\s+/).every(word=>text.includes(word));
            }
            return tab==='saved'?saved.has(type+'/'+e.id):filter==='All'||group(type,e)===filter;
        });
        count+=entries.length;
        if(!entries.length)continue;
        if(global)html+=`<h3 class="section-heading">${tabs[type]} <span class="count">${entries.length}</span></h3>`;
        html+=`<div class="grid">${entries.map(e=>card(type,e)).join('')}</div>`;
    }
    const heading=query?'Search results':tabs[tab];
    let intro=`<div class="heading"><h2>${heading}</h2><span class="count" aria-live="polite">${count} ${query||tab==='saved'?(count===1?'entry':'entries'):({cooking:'ingredients',skills:'skills',items:'items',recipes:'recipes'})[tab]}</span></div>`;
    if(!global && tab==='cooking')intro+=kitchen()+'<p class="explain">Fill the pot from the top or sides and collect dishes below. Each dish takes 5 seconds by default. Glowcap, Emberroot and Shardbloom grow in Keeper Dimension.</p>';
    if(!global && tab==='skills')intro+=`<p class="explain">Press <strong>K</strong> to open Skills. Train in survival or adventure to raise Max, then spend XP to raise Current. Each level costs 10 + 2 × Current XP points. Earn one talent point every five levels and five extra at level 100. Skills can progress beyond level 100.</p><p class="explain">Reset costs 5 Ancient Coins per spent point with Keeper Dimension. With Skills alone, resets are free.</p>`;
    if(tab==='saved'&&!query)intro+='<p class="explain">Star entries to keep them here on this browser.</p>';
    $('#intro').innerHTML=intro;
    if($('#dishResult'))renderDish();
    const options=global?[]:[...new Set(lists[tab].map(e=>group(tab,e)).filter(Boolean))];
    $('#filters').innerHTML=options.length?`<div class="filters">${['All',...options].map(name=>`<button class="chip" data-filter="${name}" aria-pressed="${filter===name}">${name}</button>`).join('')}</div>`:'';
    $('#results').innerHTML=html||`<div class="empty">${query?'No matches. Try a material, effect or talent name.':'Your saved list is empty.'}<br><button class="action" id="reset">Browse recipes</button></div>`;
}
function route(){
    const [type,id]=location.hash.slice(1).split('/');
    const entry=Object.hasOwn(lists,type) && lists[type].find(e=>e.id===id);
    if(entry){
        if(!tab){tab=type;render();}
        modal(type,entry);
        return;
    }
    if(details.open)details.close();
    document.body.style.overflow='';
    active='';
    tab=Object.hasOwn(tabs,type)?type:'recipes';
    search.value='';
    filter='All';
    render();
    window.scrollTo(0,0);
}
function closeEntry(){
    history.replaceState(null,'','#'+tab);
    details.close();active='';document.body.style.overflow='';
}
details.addEventListener('cancel',event=>{event.preventDefault();closeEntry();});
document.addEventListener('click',event=>{
    const t=event.target.closest('button,a,dialog');
    if(!t)return;
    if(t.matches('[data-save]')){
        const key=t.dataset.save;
        if(saved.has(key))saved.delete(key);else saved.add(key);
        try {localStorage.setItem('keeper-stars',JSON.stringify([...saved]));}catch{}
        if(details.open) t.outerHTML=star(key);
        render();
    } else if(t.matches('[data-filter]')){
        filter=t.dataset.filter;render();
        document.querySelector('.chip[aria-pressed=true]')?.focus({preventScroll:true});
    } else if(t.id==='clear'){search.value='';render();search.focus();}
    else if(t.id==='reset'){location.hash='recipes';route();}
    else if(t.matches('[data-food]')){
        slotA=t.dataset.food;
        location.hash='cooking';
    } else if(t.matches('.close') || event.target===details)closeEntry();
    else if(t.tagName==='A' && t.hash===location.hash){event.preventDefault();route();}
});
document.addEventListener('change',event=>{
    if(event.target.matches('#first,#second')){
        slotA=$('#first').value;slotB=$('#second').value;
        renderDish();
    }
});
search.addEventListener('input',render);
document.addEventListener('keydown',event=>{
    if(details.open)return;
    if(event.key==='/'&&event.target!==search&&event.target.tagName!=='SELECT'){
        event.preventDefault();search.focus();
    }
    if(event.key==='Escape'&&search.value){search.value='';render();}
});
window.addEventListener('hashchange',route);
route();
