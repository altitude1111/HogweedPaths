// Hogweed Paths export: a development plugin that saves the Figma file for the site's export,
// so syncing needs no Figma API call (PLAN-v2.md, session VP).
//
// It only reads the file. For each top-level node of the chosen page it saves:
// - rest/<id>.json  the node as the REST API's JSON (exportAsync JSON_REST_V1);
// - raw/<id>.json   the plugin's own properties of the node and everything in it: transforms,
//                   vector geometry, and every field the export reads, so the import can add
//                   what JSON_REST_V1 leaves out, or rebuild the node if JSON_REST_V1 fails;
// - screens/<id>.jpg a 1x screenshot of each top-level frame (.png if it has no opaque background);
// - images/<hash>.*  the original bytes of every image fill.
// ui.html packs them into one zip with export.json (the list of what's inside).
// `npm run figma:import -- <zip>` turns it into .figma-cache/file.json (scripts/figma/plugin.ts).
//
// Plain ES2017 on purpose: Figma's plugin sandbox has rejected newer syntax (?., ??, object
// spread) in the past.

var PLUGIN_VERSION = '1.0.0'
var FORMAT = 'hogweed-figma-plugin-export'
var FORMAT_VERSION = 1

// Properties copied as they are, where a node has them. figma.mixed becomes "MIXED".
var PROPS = [
  'visible',
  'locked',
  'opacity',
  'blendMode',
  'isMask',
  'effects',
  'relativeTransform',
  'absoluteTransform',
  'absoluteBoundingBox',
  'absoluteRenderBounds',
  'width',
  'height',
  'rotation',
  'fills',
  'strokes',
  'strokeWeight',
  'strokeTopWeight',
  'strokeRightWeight',
  'strokeBottomWeight',
  'strokeLeftWeight',
  'strokeAlign',
  'strokeCap',
  'strokeJoin',
  'strokeMiterLimit',
  'dashPattern',
  'cornerRadius',
  'cornerSmoothing',
  'topLeftRadius',
  'topRightRadius',
  'bottomLeftRadius',
  'bottomRightRadius',
  'clipsContent',
  'arcData',
  'booleanOperation',
  'layoutMode',
  'constraints',
  'characters',
  'textAlignHorizontal',
  'textAlignVertical',
  'textAutoResize',
]
// Vector outlines. Text keeps only its stroke outlines: the REST API gives text no fill
// geometry, and glyph outlines are large.
var GEOMETRY = ['fillGeometry', 'strokeGeometry']
var TEXT_SEGMENT_FIELDS = [
  'fontName',
  'fontSize',
  'fontWeight',
  'letterSpacing',
  'lineHeight',
  'textCase',
  'textDecoration',
  'fills',
]
// Top-level node types that get a screenshot.
var SCREEN_TYPES = ['FRAME', 'COMPONENT', 'COMPONENT_SET', 'INSTANCE', 'SECTION', 'GROUP']

/**
 * Whether a node has an opaque solid background. Those screenshots are JPG (smaller); the rest
 * are PNG, because JPG turns transparency white (white symbols on a transparent frame vanish).
 */
function hasBackground(node) {
  var fills = 'fills' in node ? node.fills : []
  if (!Array.isArray(fills)) return false
  return fills.some(function (p) {
    return p.visible !== false && p.type === 'SOLID' && (p.opacity === undefined || p.opacity >= 1)
  })
}

function send(msg) {
  figma.ui.postMessage(msg)
}

function log(text) {
  send({ type: 'log', text: text })
}

function errorText(err) {
  return err && err.message ? err.message : String(err)
}

/** Counts a property the plugin couldn't read, keeping the first message. */
function noteError(state, prop, err) {
  var seen = state.propErrors[prop]
  if (seen) seen.count++
  else state.propErrors[prop] = { count: 1, message: errorText(err) }
}

/** A file name for a node id: "376:29328" -> "376-29328". */
function safeId(id) {
  return id.replace(/[^0-9A-Za-z]+/g, '-')
}

