import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, ArrowUpRight, BadgeCheck, FileUp, Fingerprint, ScanSearch, Search, Shield, ShieldCheck, Database, TrendingUp, UserRound, Wallet } from 'lucide-react'
import WalletPanel from './Wallet'
import { api, initials, number, roleName, type ImportResult, type Person, type Persona, type SearchResult, type State } from './api'

export interface ActionProps {
  state: State
  busy: boolean
  run: (work:()=>Promise<void>)=>Promise<void>
  refresh: ()=>Promise<void>
  notify: (message:string)=>void
}
export function Identity({state,busy,run,refresh,notify,onSelect}:ActionProps & {onSelect:()=>void}) {
  const options: [Persona,string,string][]=[['member','Linh','Thành viên cộng đồng'],['builder','An','Builder · hồ sơ ảnh hưởng'],['host','Host CLB A','Nhập danh sách khách Luma'],['admin','Admin GatherSignal','Xét duyệt điểm ảnh hưởng']]
  const choose=(persona:Persona | null)=>run(async()=>{
    await api(persona?'/auth/demo':'/auth/logout',persona?{persona}:{})
    await refresh()
    notify(persona?'Đã đổi vai trò demo.':'Đã trở về chế độ khách.')
    onSelect()
  })
  return <><div className="dialog-intro"><span className="eyebrow">PHIÊN CỤC BỘ</span><h2>Chọn vai trò demo</h2><p>Mỗi vai trò có quyền riêng trong bản trình diễn trên máy này.</p></div><div className="choice-list">{options.map(([id,name,desc])=><button className="choice" key={id} disabled={busy} onClick={()=>choose(id)}><span className={'avatar '+id}>{initials(name)}</span><span><strong>{name}</strong><small>{desc}</small></span>{state.currentUser?.id===id?<BadgeCheck size={19}/>:<ArrowRight size={17}/>}</button>)}</div>{state.currentUser&&<button disabled={busy} className="secondary full" onClick={()=>choose(null)}>Thoát phiên demo</button>}</>
}

export function ImportGuests({busy,run,refresh,notify}:ActionProps) {
  const [samples,setSamples]=useState<Record<string,string>>({})
  const [sampleError,setSampleError]=useState('')
  const [csv,setCsv]=useState('')
  const [sample,setSample]=useState('')
  const [filename,setFilename]=useState('')
  const [preview,setPreview]=useState<ImportResult|null>(null)
  const previewTitle=useRef<HTMLHeadingElement>(null)
  useEffect(()=>{if(preview)previewTitle.current?.focus()},[preview])
  const [lastImport,setLastImport]=useState('')
  useEffect(()=>{let live=true;api<Record<string,string>>('/events/a/samples').then(d=>{if(live)setSamples(d)}).catch(e=>{if(live)setSampleError(e.message)});return()=>{live=false}},[])
  const change=(value:string,kind='')=>{setCsv(value);setSample(kind);setPreview(null);setLastImport('')}
  const go=(e:FormEvent)=>{e.preventDefault();void run(async()=>{if(preview){
    await api('/events/a/import',{csv});await refresh();setPreview(null);setLastImport('Đã cập nhật danh sách khách.'); notify('Đã nhập danh sách Luma.')
  }else {setPreview(await api<ImportResult>('/events/a/preview',{csv}));setLastImport('')}})}
  return <form className="action-box" onSubmit={go}><div className="section-title"><FileUp size={18}/><h3>Nhập khách từ Luma</h3></div><p>Chọn bản CSV mẫu hoặc tải tệp xuất từ Luma, rồi xem trước dữ liệu.</p>
    {sampleError&&<p role="alert" className="error">{sampleError}</p>}
    <label>Bản mẫu<select disabled={busy} value={sample} onChange={e=>change(samples[e.target.value]??'',e.target.value)}><option value="">Chọn bản CSV</option>{[['initial','1 · Hai khách đầu tiên'],['builder','2 · Thêm builder An'],['checkin','3 · Check-in An']].map(([id,text])=><option key={id} value={id} disabled={!samples[id]}>{text}</option>)}</select></label>
    <label className="upload">Tải tệp CSV<span className="file-control">{filename || 'Chọn tệp từ thiết bị'}</span><input type="file" accept=".csv,text/csv" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)void run(async()=>{if(f.size>500_000)throw Error('Chọn tệp CSV nhỏ hơn 500 KB.');change(await f.text());setFilename(f.name)})}}/></label>
    <label>Nội dung CSV<textarea placeholder="name,email,approval_status,…" rows={4} value={csv} onChange={e=>change(e.target.value)} disabled={busy}/></label>
    {preview && <section className="preview" aria-label="Bản xem trước"><h4 ref={previewTitle} tabIndex={-1}>Bản xem trước · {number(preview.projectedHeat)} điểm hot sau khi nhập</h4><p>{preview.summary.total} dòng · {preview.summary.approved} đã duyệt · {preview.summary.checkedIn} check-in · {preview.summary.errors} lỗi</p><div className="data-scroll"><table><thead><tr><th>Khách</th><th>Trạng thái</th><th>Check-in</th></tr></thead><tbody>{preview.rows.map((r,i)=><tr key={i}><td>{r.name||r.email}</td><td>{r.error||({approved:'Đã duyệt',pending:'Chờ duyệt',cancelled:'Đã hủy'}[r.status]??r.status)}</td><td>{r.checkedIn?'Có':'—'}</td></tr>)}</tbody></table></div></section>}
    {lastImport&&<p className="success" role="status">{lastImport}</p>}
    <button className="primary" disabled={busy||!csv.trim()||Boolean(preview?.summary.errors)}>{preview?'Xác nhận nhập CSV':'Xem trước CSV'}<ArrowRight size={16}/></button></form>
}

