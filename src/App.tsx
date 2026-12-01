import { useEffect, useMemo, useState } from 'react'
import { Activity, CalendarDays, Check, ChevronRight, CircleCheck, Download, FileUp, Plus, Settings2, Sparkles, Trash2, X } from 'lucide-react'

type Task = { id:string; name:string; subject:string; pages:number; due:string; note:string; done:boolean; plannerGenerated?:boolean; plannerIndex?:number }
type Store = { tasks:Task[]; deadline:string }
const KEY='debt-zero-v1'
const DEFAULT_DEADLINE='2026-12-13'
const empty:Store={tasks:[],deadline:DEFAULT_DEADLINE}
const read=():Store=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'null');if(v&&Array.isArray(v.tasks))return {tasks:v.tasks,deadline:v.deadline||DEFAULT_DEADLINE}}catch{}return empty}
const fmt=(s:string,opts:Intl.DateTimeFormatOptions={day:'numeric',month:'long'})=>{if(!s)return 'Без срока';const [y,m,d]=s.split('-').map(Number);return new Intl.DateTimeFormat('ru-RU',opts).format(new Date(y,m-1,d))}
const iso=(d:Date)=>{const y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,'0'),day=String(d.getDate()).padStart(2,'0');return y+'-'+m+'-'+day}
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36)
const safeDate=(s:string)=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)}
const dayDiff=(a:string,b:string)=>Math.ceil((safeDate(a).getTime()-safeDate(b).getTime())/86400000)

