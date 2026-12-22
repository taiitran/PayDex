import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

export default function ScreenDialog({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])

  return <dialog ref={dialog} className="studio bag-dialog" aria-label={title}
    onCancel={event => { event.preventDefault(); close() }}>
    <header className="banner"><h2>{title}</h2><button className="blue" onClick={close}>Close</button></header>
    {children}
  </dialog>
}