export function SearchPanel({openEvent,openPerson,busy,run,query,setQuery,results,setResults}:{openEvent:(id:string)=>void;openPerson:(id:string)=>void;query:string;setQuery:(q:string)=>void;results:SearchResult|null;setResults:(r:SearchResult|null)=>void} & Pick<ActionProps,'busy'|'run'>) {
  const submit=(q:string)=>{setQuery(q);setResults(null);void run(async()=>{setResults(await api<SearchResult>('/search',{query:q}))})}
  return <><div className="dialog-intro"><span className="dialog-mark"><ScanSearch/></span><h2>Tìm sự kiện với AI</h2><p>Hỏi về sự kiện hoặc builder từ dữ liệu cộng đồng đã công khai.</p></div>
    <form onSubmit={e=>{e.preventDefault();submit(query)}}><label>Câu hỏi<input required maxLength={500} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Ở Đà Nẵng có workshop nào cho người mới?"/></label><button disabled={busy||!query.trim()} className="primary"><Search size={16}/>{busy?'Đang tìm…':'Tìm kiếm'}</button></form>
    {!results && <div className="suggestions">{['Workshop Solana cho người mới ở Đà Nẵng','An đã đăng ký sự kiện nào?'].map(s=><button key={s} disabled={busy} onClick={()=>submit(s)}>{s}<ArrowUpRight size={14}/></button>)}</div>}
    {results&&<section className="results"><span className="eyebrow">{/fallback|local|rule|deterministic/i.test(results.mode)?'TRUY XUẤT CỤC BỘ':'GỢI Ý TỪ DỮ LIỆU CÔNG KHAI'}</span><p>{results.answer}</p>{results.events.map(r=><button key={r.id} className="choice" data-return={'event-'+r.id} onClick={()=>openEvent(r.id)}><span><strong>{r.title}</strong><small>{r.reason}</small></span><ArrowUpRight size={17}/></button>)}{results.people.map(r=><button key={r.id} className="choice" data-return={'person-'+r.id} onClick={()=>openPerson(r.id)}><UserRound size={18}/><span><strong>{r.name}</strong><small>{r.reason}</small></span><ArrowUpRight size={17}/></button>)}</section>}</>
}