export default function App(){
 const [store,setStore]=useState<Store>(read),[tab,setTab]=useState<'tasks'|'plan'|'assistant'|'stats'>('tasks'),[filter,setFilter]=useState<'all'|'active'|'done'>('all')
 const [editing,setEditing]=useState<Task|null>(null),[modal,setModal]=useState(false),[settings,setSettings]=useState(false)
 const [form,setForm]=useState({name:'',subject:'',pages:2,due:'',note:''})
 const [deadlineDraft,setDeadlineDraft]=useState(store.deadline)
 const [plannerCount,setPlannerCount]=useState(()=>localStorage.getItem('debt-zero-planner-count')||'')
 const [assistantInput,setAssistantInput]=useState('')
 const [assistantMessages,setAssistantMessages]=useState<{role:'bot'|'user';text:string}[]>([{role:'bot',text:'Привет! Я твой помощник DEBT ZERO. Скажи, сколько конспектов осталось, сколько времени есть или что сейчас мешает начать — помогу рассчитать спокойный план.'}])
 const [assistantBusy,setAssistantBusy]=useState(false),[assistantError,setAssistantError]=useState('')
 const todayISO=iso(new Date())
 const plannerDays=Math.max(1,dayDiff(store.deadline,todayISO)+1)
 const plannerTotal=Math.max(0,Math.min(500,Number(plannerCount)||0))
 const plannerBase=Math.floor(plannerTotal/plannerDays)
 const plannerExtra=plannerTotal%plannerDays
 const plannerDaily=Array.from({length:plannerDays},(_,i)=>plannerBase+(i<plannerExtra?1:0))
 useEffect(()=>{localStorage.setItem(KEY,JSON.stringify(store))},[store])
 useEffect(()=>{localStorage.setItem('debt-zero-planner-count',plannerCount)},[plannerCount])
 useEffect(()=>{
  if(!plannerCount.trim())return
  const target=plannerTotal
  setStore(current=>{
   const generated=current.tasks.filter(t=>t.plannerGenerated)
   const retained=generated.filter(t=>(t.plannerIndex||0)<=target)
   const existing=new Set(retained.map(t=>t.plannerIndex))
   const additions:Task[]=Array.from({length:target},(_,i)=>i+1).filter(index=>!existing.has(index)).map(index=>{
    const dayIndex=Math.min(plannerDays-1,Math.floor((index-1)*plannerDays/Math.max(1,target)))
    const dueDate=new Date()
    dueDate.setHours(0,0,0,0)
    dueDate.setDate(dueDate.getDate()+dayIndex)
    return {id:uid(),name:'Конспект '+index,subject:'',pages:2,due:iso(dueDate),note:'',done:false,plannerGenerated:true,plannerIndex:index}
   })
   if(additions.length===0&&retained.length===generated.length)return current
   return {...current,tasks:[...current.tasks.filter(t=>!t.plannerGenerated),...retained,...additions]}
  })
 },[plannerCount,plannerTotal,plannerDays])
 useEffect(()=>{if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{})},[])
 const done=store.tasks.filter(t=>t.done),left=store.tasks.filter(t=>!t.done),pages=store.tasks.reduce((n,t)=>n+(Number(t.pages)||0),0),pct=store.tasks.length?Math.round(done.length/store.tasks.length*100):0
 const subjects=useMemo(()=>{const map=new Map<string,{total:number,done:number}>();store.tasks.forEach(t=>{const key=t.subject.trim()||'Без предмета',v=map.get(key)||{total:0,done:0};v.total++;if(t.done)v.done++;map.set(key,v)});return [...map.entries()]},[store.tasks])
 const filtered=store.tasks.filter(t=>filter==='all'||(filter==='done'?t.done:!t.done)).sort((a,b)=>Number(a.done)-Number(b.done))
 const remainingDays=Math.max(1,dayDiff(store.deadline,iso(new Date()))+1)
 const countdown=dayDiff(store.deadline,iso(new Date()))
 const openNew=()=>{setEditing(null);setForm({name:'',subject:'',pages:2,due:'',note:''});setModal(true)}
 const openEdit=(t:Task)=>{setEditing(t);setForm({name:t.name,subject:t.subject,pages:t.pages,due:t.due,note:t.note});setModal(true)}
 const saveTask=()=>{if(!form.name.trim())return;const item:Task={...form,id:editing?.id||uid(),name:form.name.trim(),subject:form.subject.trim(),pages:Math.max(0,Number(form.pages)||0),due:form.due,note:form.note,done:editing?.done||false,plannerGenerated:editing?.plannerGenerated,plannerIndex:editing?.plannerIndex};setStore(s=>({...s,tasks:editing?s.tasks.map(t=>t.id===editing.id?item:t):[...s.tasks,item]}));setModal(false)}
 const toggle=(id:string)=>setStore(s=>({...s,tasks:s.tasks.map(t=>t.id===id?{...t,done:!t.done}:t)}))
 const remove=()=>{if(editing&&confirm('Удалить это задание?')){setStore(s=>({...s,tasks:s.tasks.filter(t=>t.id!==editing.id)}));setModal(false)}}
 const exportData=()=>{const blob=new Blob([JSON.stringify(store,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='debt-zero-backup.json';a.click();URL.revokeObjectURL(url)}
 const importData=(file?:File)=>{if(!file)return;const r=new FileReader();r.onload=()=>{try{const v=JSON.parse(String(r.result));if(!Array.isArray(v.tasks))throw Error();setStore({tasks:v.tasks,deadline:v.deadline||DEFAULT_DEADLINE});alert('Резервная копия восстановлена.')}catch{alert('Не удалось прочитать файл резервной копии.')}};r.readAsText(file)}
 const sendAssistantMessage=async()=>{
  const q=assistantInput.trim()
  if(!q||assistantBusy)return
  const next=[...assistantMessages,{role:'user' as const,text:q}]
  setAssistantMessages(next)
  setAssistantInput('')
  setAssistantBusy(true)
  setAssistantError('')
  try{
   const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
    messages:next.slice(-12).map(m=>({role:m.role==='bot'?'assistant':m.role,content:m.text})),
    context:{deadline:store.deadline,plannerCount,tasks:store.tasks.map(t=>({title:t.name,subject:t.subject,pages:t.pages,done:t.done}))}
   })})
   const data=await response.json()
   if(!response.ok)throw new Error(data.error||'Не удалось получить ответ от нейросети.')
   setAssistantMessages(a=>[...a,{role:'bot',text:data.text}])
  }catch(error){
   setAssistantError(error instanceof Error?error.message:'Ошибка соединения с помощником.')
  }finally{setAssistantBusy(false)}
 }
 const plan=useMemo(()=>{const today=new Date();today.setHours(0,0,0,0);const n=Math.min(45,Math.max(1,dayDiff(store.deadline,iso(today))+1)),groups:Task[][]=Array.from({length:n},()=>[]);left.forEach((t,i)=>groups[Math.min(n-1,Math.floor(i*n/Math.max(1,left.length)))].push(t));return groups.map((tasks,i)=>{const d=new Date(today);d.setDate(d.getDate()+i);return {date:iso(d),tasks}})},[store.tasks,store.deadline])
 return <div className="app-shell">
  <header className="topbar"><a className="brand" href="#"><span className="brand-mark">DZ</span><span>DEBT<span className="muted"> ZERO</span></span></a><button className="icon-btn" onClick={()=>{setDeadlineDraft(store.deadline);setSettings(true)}} aria-label="Настройки"><Settings2 size={19}/></button></header>
  <main>
   <section className="hero panel"><div className="eyebrow"><i className="pulse"/> МОЙ ПРОГРЕСС ЗАКРЫТИЯ ДОЛГОВ</div><div className="hero-row"><div><h1>Ноль долгов.<br/><span className="gradient">Один шаг за раз.</span></h1><p className="sub">Не думай обо всём сразу. Просто закрой следующий пункт.</p></div><div className="ring" style={{background:`conic-gradient(var(--violet) ${pct}%,#34303f 0)`}}><div><strong>{pct}%</strong><small>ГОТОВО</small></div></div></div><div className="progress-track"><div style={{width:pct+'%'}}/></div><div className="stats-row"><div><strong>{done.length}</strong><span>Выполнено</span></div><div><strong>{left.length}</strong><span>Осталось</span></div><div><strong>{pages}</strong><span>Страниц всего</span></div></div></section>
   <section className="deadline panel"><div><span className="eyebrow">КРАЙНИЙ СРОК</span><strong>{fmt(store.deadline,{day:'numeric',month:'long',year:'numeric'})}</strong></div><div className="countdown">{countdown>0?`${countdown} дн.`:countdown===0?'Сегодня':`${Math.abs(countdown)} дн. прошло`}</div><button className="text-btn" onClick={()=>{setDeadlineDraft(store.deadline);setSettings(true)}}>Изменить ↗</button></section>
   <nav className="tabs"><button className={tab==='tasks'?'tab active':'tab'} onClick={()=>setTab('tasks')}>Задания</button><button className={tab==='plan'?'tab active':'tab'} onClick={()=>setTab('plan')}>План</button><button className={tab==='assistant'?'tab active':'tab'} onClick={()=>setTab('assistant')}>Помощник</button><button className={tab==='stats'?'tab active':'tab'} onClick={()=>setTab('stats')}>Статистика</button></nav>
   {tab==='tasks'&&<section><div className="section-head"><div><div className="eyebrow">ТВОЙ СПИСОК</div><h2>Задолженности</h2></div><button className="primary-btn" onClick={openNew}><Plus size={15}/> Добавить</button></div><div className="filters">{(['all','active','done'] as const).map((v)=><button key={v} className={filter===v?'filter active':'filter'} onClick={()=>setFilter(v)}>{v==='all'?'Все':v==='active'?'Осталось':'Готово'}</button>)}</div>
    {filtered.length>0?<div className="task-list">{filtered.map(t=><article className={t.done?'task-card completed':'task-card'} key={t.id}><button className={t.done?'check checked':'check'} onClick={()=>toggle(t.id)} aria-label="Отметить выполнение">{t.done?<Check size={14}/>:null}</button><button className="task-main" onClick={()=>openEdit(t)}><span className="task-name">{t.name}</span><span className="task-meta">{t.subject||'Без предмета'} · {t.due?'до '+fmt(t.due):'без срока'}{t.note?' · '+t.note:''}</span></button><span className="pages-pill">{t.pages} стр.</span><button className="more-btn" onClick={()=>openEdit(t)} aria-label="Изменить">···</button></article>)}</div>:<div className="empty panel"><Sparkles size={25}/><h3>{store.tasks.length?'Здесь пока нет заданий':'Пока здесь пусто'}</h3><p>Добавь первый конспект — и преврати большую задачу в маленький следующий шаг.</p><button className="primary-btn" onClick={openNew}>Добавить задание</button></div>}
   </section>}
   {tab==='plan'&&<section><div className="section-head"><div><div className="eyebrow">РАСЧЁТ НАГРУЗКИ</div><h2>Мой план</h2></div><span className="soft-chip">до {fmt(store.deadline)}</span></div><div className="planner-box panel"><label>Сколько конспектов тебе нужно написать?<input type="number" min="1" max="500" inputMode="numeric" placeholder="Например, 30" value={plannerCount} onChange={e=>setPlannerCount(e.target.value)}/></label><div className="planner-facts"><div><strong>{plannerDays}</strong><span>дней в запасе</span></div><div><strong>{plannerTotal?Math.ceil(plannerTotal/plannerDays):'—'}</strong><span>в среднем в день</span></div><div><strong>{plannerTotal?plannerTotal:'—'}</strong><span>всего конспектов</span></div></div>{plannerTotal>0&&<><p className="planner-note">Я распределил работу равномерно: в некоторые дни будет на один конспект меньше, чтобы нагрузка была ровнее.</p><div className="daily-plan">{plannerDaily.map((n,i)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()+i);return <div className="daily-row" key={i}><span>{i===0?'Сегодня':fmt(iso(d),{weekday:'short',day:'numeric',month:'short'})}</span><b>{n} {n===1?'конспект':n>=2&&n<=4?'конспекта':'конспектов'}</b></div>})}</div></>}</div><div className="section-head task-plan-head"><div><div className="eyebrow">ПО УЖЕ ДОБАВЛЕННЫМ ЗАДАНИЯМ</div><h2>Список на каждый день</h2></div><span className="soft-chip">{left.length} осталось</span></div><p className="sub plan-intro">Распределение добавленных заданий до дедлайна. Это ориентир — меняй его под свои силы.</p>{left.length? <div className="plan-list">{plan.map((p,i)=><div className={i===0?'plan-day today':'plan-day'} key={p.date}><div className="plan-top"><span className="plan-date">{i===0?'Сегодня · ':''}{fmt(p.date,{weekday:'short',day:'numeric',month:'long'})}</span><span className="plan-count">{p.tasks.length?p.tasks.length+' задан.':'Свободный день'}</span></div>{p.tasks.length>0&&<ul className="plan-items">{p.tasks.map(t=><li key={t.id}>{t.name} · {t.pages} стр.</li>)}</ul>}</div>)}</div>:<div className="empty panel"><CircleCheck size={25}/><h3>Все задания закрыты</h3><p>Проверь, что преподаватели приняли все конспекты.</p></div>}</section>}
   {tab==='assistant'&&<section><div className="section-head"><div><div className="eyebrow">ОБЛАЧНЫЙ ИНТЕЛЛЕКТ</div><h2>Интеллектуальный помощник</h2></div><Sparkles size={20} color="#b49aff"/></div><div className="assistant-card panel"><div className="assistant-intro"><span className="assistant-orb"><Sparkles size={17}/></span><div><b>DEBT ZERO AI</b><small>Облачная нейросеть · Qwen 3.5 Flash</small></div><span className="ai-live-dot"/></div><div className="chat-messages">{assistantMessages.map((m,i)=><div className={'chat-bubble '+m.role} key={i}>{m.text}</div>)}{assistantBusy&&<div className="chat-bubble bot typing">Думаю над ответом…</div>}</div><div className="quick-prompts"><button onClick={()=>setAssistantInput('Составь мне реалистичный план на оставшиеся дни')}>Составь план</button><button onClick={()=>setAssistantInput('Я не успеваю, помоги расставить приоритеты')}>Я не успеваю</button><button onClick={()=>setAssistantInput('Как начать работу над первым конспектом?')}>Как начать?</button></div>{assistantError&&<div className="assistant-error">{assistantError}</div>}<div className="assistant-compose"><input value={assistantInput} disabled={assistantBusy} onChange={e=>setAssistantInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();sendAssistantMessage()}}} placeholder="Напиши свой вопрос…"/><button className="primary-btn" disabled={assistantBusy||!assistantInput.trim()} onClick={sendAssistantMessage}><ChevronRight size={16}/></button></div><p className="assistant-disclaimer">Ответы генерирует облачная модель Qwen через Vercel AI Gateway. Твои сообщения и краткая сводка заданий отправляются модели для ответа. Не отправляй личные или конфиденциальные данные.</p></div></section>}{tab==='stats'&&<section><div className="section-head"><div><div className="eyebrow">ТВОЙ ПРОГРЕСС</div><h2>Статистика</h2></div><Activity size={20} color="#aa91f4"/></div><div className="stats-grid"><div className="metric panel"><span>Закрыто</span><strong>{done.length}</strong><small>заданий</small></div><div className="metric panel"><span>В работе</span><strong>{left.length}</strong><small>заданий</small></div><div className="metric panel"><span>Объём</span><strong>{pages}</strong><small>страниц</small></div><div className="metric panel"><span>Предметы</span><strong>{subjects.length}</strong><small>разных предметов</small></div></div><div className="panel subject-panel"><div className="eyebrow">ПО ПРЕДМЕТАМ</div>{subjects.length?subjects.map(([name,v])=><div className="subject-row" key={name}><div className="subject-line"><span>{name}</span><span>{v.done}/{v.total}</span></div><div className="mini-track"><i style={{width:(v.done/v.total*100)+'%'}}/></div></div>):<p className="sub">Добавь задания, чтобы увидеть статистику по предметам.</p>}</div><div className="panel backup-panel"><h3>Резервная копия</h3><p className="sub">Сохрани список заданий, чтобы перенести его на другое устройство.</p><div className="button-row"><button className="secondary-btn" onClick={exportData}><Download size={14}/> Экспортировать</button><label className="secondary-btn file-label"><FileUp size={14}/> Импортировать<input type="file" accept="application/json" onChange={e=>importData(e.target.files?.[0])}/></label></div></div></section>}
  </main><footer>DEBT ZERO <span>·</span> ТВОЙ ТЕМП — ТВОИ ПРАВИЛА</footer>
  {modal&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setModal(false)}}><section className="modal"><div className="dialog-head"><div><div className="eyebrow">НОВАЯ ЗАДАЧА</div><h2>{editing?'Изменить задание':'Добавить задание'}</h2></div><button className="icon-btn" onClick={()=>setModal(false)}><X size={18}/></button></div><label>Название конспекта или задания<input autoFocus maxLength={100} value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Например, Лекция № 4"/></label><label>Предмет<input maxLength={60} value={form.subject} onChange={e=>setForm({...form,subject:e.target.value})} placeholder="Например, История"/></label><div className="form-grid"><label>Страниц<input type="number" min="0" max="500" value={form.pages} onChange={e=>setForm({...form,pages:Number(e.target.value)})}/></label><label>Срок<input type="date" value={form.due} onChange={e=>setForm({...form,due:e.target.value})}/></label></div><label>Заметка<textarea rows={2} maxLength={300} value={form.note} onChange={e=>setForm({...form,note:e.target.value})} placeholder="Что важно не забыть?"/></label><div className="dialog-actions">{editing&&<button className="danger-btn" onClick={remove}><Trash2 size={14}/> Удалить</button>}<span/><button className="secondary-btn" onClick={()=>setModal(false)}>Отмена</button><button className="primary-btn" onClick={saveTask}>Сохранить</button></div></section></div>}
  {settings&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setSettings(false)}}><section className="modal small-modal"><div className="dialog-head"><div><div className="eyebrow">ПЕРСОНАЛЬНЫЕ НАСТРОЙКИ</div><h2>Настройки</h2></div><button className="icon-btn" onClick={()=>setSettings(false)}><X size={18}/></button></div><label>Дата дедлайна<input type="date" value={deadlineDraft} onChange={e=>setDeadlineDraft(e.target.value)}/></label><p className="sub">Данные сохраняются только в этом браузере на этом устройстве. Не очищай данные Safari, пока не сделаешь резервную копию.</p><div className="dialog-actions"><span/><button className="primary-btn" onClick={()=>{setStore(s=>({...s,deadline:deadlineDraft||DEFAULT_DEADLINE}));setSettings(false)}}>Сохранить</button></div></section></div>}
 </div>
}
