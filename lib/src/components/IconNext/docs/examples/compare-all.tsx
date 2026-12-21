import { Fragment } from 'react'

import { Icon } from '@/components/Icon'
import * as iconCollections from '@/components/Icon/icons'
import type { IconName } from '@/components/Icon/types'
import * as nextIcons from '@/components/IconNext/icons'

const collections = Object.entries(iconCollections).filter(
  ([key, value]) => Array.isArray(value) && key !== 'icons'
) as [string, readonly IconName[]][]

// "angle-left-b" -> "AngleLeftBIcon"
const toComponentName = (name: string) =>
  `${name
    .split('-')
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')}Icon`

const nextIconsByName = nextIcons as Record<string, (typeof nextIcons)[keyof typeof nextIcons]>

// Every icon of the old sprite, rendered with the old Icon and with the named component of
// IconNext. Icons that do not exist in IconNext are skipped.
const Example = () => {
  return (
    <div className="flex flex-col gap-xl">
      {collections.map(([collectionName, names]) => {
        const available = [...new Set(names)].filter(name => toComponentName(name) in nextIcons)

        return (
          <Fragment key={collectionName}>
            <b>
              {collectionName} ({available.length})
            </b>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-md">
              {available.map(name => {
                const IconComponent = nextIconsByName[toComponentName(name)]

                return (
                  <div className="flex items-center gap-sm" key={name}>
                    <Icon name={name} size="lg" />
                    <IconComponent size="lg" />
                    <small>{name}</small>
                  </div>
                )
              })}
            </div>
          </Fragment>
        )
      })}
    </div>
  )
}

export default Example
