import { Cat, Crown, Gamepad2, Ghost, Rocket, Zap } from 'lucide-react'

export const icons = { gamepad: Gamepad2, ghost: Ghost, rocket: Rocket, cat: Cat, zap: Zap, crown: Crown }
export const colors = { cyan: '#0b87a3', violet: '#7a4fc9', lime: '#5b8a10', amber: '#c47a00', rose: '#d0315f', blue: '#1f4fd1' }

export function Avatar({ value, size = 22 }: { value: string, size?: number }) {
  const [icon, color] = value.split('-')
  const Icon = Object.hasOwn(icons, icon) ? icons[icon as keyof typeof icons] : Gamepad2
  return <Icon size={size} color={Object.hasOwn(colors, color) ? colors[color as keyof typeof colors] : colors.cyan} aria-hidden="true"/>
}
