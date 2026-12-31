import type { IconNextComponent } from '@/components/IconNext'
import {
  BellIcon,
  CalendarIcon,
  FireIcon,
  HeartIcon,
  UserCheckIcon,
} from '@/components/IconNext/icons'

// names coming from an API or a CMS are only known at runtime: build a small typed map with
// the icons you need. Only those icons end up in the bundle.
const icons = {
  bell: BellIcon,
  calendar: CalendarIcon,
  fire: FireIcon,
  heart: HeartIcon,
  'user-check': UserCheckIcon,
} satisfies Record<string, IconNextComponent>

const namesFromData: (keyof typeof icons)[] = ['fire', 'heart', 'bell', 'calendar', 'user-check']

const Example = () => {
  return (
    <>
      {namesFromData.map(name => {
        const IconComponent = icons[name]

        return <IconComponent key={name} size="xl" />
      })}
    </>
  )
}

export default Example