function clean(value) {
  if (value === figma.mixed) return 'MIXED'
  return value
}

function pause() {
  return new Promise(function (resolve) {
    setTimeout(resolve, 0)
  })
}

function collectImages(paints, images) {
  if (!Array.isArray(paints)) return
  for (var i = 0; i < paints.length; i++) {
    var p = paints[i]
    if (p && p.type === 'IMAGE' && p.imageHash) images[p.imageHash] = true
  }
}

/** Walks a node and everything in it into plain JSON. `state` counts nodes and collects images. */
async function serialize(node, state) {
  var out = { id: node.id, name: node.name, type: node.type }
  for (var i = 0; i < PROPS.length; i++) {
    var prop = PROPS[i]
    if (!(prop in node)) continue
    try {
      out[prop] = clean(node[prop])
    } catch (err) {
      noteError(state, prop, err)
    }
  }
  for (var g = 0; g < GEOMETRY.length; g++) {
    var key = GEOMETRY[g]
    if (!(key in node) || (key === 'fillGeometry' && node.type === 'TEXT')) continue
    try {
      out[key] = node[key]
    } catch (err) {
      noteError(state, key, err)
    }
  }
  collectImages(out.fills, state.images)
  collectImages(out.strokes, state.images)
  if (node.type === 'TEXT') {
    try {
      out.textSegments = node.getStyledTextSegments(TEXT_SEGMENT_FIELDS)
      for (var s = 0; s < out.textSegments.length; s++)
        collectImages(out.textSegments[s].fills, state.images)
    } catch (err) {
      noteError(state, 'textSegments', err)
    }
  }
  if (node.type === 'INSTANCE') {
    try {
      var main = await node.getMainComponentAsync()
      out.componentId = main ? main.id : null
    } catch (err) {
      out.componentId = null
      noteError(state, 'componentId', err)
    }
  }
  state.nodes++
  if (state.nodes % 1000 === 0) {
    send({ type: 'progress', text: state.label + ': ' + state.nodes + ' nodes' })
    await pause()
  }
  if ('children' in node) {
    out.children = []
    for (var c = 0; c < node.children.length; c++)
      out.children.push(await serialize(node.children[c], state))
  }
  return out
}

function imageExtension(bytes) {
  if (bytes[0] === 0x89 && bytes[1] === 0x50) return 'png'
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return 'jpg'
  if (bytes[0] === 0x47 && bytes[1] === 0x49) return 'gif'
  if (bytes[0] === 0x52 && bytes[8] === 0x57) return 'webp'
  return 'bin'
}

