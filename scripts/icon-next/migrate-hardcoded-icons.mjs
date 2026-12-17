/* eslint-disable no-console */
/**
 * Codemod: replaces the legacy sprite icons hardcoded in welcome-ui components by IconNext components.
 *
 *   <Icon className="x" name="angle-down" size="lg" />   ->   <AngleDownIcon className="x" size="lg" />
 *   <Icon name={open ? 'folder-open' : 'folder'} />       ->   {open ? <FolderOpenIcon /> : <FolderIcon />}
 *
 * A ternary name is only migrated as a JSX child (the `{...}` form is invalid anywhere else:
 * `return <Icon name={a ? 'x' : 'y'} />`, `icon={<Icon ... />}`). Other positions are left alone and
 * listed as "ternary not in a JSX child".
 *
 * Only literal names are migrated. These are left alone (and listed in the report):
 *   - a name coming from a prop, a variable or a map (`name={icon}`), it would change the public API
 *   - `icon={<Icon name="x" />}`, the receiving component reads `icon.props.name`
 *   - a name that has no SVG in `IconNext/svg/` (no `<XIcon />` to replace it with)
 *
 * Run once, when the apps are ready for IconNext (see plan/status.md), then lint:
 *   node scripts/icon-next/migrate-hardcoded-icons.mjs [--dry]
 *   yarn eslint --fix lib/src/components --ext .tsx   (sorts the added imports)
 *
 * Tests of a migrated component that assert `<use href="#x">` are rewritten to `#wui-icon-x`
 * (the test renderer in lib/tests mounts IconNextProvider, which prefixes symbol ids).
 * Idempotent: a second run changes nothing.
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

import { toExportName } from './svg-to-icon.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const componentsDir = path.join(root, 'lib/src/components')
const svgDir = path.join(componentsDir, 'IconNext/svg')
const isDry = process.argv.includes('--dry')

const svgNames = new Set(
  fs
    .readdirSync(svgDir)
    .filter(file => file.endsWith('.svg'))
    .map(file => file.replace(/\.svg$/, ''))
)

// attributes of a self-closing tag: anything but the end of the tag
const ATTRS = String.raw`((?:(?!/>|>)[\s\S])*?)`
const LITERAL = new RegExp(String.raw`<Icon\b${ATTRS}\bname="([^"{}]+)"${ATTRS}/>`, 'g')
const TERNARY = new RegExp(
  String.raw`<Icon\b${ATTRS}\bname=\{([^{}?]+?)\s*\?\s*'([^']+)'\s*:\s*'([^']+)'\s*\}${ATTRS}/>`,
  'g'
)

const LEGACY_IMPORT = /import \{ Icon \} from '(?:@\/components|\.\.?)\/Icon'\n/
const ICON_NEXT_IMPORT = /import \{ ([^}]+) \} from '@\/components\/IconNext'\n/

const isSkipped = dir => /(^|\/)(Icon|IconNext|docs|tests)(\/|$)/.test(dir)

const collectFiles = dir =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const entryPath = path.join(dir, entry.name)
    const relative = path.relative(componentsDir, entryPath)
    if (entry.isDirectory()) return isSkipped(relative) ? [] : collectFiles(entryPath)
    return entry.name.endsWith('.tsx') && !entry.name.includes('.test.') ? [entryPath] : []
  })

// JSX child: right after a closing tag (`</b>`, `<br />`, not the `=>` of an arrow) or a `{...}` child
const isJsxChild = (text, offset) => /(?:[^=]>|\})$/.test(text.slice(0, offset).trimEnd())

const joinAttrs = (...parts) => {
  const attrs = parts.join(' ').replace(/\s+/g, ' ').trim()
  return attrs ? ` ${attrs}` : ''
}

const migrate = (source, report, migratedNames) => {
  const used = new Set()
  const hasIcon = name => svgNames.has(name)

  // `icon={<Icon name="x" />}` is read by the receiving component (`icon.props.name`): keep it
  const isPassedAsIconProp = (text, offset) => text.slice(0, offset).endsWith('icon={')

  let output = source.replace(TERNARY, (match, before, condition, a, b, after, offset, text) => {
    if (!isJsxChild(text, offset)) {
      report.ternaryOutsideJsxChild.push(`${a} / ${b}`)
      return match
    }
    if (!hasIcon(a) || !hasIcon(b)) {
      report.missing.add(`${a} / ${b}`)
      return match
    }
    used.add(toExportName(a)).add(toExportName(b))
    migratedNames.add(a).add(b)
    const attrs = joinAttrs(before, after)
    return `{${condition} ? <${toExportName(a)}${attrs} /> : <${toExportName(b)}${attrs} />}`
  })

  output = output.replace(LITERAL, (match, before, name, after, offset, text) => {
    if (isPassedAsIconProp(text, offset)) {
      report.passthrough.push(name)
      return match
    }
    if (!hasIcon(name)) {
      report.missing.add(name)
      return match
    }
    used.add(toExportName(name))
    migratedNames.add(name)
    return `<${toExportName(name)}${joinAttrs(before, after)} />`
  })

  if (output === source) return source

  const withoutImports = output.replace(/^import [^;]*?from '[^']+'\n/gm, '')
  if (!/\bIcon\b/.test(withoutImports)) output = output.replace(LEGACY_IMPORT, '')

  const existing = output.match(ICON_NEXT_IMPORT)
  if (existing) {
    const names = [...new Set([...existing[1].split(',').map(n => n.trim()), ...used])].sort()
    return output.replace(
      ICON_NEXT_IMPORT,
      `import { ${names.join(', ')} } from '@/components/IconNext'\n`
    )
  }

  const names = [...used].sort()
  const importLine = `import { ${names.join(', ')} } from '@/components/IconNext'\n`
  const firstImport = output.indexOf('import ')
  return output.slice(0, firstImport) + importLine + output.slice(firstImport)
}

const report = {
  changed: [],
  missing: new Set(),
  passthrough: [],
  remaining: [],
  ternaryOutsideJsxChild: [],
  tests: [],
}
// icon names migrated in each component folder (`Stepper` -> Set('folder', ...))
const migratedByComponent = new Map()

collectFiles(componentsDir).forEach(file => {
  const component = path.relative(componentsDir, file).split(path.sep)[0]
  const migratedNames = migratedByComponent.get(component) ?? new Set()
  migratedByComponent.set(component, migratedNames)

  const source = fs.readFileSync(file, 'utf8')
  const output = migrate(source, report, migratedNames)
  const relative = path.relative(root, file)
  if (output !== source) {
    report.changed.push(relative)
    if (!isDry) fs.writeFileSync(file, output)
  }
  if (/<Icon\b/.test(output)) report.remaining.push(relative)
})

// The test renderer mounts IconNextProvider, so a migrated icon renders `<use href="#wui-icon-x">`
// instead of `<use href="#x">`. Only tests of a migrated component, only for the names it migrated.
const rewriteTest = (text, names) =>
  [...names].reduce(
    (result, name) =>
      result
        .replaceAll(`href="#${name}"`, `href="#wui-icon-${name}"`)
        .replaceAll(`'href', '#${name}'`, `'href', '#wui-icon-${name}'`),
    text
  )

const collectTests = dir =>
  fs.readdirSync(dir, { withFileTypes: true }).forEach(entry => {
    const entryPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (!/^(Icon|IconNext)$/.test(entry.name)) collectTests(entryPath)
    } else if (/\.test\.tsx?$/.test(entry.name)) {
      const component = path.relative(componentsDir, entryPath).split(path.sep)[0]
      const names = migratedByComponent.get(component)
      if (!names?.size) return
      const text = fs.readFileSync(entryPath, 'utf8')
      const output = rewriteTest(text, names)
      if (output === text) return
      report.tests.push(path.relative(root, entryPath))
      if (!isDry) fs.writeFileSync(entryPath, output)
    }
  })
collectTests(componentsDir)

console.log(`${isDry ? '[dry run] would change' : 'changed'} ${report.changed.length} files`)
report.changed.forEach(file => console.log(`  ${file}`))
if (report.missing.size)
  console.log(`\nno SVG in IconNext/svg/ (kept on Icon): ${[...report.missing].join(', ')}`)
if (report.passthrough.length)
  console.log(`\nkept (icon={<Icon />} passthrough): ${report.passthrough.join(', ')}`)
if (report.ternaryOutsideJsxChild.length)
  console.log(
    `\nternary not in a JSX child (kept on Icon, migrate by hand): ${report.ternaryOutsideJsxChild.join(', ')}`
  )
console.log(
  `\nstill using <Icon> (dynamic names, left for the major):\n  ${report.remaining.join('\n  ')}`
)
console.log(`\ntests updated (use[href="#x"] to "#wui-icon-x"):\n  ${report.tests.join('\n  ')}`)
console.log('\nnext: yarn eslint --fix lib/src/components --ext .tsx')
