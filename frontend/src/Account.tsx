import { t } from './locale'
import { type FormEvent } from 'react'
import { ArrowRight, BadgeCheck } from 'lucide-react'
import { api, initials, number, type Persona, type State } from './api'
import { type ActionProps } from './Actions'

export type AccountMode = 'signup' | 'login'
interface AccountProps extends Pick<ActionProps,'state'|'busy'|'run'|'notify'> {
  mode:AccountMode
  demoEnabled:boolean
  switchMode:(mode:AccountMode)=>void
  onSession:(state:State)=>void
  openPerson:(id:string)=>void
}

const personas:[Persona,string,string][]=[
  ['member','Linh','Thành viên cộng đồng'],['builder','An','Builder · hồ sơ ảnh hưởng'],
  ['host','Host CLB A','Nhập danh sách khách Luma'],['admin','Admin GatherSignal','Xét duyệt điểm ảnh hưởng'],
]

export default function Account({state,busy,run,notify,mode,demoEnabled,switchMode,onSession,openPerson}:AccountProps) {
  const user=state.currentUser
  const signup=mode==='signup'
  const title=signup?t("Tạo tài khoản"):t("Đăng nhập")
  const changeSession=(path:string,body:unknown,message:string)=>run(async()=>{
    const next=await api<State>('/auth/'+path,body)
    onSession(next)
    notify(message)
  })
  const submit=(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault()
    const fields=new FormData(event.currentTarget)
    const credentials={email:fields.get('email'),password:fields.get('password')}
    const body=signup?{...credentials,name:fields.get('name'),publicProfile:fields.has('publicProfile')}:credentials
    void changeSession(mode,body,signup?t("Đã tạo tài khoản."):t("Đã đăng nhập."))
  }
  return <>
    {user?<><div className="dialog-intro"><h2>{user.name}</h2><p>{user.email}</p><p>{t("Uy tín tài khoản")} <strong>{number(user.score)}</strong></p></div>
      <div className="button-row">
        <button className="primary" disabled={busy} onClick={()=>openPerson(user.id)}>{t("Xem hồ sơ của tôi")}</button>
        <button className="secondary" disabled={busy} onClick={()=>changeSession('logout',{},t("Đã đăng xuất."))}>{t("Đăng xuất")}</button>
      </div></>:<>
      <div className="dialog-intro"><h2>{title}</h2>{signup&&<p>{t("Hồ sơ mới bắt đầu với 1 điểm ảnh hưởng.")}</p>}</div>
      <form onSubmit={submit}>
        {signup&&<label>{t("Tên hiển thị")}<input name="name" autoComplete="name" required maxLength={160}/></label>}
        <label>Email<input name="email" type="email" autoComplete="username" required maxLength={254}/></label>
        <label>{t("Mật khẩu")}<input name="password" type="password" autoComplete={signup?'new-password':'current-password'}
          required minLength={signup?8:undefined} maxLength={128} aria-describedby={signup?'password-hint':undefined}/></label>
        {signup&&<><small id="password-hint" className="fineprint">{t("Dùng ít nhất 8 ký tự.")}</small>
          <label className="account-consent"><input name="publicProfile" type="checkbox"/>{t("Công khai hồ sơ thành viên")}</label></>}
        <button className="primary" disabled={busy}>{title}<ArrowRight size={16}/></button>
      </form>
      <p className="account-switch">{signup?t("Đã có tài khoản?"):t("Chưa có tài khoản?")} <button className="text-btn"
        disabled={busy} onClick={()=>switchMode(signup?'login':'signup')}>{signup?t("Đăng nhập"):t("Tạo tài khoản")}</button></p>
    </>}
    {demoEnabled&&<section className="action-box"><h3>{t("Chọn vai trò demo")}</h3>
      <p>{t("Mỗi vai trò có quyền riêng trong bản trình diễn trên máy này.")}</p>
      {personas.map(([id,name,desc])=><button className="choice" key={id} disabled={busy}
        onClick={()=>changeSession('demo',{persona:id},t("Đã đổi vai trò demo."))}>
        <span className={'avatar '+id}>{initials(name)}</span><span><strong>{name}</strong><small>{t(desc)}</small></span>
        {user?.id===id?<BadgeCheck size={19}/>:<ArrowRight size={17}/>}</button>)}
    </section>}
  </>
}
