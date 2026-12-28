import { useRef, useState } from 'react'
import { User } from 'lucide-react'
import { deleteAccount, logout, saveAvatar } from './account'
import { Privacy, useAccount } from './AuthGate'
import type { Profile } from './account'
import { openDialog } from '../shared/back'
import { PasswordForm } from './PasswordForm'
import { useStaff } from './staff'
import { Avatar, colors, icons } from './Avatar'

export function AccountMenu() {
  const { username, profile, setProfile } = useAccount()
  if (profile) return <Member profile={profile} setProfile={setProfile}/>
  return <a className="btn account-button" href={'#/profil/' + username}><User size={19}/> <span>{username || 'Hesap'}</span></a>
}

function Member({ profile, setProfile }: { profile: Profile, setProfile: (profile: Profile) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [notice, setNotice] = useState('')
  const [opened, setOpened] = useState(false)
  const staff = useStaff(opened)
  const [icon, color] = profile.avatar.split('-')

  async function choose(avatar: string) {
    setNotice('')
    if (await saveAvatar(profile.id, avatar)) setProfile({ ...profile, avatar })
    else setNotice('Avatar kaydedilemedi.')
  }

  async function remove() {
    if (!window.confirm('Hesabın, skorların ve profilin kalıcı olarak silinsin mi? Bu işlem geri alınamaz.')) return
    if (!await deleteAccount()) setNotice('Hesap silinemedi. Tekrar dene.')
  }

  return <>
    <button className="btn account-button" onClick={() => { setOpened(true); openDialog(dialog.current) }}>
      <Avatar value={profile.avatar}/> <span>{profile.username}</span>
    </button>
    <dialog ref={dialog} className="sheet-dialog" aria-labelledby="account-title" onClose={() => setNotice('')}>
      <h2 id="account-title">{profile.username}</h2>
      <div className="choices">
        {Object.keys(icons).map(name => <button key={name} aria-label={'Simge ' + name} aria-pressed={icon === name}
          onClick={() => choose(name + '-' + color)}><Avatar value={name + '-' + color}/></button>)}
      </div>
      <div className="choices">
        {Object.entries(colors).map(([name, hex]) => <button key={name} aria-label={'Renk ' + name}
          aria-pressed={color === name} onClick={() => choose(icon + '-' + name)}><i style={{ background: hex }}/></button>)}
      </div>
      <p role="status">{notice}</p>
      <a className="btn btn-main" href={'#/profil/' + profile.username}>Profilim</a>
      {staff && <a className="btn" href="#/yonetim">Yönetim</a>}
      <PasswordForm username={profile.username}/>
      <button className="btn" onClick={logout}>Çıkış yap</button>
      <button className="btn danger" onClick={remove}>Hesabı sil</button>
      <Privacy/>
      <button className="btn" onClick={() => dialog.current?.close()}>Kapat</button>
    </dialog>
  </>
}
