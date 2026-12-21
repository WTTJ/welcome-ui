import stylelint from 'stylelint'

const { utils } = stylelint

export const ruleName = 'custom/reduced-motion'

const FIX = `add "@include reduced-motion { … }" to the same rule (lib/src/utils/scss/reduced-motion.scss)`

export const messages = {
  implicitAll: () =>
    `This transition covers all properties, so it may move things: name the properties, or ${FIX}`,
  rejected: what => `${what} moves things: ${FIX}`,
}

// properties whose animation moves or resizes something; colors, opacity and shadows do not
const MOTION =
  /^(transform|translate|scale|rotate|inset|top|right|bottom|left|margin.*|padding.*|width|height|min-.*|max-.*|grid-template-.*|flex.*|gap)$/

const TIMING = /^(ease.*|linear|step.*|cubic-bezier|initial|inherit|unset|none)$/

// property named by each transition shorthand item; null when none is named ("transition: var(--duration)")
const transitionedProperties = value =>
  value.split(',').map(
    part =>
      part
        .replace(/var\([^)]*\)/g, ' ')
        .replace(/\([^)]*\)/g, ' ')
        .trim()
        .split(/\s+/)
        .find(word => /^[a-z-]+$/.test(word) && !TIMING.test(word)) ?? null
  )

const keyframesMoving = root => {
  const moving = new Set()
  root.walkAtRules(/keyframes$/, atRule => {
    atRule.walkDecls(decl => {
      if (MOTION.test(decl.prop)) moving.add(atRule.params.trim())
    })
  })
  return moving
}

const isReducedMotionBlock = node =>
  (node.type === 'atrule' && node.name === 'include' && /^reduced-motion\b/.test(node.params)) ||
  (node.type === 'atrule' &&
    node.name === 'media' &&
    node.params.includes('prefers-reduced-motion'))

const insideReducedMotion = node => {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (isReducedMotionBlock(parent)) return true
  }
  return false
}

const hasReducedMotionOverride = rule => rule.nodes?.some(isReducedMotionBlock)

export const rule = () => {
  return (root, result) => {
    const movingKeyframes = keyframesMoving(root)

    root.walkDecls(decl => {
      if (insideReducedMotion(decl) || decl.parent?.type !== 'rule') return
      if (hasReducedMotionOverride(decl.parent)) return

      const report = message => utils.report({ message, node: decl, result, ruleName })

      if (decl.prop === 'transition') {
        // a transition-property in the same rule overrides the shorthand: it is checked on its own
        if (decl.parent.nodes.some(n => n.type === 'decl' && n.prop === 'transition-property')) {
          return
        }
        const props = transitionedProperties(decl.value)
        const moving = props.find(p => p && MOTION.test(p))
        if (moving) report(messages.rejected(`Transition of "${moving}"`))
        else if (props.some(p => p === null || p === 'all')) report(messages.implicitAll())
      } else if (decl.prop === 'transition-property') {
        const moving = decl.value.split(',').find(p => MOTION.test(p.trim()))
        if (moving) report(messages.rejected(`Transition of "${moving.trim()}"`))
        else if (decl.value.split(',').some(p => p.trim() === 'all')) report(messages.implicitAll())
      } else if (decl.prop === 'animation' || decl.prop === 'animation-name') {
        // keyframes defined in another file are not checked
        const name = [...movingKeyframes].find(k => decl.value.split(/[\s,]+/).includes(k))
        if (name) report(messages.rejected(`Animation "${name}"`))
      }
    })
  }
}
