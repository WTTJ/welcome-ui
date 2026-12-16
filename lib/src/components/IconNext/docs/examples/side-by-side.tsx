import { Fragment } from 'react'

import { Icon } from '@/components/Icon'
import {
  BellIcon,
  FolderFullIcon,
  HeartIcon,
  PlusIcon,
  TimesIcon,
  TrashIcon,
} from '@/components/IconNext/icons'

// same icons, same sizes, same color: old on the left, new on the right
const rows = [
  { icon: PlusIcon, name: 'plus' },
  { icon: TimesIcon, name: 'times' },
  { icon: TrashIcon, name: 'trash' },
  { icon: HeartIcon, name: 'heart' },
  { icon: BellIcon, name: 'bell' },
  { icon: FolderFullIcon, name: 'folder-full' },
] as const

const Example = () => {
  return (
    <div className="grid grid-cols-[auto_auto_auto] gap-x-xl gap-y-md items-center justify-start">
      <b>name</b>
      <b>Icon (sprite)</b>
      <b>IconNext (named components)</b>
      {rows.map(({ icon: IconNext, name }) => (
        <Fragment key={name}>
          <code>{name}</code>
          <Icon className="text-brand-primary" name={name} size="xl" />
          <IconNext className="text-brand-primary" size="xl" />
        </Fragment>
      ))}
    </div>
  )
}

export default Example
