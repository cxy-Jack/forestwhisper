export { toast } from 'maotaui'

export function eventValue(event: Event) {
  return (event as CustomEvent<{ value: string }>).detail.value
}
