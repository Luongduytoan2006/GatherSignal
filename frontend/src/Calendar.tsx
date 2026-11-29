import { language, locale, localizedSeed, t } from './locale'
import { useState } from 'react'
import { ArrowRight, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Flame, MapPin, Radio, Search, ShieldCheck, Sparkles, Users, X } from 'lucide-react'
import { type CommunityEvent, dayDate, number, shortDate } from './api'
import { EventArt, SourceTag } from './EventArt'

function todayInVietnam() {
  return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
}

function MonthPicker({events, selected, onSelect}: {events: CommunityEvent[]; selected: string; onSelect: (s: string) => void}) {
  const [month, setMonth] = useState(() => {
    const first = events.find(e=>e.date>=todayInVietnam()) ?? events[0]
    const start = first ? dayDate(first.date) : new Date()
    return new Date(start.getFullYear(), start.getMonth(), 1)
  })
  const total = new Date(month.getFullYear(), month.getMonth()+1, 0).getDate()
  const offset = (month.getDay()+6)%7
  const festivalDates = events.map(e=>e.date.slice(0,10))
  const move = (direction: number) => setMonth(new Date(month.getFullYear(),month.getMonth()+direction,1))
  return <section className="month panel" aria-label={t("Lịch tháng")}>
    <div className="month-head"><h3>{language()==='vi'?`Tháng ${month.getMonth()+1}, ${month.getFullYear()}`:month.toLocaleDateString(locale(),{month:'long',year:'numeric'})}</h3><div><button className="icon flat" aria-label={t("Tháng trước")} onClick={()=>move(-1)}><ChevronLeft size={16}/></button><button className="icon flat" aria-label={t("Tháng sau")} onClick={()=>move(1)}><ChevronRight size={16}/></button></div></div>
    <div className="month-grid">{(language()==='vi'?['T2','T3','T4','T5','T6','T7','CN']:['Mo','Tu','We','Th','Fr','Sa','Su']).map(d=><span className="weekday" key={d}>{d}</span>)}
      {Array.from({length:offset},(_,i)=><span key={'blank'+i}/>)}
      {Array.from({length:total},(_,i)=>{
        const day=i+1
        const date=[month.getFullYear(), String(month.getMonth()+1).padStart(2,'0'),String(day).padStart(2,'0')].join('-')
        const has=festivalDates.includes(date)
        return <button key={day} className={'day '+(has?'marked ':'')+(selected===date?'chosen':'')} aria-pressed={selected===date} aria-label={date+(has?' '+t("· Có sự kiện"):'')} onClick={()=>onSelect(selected===date?'':date)}>{day}</button>
      })}
    </div><div className="calendar-key"><i className="dot violet"/>{t("Ngày có sự kiện")}</div>
  </section>
}

function EventRow({event,onOpen}: {event: CommunityEvent;onOpen: () => void}) {
  const date=dayDate(event.date)
  return <button className="event-row" onClick={onOpen}>
    <span className="date-tile"><strong>{String(date.getDate()).padStart(2,'0')}</strong><small>{language()==='vi'?'THG '+(date.getMonth()+1):date.toLocaleDateString(locale(),{month:'short'})}</small></span>
    <EventArt event={event} className="thumb"/>
    <span className="event-info"><SourceTag event={event}/><strong>{localizedSeed(event.title)}</strong><span className="meta"><MapPin size={13}/>{event.city}<span>·</span>{event.club}</span></span>
    <span className="row-numbers"><span><Flame size={15}/><b>{number(event.heat)}</b> hot</span><small><Users size={13}/>{event.registrationCount} {t("đăng ký")}</small></span><ChevronRight className="row-arrow" size={17}/>
  </button>
}

