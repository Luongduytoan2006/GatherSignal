import { t } from './locale'
import { useEffect, useState } from 'react'
import { getWallets } from '@wallet-standard/app'
import { Wallet as WalletIcon } from 'lucide-react'
import { api, type Person } from './api'
import type { ActionProps } from './Actions'

interface Account { address:string; features:readonly string[] }
interface Connect { connect:()=>Promise<{accounts:readonly Account[]}> }
interface Sign { signMessage:(input:{account:Account;message:Uint8Array})=>Promise<{signature:Uint8Array}[]> }
interface Phantom {connect:()=>Promise<{publicKey:{toString():string}}>; signMessage:(message:Uint8Array,encoding:'utf8')=>Promise<{signature:Uint8Array}>}
function availableWallets() {
  const standard=getWallets().get().filter(w=>w.chains.some(c=>c.startsWith('solana:'))&&w.features['standard:connect']&&w.features['solana:signMessage'])
  const choices=standard.map(w=>({name:w.name,connect:async()=>{
    const {accounts}=await (w.features['standard:connect'] as Connect).connect()
    const account=accounts.find(a=>a.features.includes('solana:signMessage'))
    if(!account)throw Error(t("Chọn tài khoản Solana có hỗ trợ ký thông điệp."))
    return {address:account.address,sign:async(message:Uint8Array)=>{
      const [result]=await (w.features['solana:signMessage'] as Sign).signMessage({account,message})
      return result.signature
    }}
  }}))
  const phantom=(window as Window & {phantom?:{solana?:Phantom}}).phantom?.solana
  if(phantom&&!choices.some(w=>w.name==='Phantom'))choices.push({name:'Phantom',connect:async()=>{
    const {publicKey}=await phantom.connect()
    return {address:publicKey.toString(),sign:async(message:Uint8Array)=>(await phantom.signMessage(message,'utf8')).signature}
  }})
  return choices
}
export default function Wallet({person,state,busy,run,refresh,notify}: ActionProps & {person:Person}) {
  const [choices,setChoices]=useState(availableWallets)
  const [selected,setSelected]=useState('')
  useEffect(()=>{
    const update=()=>setChoices(availableWallets())
    const registry=getWallets()
    const off=[registry.on('register',update),registry.on('unregister',update)]
    return()=>off.forEach(fn=>fn())
  },[])
  const own=state.currentUser?.id===person.id&&state.currentUser.role==='member'
  const link=()=>run(async()=>{
    const wallet=choices.find(w=>w.name===selected)??choices[0]
    if(!wallet)throw Error(t("Chưa tìm thấy ví Solana trong trình duyệt này."))
    const {address,sign}=await wallet.connect()
    const {message}=await api<{message:string}>('/wallet/challenge',{walletAddress:address})
    const signed=await sign(new TextEncoder().encode(message))
    await api('/wallet/verify',{walletAddress:address,signature:btoa(String.fromCharCode(...signed))})
    await refresh();notify(t("Đã xác minh quyền sở hữu ví."))
  })
  return <section className="action-box"><div className="section-title"><WalletIcon size={17}/><h3>{t("Ví Solana")}</h3></div>
    {person.walletAddress?<><p className="success">{t("Đã xác minh quyền sở hữu ví")}</p><code className="wallet-address">{person.walletAddress}</code></>:<>
    <p>{own?t("Liên kết địa chỉ ví bằng cách ký một thông điệp xác minh."):t("Chưa liên kết ví.")}</p>
    {own&&(choices.length?<>{choices.length>1&&<label>{t("Chọn ví")}<select value={selected||choices[0].name} onChange={e=>setSelected(e.target.value)}>{choices.map(c=><option key={c.name}>{c.name}</option>)}</select></label>}<button className="secondary" disabled={busy} onClick={link}>{t("Kết nối và ký bằng ví")}</button></>:<small>{t("Mở hồ sơ trong trình duyệt có ví Solana hỗ trợ ký thông điệp, chẳng hạn Phantom.")}</small>)}</>}
  </section>
}