export function Profile({person,state,busy,run,refresh,notify}:ActionProps&{person:Person}) {
  const [proof,setProof]=useState('')
  const [reason,setReason]=useState('')
  const status=person.credential==='devnet'?'Đã xác minh trên devnet':person.credential==='demo'?'Mốc demo do admin duyệt':'Chưa có chứng nhận'
  const CredentialIcon=person.credential==='devnet'?ShieldCheck:Shield
  const proofAddress=person.proofAddress
  const grant=()=>run(async()=>{await api('/admin/grant',{personId:person.id,reason:reason.trim()});await refresh();notify('Đã duyệt mốc 55 cho '+person.name+'.')})
  const verify=(e:FormEvent)=>{e.preventDefault();void run(async()=>{await api('/admin/verify',{personId:person.id,proofAddress:proof.trim()});await refresh();notify('Đã xác minh chứng nhận devnet.')})}
  return <><header className="dialog-intro pass-owner">
      <span className={'avatar big '+person.id}>{initials(person.name)}</span>
      <div><div className="eyebrow">HỒ SƠ CỘNG ĐỒNG</div><h2>{person.name}</h2>
      <p>{person.id==='builder'?'Builder':roleName(person.role)} · {(person.topics||['Solana']).join(' · ')}</p></div>
    </header>
    <section className="score-box reputation-pass" aria-label="Thẻ điểm ảnh hưởng">
      <div className="pass-face">
        <span><TrendingUp size={16}/>Điểm ảnh hưởng</span>
        <strong>{number(person.score)}</strong>
      </div>
      <dl><div><dt>Mốc cơ sở</dt><dd>{number(person.baseScore)}</dd></div>
        <div><dt>Điểm tham dự</dt><dd>+{number(person.attendanceBonus)}</dd></div></dl>
    </section>
    <section className="action-box proof-card">
      <div className="section-title"><CredentialIcon size={18}/><h3>Chứng nhận ảnh hưởng</h3></div>
      <p className={'proof-status '+person.credential}>{status}</p>
      {person.reviewReason&&<p><b>Căn cứ lần xét mốc đầu tiên</b><br/>{person.reviewReason}</p>}
      {person.credential==='devnet'&&proofAddress&&<a className="text-btn" rel="noreferrer" target="_blank" href={'https://explorer.solana.com/address/'+encodeURIComponent(proofAddress)+'?cluster=devnet'}>Xem trên Solana Explorer<ArrowUpRight size={15}/></a>}
      <div className="proof-storage"><Database size={15}/><span>Điểm và lượt check-in lưu trong SQLite của GatherSignal.
        {person.credential==='devnet'?' Backend đã đối chiếu chứng nhận với Solana devnet khi duyệt mốc.':person.credential==='demo'?' Admin đã duyệt mốc này trong bản demo cục bộ.':' Mốc khởi đầu được cấp khi tạo hồ sơ.'}</span></div>
    </section>
    <WalletPanel person={person} {...{state,busy,run,refresh,notify}}/>
    {state.currentUser?.role==='admin'&&person.id==='builder'&&<section className="action-box"><div className="section-title"><Fingerprint size={18}/><h3>Xét duyệt mốc ảnh hưởng</h3></div><p>Admin xét mốc 55 điểm Solana cho An. Điểm tham dự tích lũy lại từ mốc mới.</p>{person.baseScore<55&&<label>Căn cứ xét duyệt công khai<textarea value={reason} maxLength={400} rows={2} onChange={e=>setReason(e.target.value)} placeholder="Mô tả đóng góp và phạm vi công nhận"/></label>}<button className="primary" disabled={busy||person.baseScore>=55||!reason.trim()} onClick={grant}>{person.baseScore>=55?'Đã duyệt mốc 55':'Duyệt mốc demo 55'}</button><form onSubmit={verify}><label>Địa chỉ chứng nhận devnet<input value={proof} onChange={e=>setProof(e.target.value)} placeholder="Địa chỉ tài khoản SAS" required/></label><button className="secondary" disabled={busy||!proof.trim()}><Wallet size={15}/>Xác minh chứng nhận</button></form></section>}</>
}
