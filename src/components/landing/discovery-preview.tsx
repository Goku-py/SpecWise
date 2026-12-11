"use client"

import { useId, useState, type PointerEvent } from "react"
import { motion, useMotionValue, useSpring } from "motion/react"
import { ArrowUpRight } from "lucide-react"
import Link from "next/link"
import { useReducedMotion } from "@/hooks/use-reduced-motion"

const studies = [
  { name: "Everyday", word: "GO LIGHT.", detail: "Portability. Battery life. Room to think.", index: "01", color: "#d8ed79" },
  { name: "Creative", word: "MAKE MORE.", detail: "Memory. Display. Space for the next idea.", index: "02", color: "#efac8b" },
  { name: "Gaming", word: "PLAY ON.", detail: "Graphics. Refresh rate. Your kind of game.", index: "03", color: "#b8c8ed" },
]

/** A custom hardware study, explicitly illustrative. It never scores products. */
export function DiscoveryPreview() {
  const [selected, setSelected] = useState(0)
  const study = studies[selected]
  const reduced = useReducedMotion()
  const id = useId().replace(/:/g, "")
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const tiltX = useSpring(x, { stiffness: 90, damping: 22 })
  const tiltY = useSpring(y, { stiffness: 90, damping: 22 })
  function move(event: PointerEvent<HTMLDivElement>) {
    if (reduced || event.pointerType !== "mouse") return
    const rect = event.currentTarget.getBoundingClientRect()
    x.set(-(event.clientY - rect.top - rect.height / 2) / rect.height * 9)
    y.set((event.clientX - rect.left - rect.width / 2) / rect.width * 12)
  }
  return <div className="hardware-study" onPointerMove={move} onPointerLeave={() => { x.set(0); y.set(0) }}>
    <div className="study-topline"><span>SW / OBJECT STUDY</span><span>ILLUSTRATION — NOT A PRODUCT</span></div>
    <span className="study-background-word" aria-hidden="true">POSSIBILITY.</span>
    <div className="study-object" aria-hidden="true">
      <motion.svg viewBox="0 0 800 470" className="study-laptop" style={{ rotateX: reduced ? 0 : tiltX, rotateY: reduced ? 0 : tiltY }}>
        <defs>
          <linearGradient id={`${id}-metal`} x1="90" y1="335" x2="680" y2="430" gradientUnits="userSpaceOnUse"><stop stopColor="#e5e6de" /><stop offset=".4" stopColor="#9a9f95" /><stop offset="1" stopColor="#d0d4c6" /></linearGradient>
          <linearGradient id={`${id}-rim`} x1="180" y1="25" x2="650" y2="310" gradientUnits="userSpaceOnUse"><stop stopColor="#a1a69b" /><stop offset=".5" stopColor="#41483c" /><stop offset="1" stopColor="#a6ac9e" /></linearGradient>
          <radialGradient id={`${id}-screen`}><stop stopColor={study.color} stopOpacity=".22" /><stop offset="1" stopColor="#10180e" /></radialGradient>
          <filter id={`${id}-shadow`}><feGaussianBlur stdDeviation="16" /></filter>
        </defs>
        <ellipse cx="424" cy="420" rx="255" ry="23" fill="#000" opacity=".4" filter={`url(#${id}-shadow)`} />
        <g transform="rotate(-8 400 235)">
          <rect x="174" y="27" width="450" height="293" rx="12" fill={`url(#${id}-rim)`} />
          <rect x="181" y="34" width="436" height="277" rx="8" fill="#0c100b" />
          <rect x="191" y="44" width="416" height="256" rx="3" fill={`url(#${id}-screen)`} />
          <circle cx="400" cy="38" r="2" fill="#a6ac9e" />
          <g opacity=".3" stroke={study.color} strokeWidth=".6">{Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx="400" cy="169" rx={48 + i * 18} ry={34 + i * 9} transform={`rotate(${i * 12} 400 169)`} />)}</g>
          <text x="214" y="74" fill={study.color} fontSize="11" fontFamily="monospace">SPECWISE / STUDY {study.index}</text>
          <text x="214" y="188" fill={study.color} fontSize="48" fontWeight="600" fontFamily="Arial, sans-serif" letterSpacing="-3">{study.word}</text>
          <text x="214" y="276" fill="#b6bdab" fontSize="10" fontFamily="monospace">YOUR NEEDS. YOUR NEXT MACHINE.</text>
          <path d="M174 320H624L732 407Q735 414 718 418H90Q73 414 78 407Z" fill={`url(#${id}-metal)`} stroke="#b9bfb1" strokeWidth="1" />
          <path d="M189 328H607L666 377H139Z" fill="#30362b" />
          <g stroke="#88917f" strokeWidth="1.1" opacity=".65">{Array.from({ length: 5 }, (_, i) => <path key={i} d={`M${181 - i * 10} ${337 + i * 8}H${614 + i * 10}`} />)}{Array.from({ length: 17 }, (_, i) => <path key={i} d={`M${195 + i * 24} 330L${155 + i * 30} 375`} />)}</g>
          <path d="M324 383H478L495 406H308Z" fill="#9ca493" stroke="#7e8876" strokeWidth=".8" />
          <path d="M78 407Q399 419 732 407L719 423H91Z" fill="#7f8975" />
          <path d="M365 415H444" stroke="#424c39" strokeWidth="3" />
        </g>
      </motion.svg>
    </div>
    <div className="study-bottomline"><div aria-live="polite"><span className="study-index">/{study.index}</span><p key={selected} className="animate-fade-in">{study.detail}</p></div><div className="study-controls" role="group" aria-label="Explore a hardware study">{studies.map((item, i) => <button key={item.name} type="button" aria-pressed={selected === i} onClick={() => setSelected(i)}>{item.name}<span aria-hidden="true">{selected === i ? "●" : "○"}</span></button>)}</div><Link href="/quiz" aria-label="Find my laptop" className="study-action"><ArrowUpRight className="size-6" /></Link></div>
  </div>
}
