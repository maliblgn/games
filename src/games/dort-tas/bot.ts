import { rules } from './rules'

self.onmessage = ({ data }) => self.postMessage(rules.bot(data.state, data.level, data.roll))
