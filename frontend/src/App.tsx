import { language, selectLanguage, t } from './locale'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowUpRight, Check, ChevronDown, ChevronRight, CircleUserRound, Compass, Laptop, Moon, Radio, Search, Sun, Users, X } from 'lucide-react'
import { Profile, SearchPanel } from './Actions'
import Account, { type AccountMode } from './Account'
import Calendar from './Calendar'
import EventDetail from './EventDetail'
import Passport from './Passport'
import { initials, localDemo, number, readState, type SearchResult, type State } from './api'

type Panel = {kind:'event'|'person';id:string} | {kind:'identity';mode:AccountMode} | {kind:'search'|'passport'}
const themes = {
  system:{label:'Theo thiết bị',Icon:Laptop},
  light:{label:'Giao diện sáng',Icon:Sun},
  dark:{label:'Giao diện tối',Icon:Moon},
}
type Theme=keyof typeof themes
function themeChoice():Theme {
  const saved=localStorage.getItem('gs-theme')
  return saved==='dark'||saved==='light'?saved:'system'
}

function ThemeControl({theme,onChange}:{theme:Theme;onChange:(theme:Theme)=>void}) {
  const [open,setOpen]=useState(false)
  const control=useRef<HTMLDivElement>(null)
  const trigger=useRef<HTMLButtonElement>(null)
  const {Icon}=themes[theme]

  useEffect(()=>{
    if(!open)return
    const dismiss=(e:PointerEvent)=>{
      if(e.target instanceof Node&&!control.current?.contains(e.target))setOpen(false)
    }
    document.addEventListener('pointerdown',dismiss)
    return()=>document.removeEventListener('pointerdown',dismiss)
  },[open])

  const close=()=>{
    setOpen(false)
    trigger.current?.focus()
  }

  return <div className="theme-picker" ref={control}
    onBlur={e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))setOpen(false)}}
    onKeyDown={e=>{if(open&&e.key==='Escape'){e.preventDefault();close()}}}>
    <button type="button" className="theme-control" ref={trigger} aria-label={t("Giao diện")} aria-expanded={open}
      aria-controls="theme-options" onClick={()=>{trigger.current?.focus();setOpen(!open)}}><Icon size={16}/></button>
    <div className="theme-options" id="theme-options" role="group" aria-label={t("Chế độ giao diện")} hidden={!open}>
      {(Object.keys(themes) as Theme[]).map(value=>{
        const {label,Icon:OptionIcon}=themes[value]
        return <button type="button" key={value} aria-pressed={theme===value} onClick={()=>{onChange(value);close()}}>
          <OptionIcon size={16}/><span>{t(label)}</span>{theme===value&&<Check size={15}/>}
        </button>
      })}
    </div>
  </div>
}

