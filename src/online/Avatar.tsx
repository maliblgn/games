import { Cat, Crown, Gamepad2, Ghost, Rocket, Zap } from 'lucide-react'

export const icons = { gamepad: Gamepad2, ghost: Ghost, rocket: Rocket, cat: Cat, zap: Zap, crown: Crown }
export const colors = { cyan: '#68f6ff', violet: '#cba3ff', lime: '#c0ff49', amber: '#ffd77c', rose: '#ff7d9b', blue: '#6aa8ff' }

export function Avatar({ value, size = 22 }: { value: string, size?: number }) {
  const [icon, color] = value.split('-')
  const Icon = Object.hasOwn(icons, icon) ? icons[icon as keyof typeof icons] : Gamepad2
  return <Icon size={size} color={Object.hasOwn(colors, color) ? colors[color as keyof typeof colors] : colors.cyan} aria-hidden="true"/>
}
