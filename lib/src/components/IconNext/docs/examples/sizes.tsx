import { PackageIcon } from '@/components/IconNext/icons'

const Example = () => {
  return (
    <>
      <PackageIcon size="xs" />
      <PackageIcon size="sm" />
      <PackageIcon />
      <PackageIcon size="lg" />
      <PackageIcon size="xl" />
      <PackageIcon size="xxl" />
      <PackageIcon className="size-[90px]" />
    </>
  )
}

export default Example