async function runExport(options) {
  var started = Date.now()
  var page
  var nodes
  if (options.scope === 'selection') {
    page = figma.currentPage
    nodes = page.selection.slice()
    if (nodes.length === 0) throw new Error('Nothing is selected.')
  } else {
    page = await figma.getNodeByIdAsync(options.pageId)
    if (!page || page.type !== 'PAGE') throw new Error('Page ' + options.pageId + ' not found.')
    await page.loadAsync()
    nodes = page.children.slice()
  }
  figma.skipInvisibleInstanceChildren = false
  log('Page "' + page.name + '" (' + page.id + '): ' + nodes.length + ' nodes to export')

  var state = { nodes: 0, images: {}, propErrors: {}, label: '' }
  var entries = []
  for (var i = 0; i < nodes.length; i++) {
    var node = nodes[i]
    var entry = { id: node.id, name: node.name, type: node.type }
    var label = i + 1 + '/' + nodes.length + ' ' + node.type + ' "' + node.name + '"'
    state.label = label
    send({ type: 'progress', text: label })
    await pause()

    var t0 = Date.now()
    try {
      var rest = await node.exportAsync({ format: 'JSON_REST_V1' })
      entry.rest = 'rest/' + safeId(node.id) + '.json'
      send({ type: 'file', path: entry.rest, text: JSON.stringify(rest) })
    } catch (err) {
      entry.restError = errorText(err)
      log('  JSON_REST_V1 failed for ' + node.id + ': ' + entry.restError)
    }
    entry.restMs = Date.now() - t0

    t0 = Date.now()
    var before = state.nodes
    var raw = await serialize(node, state)
    entry.raw = 'raw/' + safeId(node.id) + '.json'
    entry.nodes = state.nodes - before
    entry.rawMs = Date.now() - t0
    send({ type: 'file', path: entry.raw, text: JSON.stringify(raw) })
    entries.push(entry)
  }

  var screens = []
  if (options.screens) {
    var shots = nodes.filter(function (n) {
      return SCREEN_TYPES.indexOf(n.type) >= 0 && n.visible !== false
    })
    for (var s = 0; s < shots.length; s++) {
      var shot = shots[s]
      var screen = { id: shot.id, name: shot.name }
      send({
        type: 'progress',
        text: 'screenshot ' + (s + 1) + '/' + shots.length + ' "' + shot.name + '"',
      })
      await pause()
      try {
        var format = hasBackground(shot) ? 'JPG' : 'PNG'
        var image = await shot.exportAsync({
          format: format,
          constraint: { type: 'SCALE', value: 1 },
        })
        screen.path = 'screens/' + safeId(shot.id) + '.' + format.toLowerCase()
        send({ type: 'file', path: screen.path, bytes: image })
      } catch (err) {
        screen.error = errorText(err)
        log('  screenshot failed for ' + shot.id + ': ' + screen.error)
      }
      screens.push(screen)
    }
  }

  var images = []
  if (options.images) {
    var hashes = Object.keys(state.images).sort()
    for (var h = 0; h < hashes.length; h++) {
      var image = { hash: hashes[h] }
      send({ type: 'progress', text: 'image ' + (h + 1) + '/' + hashes.length })
      try {
        var img = figma.getImageByHash(hashes[h])
        if (!img) throw new Error('not found')
        var bytes = await img.getBytesAsync()
        image.path = 'images/' + hashes[h] + '.' + imageExtension(bytes)
        send({ type: 'file', path: image.path, bytes: bytes })
      } catch (err) {
        image.error = errorText(err)
        log('  image ' + hashes[h] + ' failed: ' + image.error)
      }
      images.push(image)
    }
  }

  var bg = page.backgrounds && page.backgrounds[0]
  var background = bg && bg.type === 'SOLID' ? bg.color : null
  var meta = {
    format: FORMAT,
    formatVersion: FORMAT_VERSION,
    plugin: PLUGIN_VERSION,
    exportedAt: new Date().toISOString(),
    fileName: figma.root.name,
    fileKey: typeof figma.fileKey === 'string' ? figma.fileKey : null,
    scope: options.scope,
    page: { id: page.id, name: page.name, backgroundColor: background },
    nodeCount: state.nodes,
    propertyErrors: state.propErrors,
    nodes: entries,
    screens: screens,
    images: images,
    ms: Date.now() - started,
  }
  log(
    'Done in ' +
      Math.round(meta.ms / 1000) +
      ' s: ' +
      state.nodes +
      ' nodes, ' +
      screens.length +
      ' screenshots, ' +
      images.length +
      ' images',
  )
  send({ type: 'done', meta: meta })
}

figma.showUI(__html__, { width: 440, height: 480, themeColors: true })

send({
  type: 'init',
  fileName: figma.root.name,
  pages: figma.root.children.map(function (p) {
    return { id: p.id, name: p.name }
  }),
  currentPageId: figma.currentPage.id,
  selection: figma.currentPage.selection.length,
})

figma.on('selectionchange', function () {
  send({ type: 'selection', selection: figma.currentPage.selection.length })
})

figma.ui.onmessage = async function (msg) {
  if (msg.type === 'export') {
    try {
      await runExport(msg)
    } catch (err) {
      send({ type: 'error', text: errorText(err) })
    }
  } else if (msg.type === 'close') {
    figma.closePlugin()
  }
}