export default function Calendar({events,openEvent,openSearch,openPassport}: {events:CommunityEvent[];openEvent:(id:string)=>void;openSearch:()=>void;openPassport:()=>void}) {
  const [source,setSource]=useState('all')
  const [selected,setSelected]=useState('')
  const featured=events.find(e=>e.id==='a') ?? events[0]
  const filtered=events.filter(e=>(source==='all'||e.source===source)&&(!selected||e.date.slice(0,10)===selected))
  const today=todayInVietnam()
  const upcoming=filtered.filter(e=>e.date>=today)
  const past=filtered.filter(e=>e.date<today).reverse()
  return <>
    <div className="page-heading"><div><div className="eyebrow"><span className="network-mark"><img src="/solana-mark.svg" alt=""/></span>{t("CỘNG ĐỒNG SOLANA")}</div><h1>{t("Lịch sự kiện")}<span>.</span></h1><p>{t("Gặp gỡ các builder, theo dõi sức nóng của từng sự kiện.")}</p></div>
    <div className="place-label"><MapPin size={15}/>{new Set(events.map(e=>e.city)).size>1?t("Việt Nam"):featured?.city ?? 'Đà Nẵng'}</div></div>
    <div className="calendar-layout"><div className="main-column">
      {featured && <button className="hero" onClick={()=>openEvent(featured.id)} aria-label={t("Xem")+' '+localizedSeed(featured.title)}>
        <EventArt event={featured} className="poster-art"/>
        <span className="poster-top"><span className="poster-pill"><Radio size={14}/>{t("Sự kiện tiêu điểm")}</span></span>
        <span className="poster-content"><span className="poster-date">{shortDate(featured.date)}<span>·</span>{dayDate(featured.date).getFullYear()}<i/>{featured.club}</span><strong>{localizedSeed(featured.title)}</strong>
        <span className="poster-place"><MapPin size={14}/>{featured.city}</span><span className="poster-link">{t("Xem sự kiện")} <ArrowUpRight size={15}/></span></span>
      </button>}
      <button className="passport-entry" onClick={openPassport}><ShieldCheck size={26}/><span><strong>{t("Mang uy tín từ CLB A sang CLB B")}</strong><small>{t("Dùng thử chứng nhận builder · Mô phỏng Solana")}</small></span><ArrowRight size={19}/></button>
      <section className="upcoming"><div className="list-toolbar"><div className="section-title"><h2>{t("Sắp diễn ra")}</h2><span className="count">{upcoming.length}</span></div>
        <div className="filters">{[['all',t("Tất cả")],['luma','Luma'],['form',t("Form CLB")]].map(([id,label])=><button key={id} className={source===id?'active':''} aria-pressed={source===id} onClick={()=>setSource(id)}>{label}</button>)}{selected && <button className="date-filter" onClick={()=>setSelected('')}>{shortDate(selected)}<X size={13}/></button>}</div></div>
        <div className="events panel">{upcoming.map(e=><EventRow key={e.id} event={e} onOpen={()=>openEvent(e.id)}/>)}{upcoming.length===0 && <div className="empty"><CalendarDays/><p>{t("Chưa có sự kiện sắp tới cho lựa chọn này.")}</p><button className="text-btn" onClick={()=>{setSource('all');setSelected('')}}>{t("Xem tất cả sự kiện")}</button></div>}</div>
      </section>
      {past.length>0&&<section className="upcoming"><div className="list-toolbar"><div className="section-title"><h2>{t("Đã diễn ra")}</h2><span className="count">{past.length}</span></div></div>
        <div className="events panel">{past.map(e=><EventRow key={e.id} event={e} onOpen={()=>openEvent(e.id)}/>)}</div>
      </section>}
    </div><aside className="side-column"><MonthPicker events={events} selected={selected} onSelect={setSelected}/>
      <button className="search-promo" onClick={openSearch}><span className="ai-orbits" aria-hidden="true"><i/><i/><i/></span><span className="ai-icon"><Sparkles size={21}/></span><strong>{t("Tìm sự kiện với AI")}</strong><span>{t("Hỏi theo chủ đề, địa điểm hoặc builder bạn muốn gặp.")}</span><span className="ai-action"><Search size={15}/>{t("Đặt câu hỏi")}<ArrowRight size={15}/></span></button>
    </aside></div>
  </>
}
