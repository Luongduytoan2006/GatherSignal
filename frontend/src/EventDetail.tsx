import { useState } from 'react'
import { ArrowRight, ArrowUpRight, CalendarDays, Check, Flame, MapPin, Ticket, Users } from 'lucide-react'
import { api, lumaRegistrationUrl, initials, longDate, number, type CommunityEvent } from './api'
import { type ActionProps, ImportGuests } from './Actions'
import { type AccountMode } from './Account'
import { EventArt, SourceTag } from './EventArt'

export default function EventDetail({event,openPerson,openAccount,...actions}:ActionProps & {event:CommunityEvent;openPerson:(id:string)=>void;openAccount:(mode:AccountMode)=>void}) {
  const {state,busy,run,refresh,notify}=actions
  const lumaSlug=event.id.match(/^luma-demo-([a-z\d-]+)$/)?.[1]
  const lumaUrl=lumaSlug?lumaRegistrationUrl('https://luma.com/'+lumaSlug)
    :event.id==='a'?lumaRegistrationUrl(import.meta.env.VITE_LUMA_EVENT_URL):null
  const actor=state.currentUser
  const [confirmCancel,setConfirmCancel]=useState(false)
  const approved=event.registrations.filter(r=>r.status==='approved')
  const mine=approved.some(r=>r.personId===actor?.id)
  const anonymous=event.registrationCount-approved.length
  const anonymousHeat=Math.round((event.heat-approved.reduce((sum,r)=>sum+r.weight,0))*10)/10
  const form=(cancel:boolean)=>run(async()=>{
    await api('/events/'+encodeURIComponent(event.id)+'/'+(cancel?'cancel':'register'),cancel?{}:{name:actor?.name,email:actor?.email})
    await refresh();setConfirmCancel(false);notify(cancel?'Đã hủy đăng ký.':'Đã xác nhận đăng ký qua form '+event.club+'.')
  })
  return <>
    <EventArt event={event} className="event-cover"/>
    <div className="dialog-intro"><SourceTag event={event} showClub/><h2>{event.title}</h2><div className="drawer-meta"><span><CalendarDays size={15}/>{longDate(event.date)}</span><span><MapPin size={15}/>{event.city}</span></div><p>{event.description}</p></div>
    {lumaSlug&&<p className="fineprint">Thông tin sự kiện lấy từ trang Luma công khai. Tên người tham gia, lượt đăng ký, check-in và điểm hot bên dưới là dữ liệu mô phỏng.</p>}
    <div className="metrics"><div><Flame size={17}/><strong>{number(event.heat)}</strong><small>Điểm hot</small></div><div><Users size={17}/><strong>{event.registrationCount}</strong><small>Đã đăng ký</small></div><div><Ticket size={17}/><strong>{event.checkInCount}</strong><small>Đã check-in</small></div></div>
    {event.source==='form'&&<section className="action-box"><div className="section-title"><Ticket size={17}/><h3>Form đăng ký {event.club}</h3></div>{actor?
      mine?<><p className="success"><Check size={16}/>{actor.name} đã đăng ký sự kiện này.</p>{confirmCancel?<><p>Hủy chỗ của bạn và rút phần điểm hot đã góp?</p><div className="button-row"><button className="secondary" disabled={busy} onClick={()=>setConfirmCancel(false)}>Giữ chỗ</button><button className="danger" disabled={busy} onClick={()=>form(true)}>Xác nhận hủy</button></div></>:<button className="secondary" disabled={busy} onClick={()=>setConfirmCancel(true)}>Hủy đăng ký</button>}</>
      :<form onSubmit={e=>{e.preventDefault();void form(false)}}><label>Người đăng ký<input readOnly value={actor.name}/></label><label>Email của phiên này<input readOnly value={actor.email??''}/></label><button disabled={busy} className="primary">Xác nhận đăng ký<ArrowRight size={15}/></button></form>
      :<><p>Dùng tài khoản GatherSignal để đăng ký sự kiện này.</p><div className="button-row">
        <button className="primary" onClick={()=>openAccount('signup')}>Tạo tài khoản<ArrowRight size={15}/></button>
        <button className="secondary" onClick={()=>openAccount('login')}>Đăng nhập</button></div></>}</section>}
    {event.source==='luma'&&<section className="action-box"><div className="section-title"><Ticket size={17}/><h3>{lumaSlug?'Nguồn sự kiện':'Đăng ký trên Luma'}</h3></div>{lumaUrl?<a className="primary external-link" target="_blank" rel="noreferrer" href={lumaUrl}>{lumaSlug?'Xem sự kiện gốc trên Luma':'Mở trang Luma'}<ArrowUpRight size={16}/></a>:<p>Host chưa cung cấp liên kết Luma cho sự kiện này.</p>}</section>}
    {event.id==='a'&&state.currentUser?.role==='host'&&<ImportGuests {...actions}/>}
    {event.id==='a'&&<p className="fineprint">Host đồng bộ đăng ký từ tệp CSV xuất trên Luma.{event.lastImportedAt?' Lần nhập gần nhất: '+new Date(event.lastImportedAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):' Chưa có lần nhập.'}</p>}
    <section className="breakdown"><div className="section-title"><Flame size={18}/><h3>Điểm hot đến từ đâu?</h3></div><p>Điểm của mỗi khách được chốt lúc đăng ký. Hủy chỗ sẽ trừ đúng số điểm đã góp.</p>
    {approved.map(r=><button key={r.personId} className="choice" disabled={r.personId!==actor?.id&&!state.people.some(p=>p.id===r.personId)} onClick={()=>r.personId&&openPerson(r.personId)}><span className={'avatar '+r.personId}>{initials(r.name||'Khách')}</span><span><strong>{r.name??'Khách'}<ArrowUpRight size={12}/></strong><small>{r.checkedIn?'Đã check-in':'Đã đăng ký'}</small></span><b>+{number(r.weight)}</b></button>)}
    {anonymous>0&&<div className="choice"><span className="avatar"><Users size={17}/></span><span><strong>{anonymous} khách ẩn danh</strong><small>Đã đăng ký</small></span><b>+{number(anonymousHeat)}</b></div>}
    {!event.registrationCount&&<p className="empty-inline">Chưa có đăng ký đã xác nhận.</p>}</section>
  </>
}
