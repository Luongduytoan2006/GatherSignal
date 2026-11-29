import { t } from './locale'
import { FileText, Sparkle } from 'lucide-react'
import { sourceName, type CommunityEvent } from './api'

const artworks: Record<string,string> = {
  a:'pass-art', b:'workshop-art',
  'showcase-rust-circle':'hardware-art', 'showcase-wallet-lab':'hardware-art',
  'showcase-indexer-night':'studio-art', 'showcase-design-clinic':'community-art',
  'showcase-anchor-lab':'hardware-art', 'showcase-mobile-studio':'studio-art',
  'showcase-payments-jam':'pass-art', 'showcase-data-cafe':'community-art',
  'showcase-design-sprint':'studio-art', 'showcase-frontend-lab':'workshop-art',
  'showcase-open-source':'community-art', 'showcase-game-jam':'studio-art',
  'showcase-demo-night':'showcase-art', 'showcase-year-in-review':'showcase-art',
}

export function EventArt({event,className}: {event:CommunityEvent;className:string}) {
  return <span aria-hidden="true" className={className+' '+(artworks[event.id]??'wave-art')}/>
}

export function SourceTag({event,showClub=false}: {event:CommunityEvent;showClub?:boolean}) {
  return <span className={'chip '+event.source}>{event.source==='luma'?<Sparkle size={11}/>:<FileText size={10}/>}
    {sourceName(event)}{event.id.startsWith('luma-demo-') && ' '+t("· Mô phỏng")}{showClub && ' · '+event.club}</span>
}
