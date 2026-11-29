import { useEffect, useState } from 'react'
import { ArrowRight, ArrowUpRight, Check, Fingerprint, ShieldCheck, Ticket } from 'lucide-react'
import type { ActionProps } from './Actions'
import { api, number, type State } from './api'
import { localizedSeed, t } from './locale'

interface PassportProof {
  network: 'simulation'
  issuer: string
  recipient: string
  address: string
  signature: string
  rank: number
}

export default function Passport({state,busy,run,refresh,openAccount,openEvent}:ActionProps & {openAccount:()=>void;openEvent:(id:string)=>void}) {
  const [proof,setProof]=useState<PassportProof|null>(null)
  const [loadError,setLoadError]=useState('')
  const [attempt,setAttempt]=useState(0)
  const [verifiedFor,setVerifiedFor]=useState('')
  useEffect(()=>{
    let active=true
    setLoadError('')
    api<PassportProof>('/passport-demo')
      .then(data=>{if(active)setProof(data)})
      .catch(err=>{if(active)setLoadError(err.message)})
    return ()=>{active=false}
  },[attempt])

  const actor=state.currentUser
  const event=state.events.find(e=>e.id==='b')
  const signedUp=event?.registrations.find(r=>r.personId===actor?.id&&r.status==='approved')
  const isAn=actor?.id==='builder'
  const verified=isAn&&verifiedFor===actor.id
  const verify=()=>run(async()=>{
    const result=await api<{verified:boolean;network:string;rank:number}>('/passport-demo/verify',{})
    if(!result.verified||result.network!=='simulation'||result.rank!==proof?.rank)throw new Error(t("CLB B chưa xác minh được chứng nhận."))
    setVerifiedFor('builder')
  })
  const register=()=>run(async()=>{
    await api<State>('/passport-demo/register',{})
    await refresh()
  })
  return <div className="passport">
    <header className="dialog-intro"><span className="passport-network"><Fingerprint size={14}/>{t("Mô phỏng Solana · LiteSVM")}</span>
      <h2>{t("Một chứng nhận, hai câu lạc bộ")}</h2>
      <p>{t("CLB A xác nhận An từng hướng dẫn một workshop Solana. CLB B có thể tự kiểm tra chứng nhận đó khi An đăng ký sự kiện của họ.")}</p></header>
    {loadError?<div className="error" role="alert">{loadError} <button className="text-btn" onClick={()=>setAttempt(n=>n+1)}>{t("Thử lại")}</button></div>
      :!proof?<p role="status">{t("Đang tải chứng nhận…")}</p>:<>
      <section className="passport-card" aria-label={t("Chứng nhận của An")}><div className="passport-rank"><ShieldCheck size={20}/><span>{t("Mốc builder")}</span><strong>{number(proof.rank)}</strong></div>
        <div className="passport-issued"><span>{t("Nơi cấp")}</span><strong>{t("CLB A")}</strong><span>{t("Người nhận")}</span><strong>An</strong><span>{t("Đóng góp")}</span><strong>{t("Hướng dẫn workshop Solana")}</strong></div></section>
      <section className="action-box"><div className="section-title"><Ticket size={18}/><h3>{t("Dùng tại CLB B")}</h3></div>
        <p>{t("CLB B tin tưởng khóa cấp của CLB A. Khi An xuất trình chứng nhận, CLB B kiểm tra chữ ký, người nhận và mốc builder trước khi tính điểm hot.")}</p>
        {!event?<p role="alert">{t("Chưa tìm thấy workshop của CLB B.")}</p>
          :!isAn?<><p>{actor?t("Chứng nhận này thuộc về An. Hãy đổi sang tài khoản demo của An."):t("Đăng nhập bằng tài khoản demo của An để xuất trình chứng nhận.")}</p><button className="primary" disabled={busy} onClick={openAccount}>{actor?t("Đổi tài khoản"):t("Đăng nhập")}<ArrowRight size={15}/></button></>
          :signedUp?<><p className="success" role="status"><Check size={16}/>{signedUp.proofNetwork==='simulation'?t("Đã đăng ký bằng chứng nhận mô phỏng."):t("An đã đăng ký bằng form thường.")}</p>
            <p><strong>+{number(signedUp.weight)}</strong> {t("điểm hot từ An")} · <strong>{number(event.heat)}</strong> {t("điểm hot hiện tại")}</p>
            {signedUp.proofNetwork!=='simulation'&&<p>{t("Để thử bằng chứng nhận, mở sự kiện và hủy chỗ hiện tại.")}</p>}
            <button className="secondary" disabled={busy} onClick={()=>openEvent(event.id)}>{t("Mở sự kiện")} · {localizedSeed(event.title)}<ArrowRight size={15}/></button></>
          :verified?<><p className="success" role="status"><Check size={16}/>{t("CLB B đã xác minh mốc builder của An.")}</p>
            <p>{t("Khi đăng ký, An sẽ góp")} <strong>{number(proof.rank+actor.attendanceBonus)}</strong> {t("điểm hot")} ({number(proof.rank)} {t("điểm chứng nhận")} + {number(actor.attendanceBonus)} {t("điểm tham gia")}).</p>
            <button className="primary" disabled={busy} onClick={register}>{t("Đăng ký Solana Workshop")}<ArrowRight size={15}/></button></>
          :<button className="primary" disabled={busy} onClick={verify}><ShieldCheck size={16}/>{t("Xác minh tại CLB B")}</button>}
      </section>
      <details className="passport-proof"><summary>{t("Xem bằng chứng kỹ thuật")}</summary><p>{t("Đây là dữ liệu demo. Giao dịch có chữ ký chạy bằng chương trình Solana Attestation Service trong LiteSVM, một mạng mô phỏng cục bộ.")}</p>
        <dl>{[[t("Khóa nơi cấp"),proof.issuer],[t("Khóa người nhận"),proof.recipient],[t("Địa chỉ chứng nhận"),proof.address],[t("Chữ ký giao dịch"),proof.signature]].map(([label,value])=><div key={label}><dt>{label}</dt><dd><code>{value}</code></dd></div>)}</dl>
        <a href="/api/passport-demo" target="_blank" rel="noreferrer">{t("Mở bằng chứng JSON")}<ArrowUpRight size={14}/></a></details>
    </>}
  </div>
}
