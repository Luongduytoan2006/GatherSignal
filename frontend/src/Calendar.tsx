import { useState } from 'react'
import { ArrowRight, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Flame, MapPin, Radio, Search, Sparkles, Users, X } from 'lucide-react'
import { type CommunityEvent, dayDate, number, shortDate, sourceName } from './api'

function MonthPicker({events, selected, onSelect}: {events: CommunityEvent[]; selected: string; onSelect: (s: string) => void}) {
  const [month, setMonth] = useState(() => {
    const start = events[0] ? dayDate(events[0].date) : new Date()
    return new Date(start.getFullYear(), start.getMonth(), 1)
  })
  const total = new Date(month.getFullYear(), month.getMonth()+1, 0).getDate()
  const offset = (month.getDay()+6)%7
  const festivalDates = events.map(e=>e.date.slice(0,10))
  const move = (direction: number) => setMonth(new Date(month.getFullYear(),month.getMonth()+direction,1))
  return <section className="month panel" aria-label="Lịch tháng">
    <div className="month-head"><h3>Tháng {month.getMonth()+1}, {month.getFullYear()}</h3><div><button className="icon flat" aria-label="Tháng trước" onClick={()=>move(-1)}><ChevronLeft size={16}/></button><button className="icon flat" aria-label="Tháng sau" onClick={()=>move(1)}><ChevronRight size={16}/></button></div></div>
    <div className="month-grid">{['T2','T3','T4','T5','T6','T7','CN'].map(d=><span className="weekday" key={d}>{d}</span>)}
      {Array.from({length:offset},(_,i)=><span key={'blank'+i}/>)}
      {Array.from({length:total},(_,i)=>{
        const day=i+1
        const date=[month.getFullYear(), String(month.getMonth()+1).padStart(2,'0'),String(day).padStart(2,'0')].join('-')
        const has=festivalDates.includes(date)
        return <button key={day} className={'day '+(has?'marked ':'')+(selected===date?'chosen':'')} aria-pressed={selected===date} aria-label={date+(has?' · Có sự kiện':'')} onClick={()=>onSelect(selected===date?'':date)}>{day}</button>
      })}
    </div><div className="calendar-key"><i className="dot violet"/>Ngày có sự kiện</div>
  </section>
}

function EventRow({event,onOpen}: {event: CommunityEvent;onOpen: () => void}) {
  const date=dayDate(event.date)
  return <button className="event-row" onClick={onOpen}>
    <span className="date-tile"><strong>{String(date.getDate()).padStart(2,'0')}</strong><small>THG {date.getMonth()+1}</small></span>
    <span className={'thumb '+(event.source==='luma'?'thumb-photo':'thumb-wave')} aria-hidden="true">{event.source==='form' && <span>◎</span>}</span>
    <span className="event-info"><span className={'chip '+event.source}><i className="dot"/>{sourceName(event)}</span><strong>{event.title}</strong><span className="meta"><MapPin size={13}/>{event.city}<span>·</span>{event.club}</span></span>
    <span className="row-numbers"><span><Flame size={15}/><b>{number(event.heat)}</b> hot</span><small><Users size={13}/>{event.registrationCount} đăng ký</small></span><ChevronRight className="row-arrow" size={17}/>
  </button>
}

export default function Calendar({events,openEvent,openSearch}: {events:CommunityEvent[];openEvent:(id:string)=>void;openSearch:()=>void}) {
  const [source,setSource]=useState('all')
  const [selected,setSelected]=useState('')
  const featured=events.find(e=>e.source==='luma') ?? events[0]
  const filtered=events.filter(e=>(source==='all'||e.source===source)&&(!selected||e.date.slice(0,10)===selected))
  return <>
    <div className="page-heading"><div><div className="eyebrow"><i className="dot mint"/>SOLANA COMMUNITY</div><h1>Lịch sự kiện<span>.</span></h1><p>Gặp gỡ các builder, theo dõi sức nóng của từng sự kiện.</p></div>
    <div className="place-label"><MapPin size={15}/>{featured?.city ?? 'Đà Nẵng'}</div></div>
    <div className="calendar-layout"><div className="main-column">
      {featured && <button className="hero" onClick={()=>openEvent(featured.id)} aria-label={'Xem '+featured.title}>
        <img src="/build-day.jpg" alt="Các builder cùng làm việc tại một buổi gặp gỡ Solana"/><span className="hero-shade"/>
        <span className="poster-top"><span className="poster-pill"><Radio size={14}/>SỰ KIỆN TIÊU ĐIỂM</span></span>
        <span className="poster-content"><span className="poster-date">{shortDate(featured.date).replace('/',' . ')} . {dayDate(featured.date).getFullYear()}<i/>{featured.club}</span><strong>{featured.title}</strong>
        <span className="poster-footer"><span><MapPin size={15}/>{featured.city}</span><span className="poster-link">Xem sự kiện <ArrowUpRight size={15}/></span></span></span>
      </button>}
      <section className="upcoming"><div className="section-title"><div className="title-icon"><CalendarDays size={19}/></div><h2>Sắp diễn ra</h2><span className="count">{filtered.length}</span></div>
        <div className="filters">{[['all','Tất cả'],['luma','Luma'],['form','Form CLB']].map(([id,label])=><button key={id} className={source===id?'active':''} aria-pressed={source===id} onClick={()=>setSource(id)}>{label}</button>)}{selected && <button className="date-filter" onClick={()=>setSelected('')}>{shortDate(selected)}<X size={13}/></button>}</div>
        <div className="events panel">{filtered.map(e=><EventRow key={e.id} event={e} onOpen={()=>openEvent(e.id)}/>)}{filtered.length===0 && <div className="empty"><CalendarDays/><p>Chưa có sự kiện cho lựa chọn này.</p><button className="text-btn" onClick={()=>{setSource('all');setSelected('')}}>Xem tất cả sự kiện</button></div>}</div>
      </section>
    </div><aside className="side-column"><MonthPicker events={events} selected={selected} onSelect={setSelected}/>
      <button className="search-promo" onClick={openSearch}><span className="ai-orbits" aria-hidden="true"><i/><i/><i/></span><span className="ai-icon"><Sparkles size={21}/></span><strong>Tìm sự kiện với AI</strong><span>Hỏi theo chủ đề, địa điểm hoặc builder bạn muốn gặp.</span><span className="ai-action"><Search size={15}/>Đặt câu hỏi<ArrowRight size={15}/></span></button>
    </aside></div>
  </>
}