export default function App() {
  const [state,setState]=useState<State|null>(null)
  const [lang,setLang]=useState(language)
  const [page,setPage]=useState<'calendar'|'people'>('calendar')
  const [panels,setPanels]=useState<Panel[]>([])
  const entry=useRef(new URLSearchParams(window.location.search).get('demo'))
  useEffect(()=>{
    if(state&&entry.current){
      if(entry.current==='passport'||entry.current==='ai')setPanels([{kind:entry.current==='ai'?'search':'passport'}])
      entry.current=null
    }
  },[state])
  const [theme,setTheme]=useState<Theme>(themeChoice)
  const [busy,setBusy]=useState(false)
  const [bootError,setBootError]=useState('')
  const [error,setError]=useState('')
  const [query,setQuery]=useState('')
  const [results,setResults]=useState<SearchResult|null>(null)
  const pendingFocus=useRef('')
  const [toast,setToast]=useState('')
  const lock=useRef(false)
  const revision=useRef(0)
  const dialog=useRef<HTMLDialogElement>(null)
  const pane=useRef<HTMLDivElement>(null)
  const panel=panels.at(-1)
  const open=(next:Panel)=>{setError('');setPanels(stack=>[...stack,next])}
  const close=()=>{if(!lock.current){setPanels([]);setError('')}}
  const back=()=>{pendingFocus.current=panel&&'id' in panel?panel.kind+'-'+panel.id:'';setError('');setPanels(s=>s.slice(0,-1))}
  const refresh=useCallback(async()=>{
    const ticket=++revision.current
    const latest=await readState()
    if(revision.current===ticket){setState(latest);setBootError('')}
  },[])
  useEffect(()=>{
    const load=()=>{if(!lock.current && !document.hidden)void refresh().catch(e=>setBootError(e.message))}
    load(); const timer=window.setInterval(load,15000)
    window.addEventListener('focus',load)
    return()=>{clearInterval(timer);window.removeEventListener('focus',load)}
  },[refresh])
  useEffect(()=>{
    const preference=window.matchMedia('(prefers-color-scheme: dark)')
    const sync=()=>{const value=theme==='system'?(preference.matches?'dark':'light'):theme;document.documentElement.dataset.theme=value;document.documentElement.style.colorScheme=value}
    localStorage.setItem('gs-theme',theme);sync();preference.addEventListener('change',sync)
    return()=>preference.removeEventListener('change',sync)
  },[theme])
  useEffect(()=>{
    if(panel&&!dialog.current?.open)dialog.current?.showModal()
    if(!panel&&dialog.current?.open)dialog.current?.close()
    document.body.classList.toggle('locked',Boolean(panel))
    pane.current?.scrollTo({top:0})
    if(panel){
      const target=pendingFocus.current ? pane.current?.querySelector<HTMLElement>('[data-return="'+CSS.escape(pendingFocus.current)+'"]') : null
      pendingFocus.current=''
      const heading=pane.current?.querySelector('h2')
      if(heading) heading.tabIndex=-1
      const focusTarget=target??heading
      focusTarget?.focus({preventScroll:true})
    }
    return()=>document.body.classList.remove('locked')
  },[panel])
  useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(''),3400);return()=>clearTimeout(t)},[toast])
  const run=async(work:()=>Promise<void>)=>{
    if(lock.current)return
    lock.current=true;setBusy(true);setError('')
    try{await work()}catch(e){setError(e instanceof Error?e.message:t("Có lỗi khi thực hiện. Hãy thử lại."))}
    finally{lock.current=false;setBusy(false)}
  }
  const demoEnabled=localDemo&&state?.demoEnabled===true
  const user=state?.currentUser
  const event=panel?.kind==='event'&&state?.events.find(e=>e.id===panel.id)
  const person=panel?.kind==='person'&&(user?.id===panel.id?user:state?.people.find(p=>p.id===panel.id))
  const ops=state?{state,busy,run,refresh,notify:setToast}:null
  const openEvent=(id:string)=>open({kind:'event',id})
  const openPerson=(id:string)=>open({kind:'person',id})
  const openAccount=(mode:AccountMode)=>open({kind:'identity',mode})
  const switchAccountMode=(mode:AccountMode)=>{setError('');setPanels(s=>[...s.slice(0,-1),{kind:'identity',mode}])}
  const onSession=(next:State)=>{revision.current++;setState(next);setPanels(s=>s.slice(0,-1))}
  const languageSwitch=<div className="language-switch" role="group" aria-label={lang==='vi'?'Ngôn ngữ':'Language'}>
    {(['en','vi'] as const).map(code=><button key={code} type="button" lang={code}
      aria-label={code==='en'?'Switch to English':'Chuyển sang Tiếng Việt'} aria-pressed={lang===code}
      title={code==='en'?'English':'Tiếng Việt'} onClick={()=>{
        if(lang===code)return
        selectLanguage(code);setLang(code);setResults(null);setToast('');setError('')
      }}>{code.toUpperCase()}</button>)}
  </div>
  return <><header className="masthead"><div className="nav-inner">
    <button className="brand" aria-label={t("GatherSignal · Trang lịch")} onClick={()=>setPage('calendar')}><img src="/signal.svg" alt=""/><span>Gather<span>Signal</span></span></button>
    <nav aria-label={t("Điều hướng chính")}><button aria-current={page==='calendar'?'page':undefined} onClick={()=>setPage('calendar')}><Compass size={16}/>{t("Khám phá")}</button><button aria-current={page==='people'?'page':undefined} onClick={()=>setPage('people')}><Users size={16}/>{t("Thành viên")}</button>
      {languageSwitch}</nav>
    <div className={user?'nav-actions':'nav-actions guest-actions'}><ThemeControl theme={theme} onChange={setTheme}/>
    {!user&&<button className="text-btn login-entry" disabled={!state} onClick={()=>openAccount('login')}>{t("Đăng nhập")}</button>}
    <button className={'identity'+(user?'':' guest-account')} disabled={!state} onClick={()=>openAccount('signup')}><CircleUserRound size={17}/><span>{user?.name??t("Tạo tài khoản")}</span>{user&&<ChevronDown size={13}/>}</button>
    </div>
  </div></header>
  <main className="shell">{bootError&&<div className="error banner" role="alert">{bootError}<button className="text-btn" onClick={()=>void refresh().catch(e=>setBootError(e.message))}>{t("Thử lại")}</button></div>}
    {!state&&!bootError&&<div className="loading" role="status">{t("Đang tải lịch cộng đồng…")}</div>}
    {state && (page==='calendar'?<Calendar events={state.events} openEvent={openEvent} openSearch={()=>open({kind:'search'})} openPassport={()=>open({kind:'passport'})}/>:<>
      <div className="page-heading"><div><div className="eyebrow"><Radio size={14}/>{t("CỘNG ĐỒNG SOLANA")}</div><h1>{t("Thành viên")}<span>.</span></h1><p>{t("Những thành viên đã chọn công khai hồ sơ ảnh hưởng của mình.")}</p></div><button className="secondary" onClick={()=>open({kind:'search'})}><Search size={16}/>{t("Tìm với AI")}</button></div>
      <div className="people-grid">{[...state.people].sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name,lang)).map(p=><button className="person-card panel" onClick={()=>openPerson(p.id)} key={p.id}><span className={'avatar big '+p.id}>{initials(p.name)}</span><ArrowUpRight className="person-arrow" size={18}/><strong>{p.name}</strong><span>{p.topics.join(' · ')}</span><div><span>{t("Uy tín tài khoản")}</span><b>{number(p.score)}</b></div></button>)}</div></>)}
  </main>
  <footer className="site-footer"><span><img src="/signal.svg" alt=""/>GatherSignal</span><small>{lang==='vi'?'Lịch cộng đồng Solana':'Solana community calendar'}</small></footer>
  <dialog ref={dialog} className="drawer" aria-label={panel?.kind==='event'?t("Chi tiết sự kiện"):panel?.kind==='person'?t("Hồ sơ thành viên"):panel?.kind==='identity'?t("Tài khoản"):panel?.kind==='passport'?t("Chứng nhận builder"):t("Tìm kiếm")} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===dialog.current)close()}}>
    <div className="drawer-inner"><div className="drawer-bar">{panels.length>1?<button className="text-btn" disabled={busy} onClick={back}><ArrowLeft size={16}/>{t("Quay lại")}</button>:<span><img src="/signal.svg" alt=""/>GatherSignal<ChevronRight size={12}/>{panel?.kind==='event'?t("Sự kiện"):panel?.kind==='person'?t("Thành viên"):panel?.kind==='search'?t("Khám phá"):panel?.kind==='passport'?t("Chứng nhận builder"):t("Tài khoản")}</span>}{languageSwitch}<button className="icon" aria-label={t("Đóng")} disabled={busy} onClick={close}><X size={19}/></button></div>
    {toast&&panel&&<div className="drawer-status" role="status"><Check size={14}/>{toast}</div>}
    {error&&<p className="error floating-error" role="alert">{error}</p>}
    <div className="drawer-body" ref={pane} key={panel?.kind+(panel&&'id'in panel?panel.id:panel?.kind==='identity'?panel.mode:'')}>
      {ops&&panel?.kind==='identity'&&<Account {...ops} mode={panel.mode} demoEnabled={demoEnabled} switchMode={switchAccountMode} onSession={onSession} openPerson={openPerson}/>}
      {ops&&event&&<EventDetail {...ops} event={event} openPerson={openPerson} openAccount={openAccount}/>}
      {ops&&panel?.kind==='passport'&&<Passport {...ops} openAccount={()=>openAccount('login')} openEvent={openEvent}/>}
      {ops&&person&&<Profile {...ops} person={person} openPassport={()=>open({kind:'passport'})}/>}
      {ops&&panel?.kind==='search'&&<SearchPanel {...ops} {...{query,setQuery,results,setResults}} openEvent={openEvent} openPerson={openPerson}/>}
    </div></div>
  </dialog>
  {toast&&!panel&&<div className="toast" role="status"><Check size={15}/>{toast}</div>}
  </>
}
