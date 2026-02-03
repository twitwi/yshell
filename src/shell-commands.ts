import { ROOT_ID } from "yjs-datatools/ybox"
import { getY, isYArray, isYMap, isYText, type YAny, YArray, YDoc, YMap, YText } from "yjs-datatools/ytools"
import { useLocalStore, yjs } from "./stores/persist"
import { assert } from "@vueuse/core"

export function handleDotDot(path: string): string {
  const parts = path.split('/').filter(p => p && p !== '.')
  const newParts: string[] = []
  for (const part of parts) {
    if (part === '..') {
      newParts.pop()
    } else {
      newParts.push(part)
    }
  }
  return '/' + newParts.join('/')
}

const type = 'ytype'

export type ShellState = {
  cwd: string,
  cwdType: string,
  input: string,
  output: string,
  links: string[],
  history: string[],
  historyDelta: number,
}


export function updatecwdType(state: ShellState) {
  if (state.cwd === '/') {
    state.cwdType = 'root'
    return
  }
  if (yjs.value === undefined) {
    state.cwdType = 'lost'
    return
  }
  const y = getY(yjs.value.ydoc, state.cwd)
  if (y === undefined) {
    state.cwdType = 'lost'
    return
  }
  if (isYMap(y)) {
    state.cwdType = 'map'
    return
  }
  if (isYArray(y)) {
    state.cwdType = 'array'
    return
  }
  if (isYText(y)) {
    state.cwdType = 'text'
    return
  }
  console.log("Unknown Y type", y)
  state.cwdType = typeof y
}


export function inputSend(state: ShellState, programmatic?: string) {
  const inputValue = programmatic ?? state.input
  function commit() {
    //console.log("cwd", state.cwd, state.cwdType, programmatic)
    if (programmatic) {
      return
    }
    state.input = ''
    updatecwdType(state)
    state.history.unshift(inputValue)
    state.historyDelta = -1
  }
  if (inputValue.includes(';')) {
    for (const part of inputValue.split(';').map(p => p.trim()).filter(p => p)) {
      inputSend(state, part)
    }
    commit()
    return
  }
  //
  const cwd = state.cwd
  const ydoc = yjs.value?.ydoc
  function assertHas(ydoc: YDoc | undefined) : asserts ydoc is YDoc {
    assert(ydoc !== undefined)
  }
  //
  const [cmd, ...args] = inputValue.split(' ').filter(p => p)
  if (cmd === undefined) {
    return
  }
  function error(msg: string) {
    state.output += `!!! ${msg}\n`
  }
  const commands: Record<string, ()=>void> = {
    clear() {
      state.output = ''
      return commit()
    },
    help() {
      state.output += `Commands: ${Object.keys(commands).join(' ')}\n`
      return commit()
    },
    ls() {
      assertHas(ydoc)
      const path = [cwd, ...args].join('/').replace(/^\/\//, '/').trim()
      //if (path === '/') {
      //  const rootTypes = Array.from(ydoc?.share?.keys() ?? []).filter(Boolean)
      //  state.output += `Yjs root: ${rootTypes.join(' ')}\n`
      //  return commit()
      //}
      const current = getY(ydoc, path)
      if (current === undefined) {
        error(`Current working ${type} lost: ${path} (${typeof current})`)
        return commit()
      }
      if (isYMap(current)) {
        state.output += `Keys: ${Array.from(current.keys()).join(' ')}\n`
      } else if (isYArray(current)) {
        state.output += `Length: ${current.length}\n`
      } else if (isYText(current)) {
        state.output += `Length: ${current.length}\nContent: "${current.toString()}"\n`
      } else if (typeof current === 'string') {
        state.output += `String: "${current}"\n`
      } else if (typeof current === 'number') {
        state.output += `Number: ${current}\n`
      } else {
        error(`Element ${type} is not a map/array/text: ${path} (cwd ${cwd} type ${state.cwdType}) (${typeof current})`)
        return commit()
      }
      return commit()
    },
    cd() {
      assertHas(ydoc)
      if (args.length === 0) {
        state.cwd = '/'
        return commit()
      }
      let tempcwd = cwd
      if (args[0].startsWith('/')) {
        tempcwd = '/'
        args[0] = args[0].slice(1)
      }
      const current = getY(ydoc, tempcwd)
      if (current === undefined) {
        error(`Current working ${type} lost: ${cwd}`)
        return commit()
      }
      const nextPath = handleDotDot(tempcwd + (tempcwd.endsWith('/') ? '' : '/') + args[0])
      const next = getY(ydoc, nextPath)
      if (next === undefined) {
        error(`No such ${type}: ${nextPath}`)
        return commit()
      }
      state.cwd = nextPath
      return commit()
    },
    mkmap() {
      assertHas(ydoc)
      let willCd = false
      if (args[0] === 'cd' && args.length > 1) {
        willCd = true
        args.shift()
      }
      if (args.length !== 1) {
        error('mkmap needs a name')
        return commit()
      }
      const current = getY(ydoc, cwd)
      if (current === undefined) {
        error(`Current working ${type} lost: ${cwd}`)
        return commit()
      }
      if (!isYMap(current)) {
        error(`Current working ${type} is not a map: ${cwd} (${state.cwdType})`)
        return commit()
      }
      const name = args[0]
      if (current.has(name)) {
        error(`Key already exists: ${name}`)
        return commit()
      }
      current.set(name, new YMap<YAny>())
      state.output += `Map created: ${name}\n`
      if (willCd) {
        state.cwd = cwd + (cwd.endsWith('/') ? '' : '/') + name
      }
      return commit()
    },
    mkarray() {
      assertHas(ydoc)
      let willCd = false
      if (args[0] === 'cd' && args.length > 1) {
        willCd = true
        args.shift()
      }
      if (args.length !== 1) {
        error('mkarray needs a name')
        return commit()
      }
      const current = getY(ydoc, cwd)
      if (current === undefined) {
        error(`Current working ${type} lost: ${cwd}`)
        return commit()
      }
      if (!isYMap(current)) {
        error(`Current working ${type} is not a map: ${cwd} (${state.cwdType})`)
        return commit()
      }
      const name = args[0]
      if (current.has(name)) {
        error(`Key already exists: ${name}`)
        return commit()
      }
      current.set(name, new YArray<YAny>())
      state.output += `Array created: ${name}\n`
      if (willCd) {
        state.cwd = cwd + (cwd.endsWith('/') ? '' : '/') + name
      }
      return commit()
    },
    mktext() {
      assertHas(ydoc)
      if (args.length < 1) {
        error('mkText needs a name')
        return commit()
      }
      const current = getY(ydoc, cwd)
      if (current === undefined) {
        error(`Current working ${type} lost: ${cwd}`)
        return commit()
      }
      if (!isYMap(current)) {
        error(`Current working ${type} is not a map: ${cwd} (${state.cwdType})`)
        return commit()
      }
      const name = args[0]
      if (current.has(name)) {
        error(`Key already exists: ${name}`)
        return commit()
      }
      const ytxt = new YText()
      if (args.length > 1) {
        ytxt.insert(0, args.slice(1).join(' '))
      }
      current.set(name, ytxt)
      state.output += `Text created: ${name}\n`
      return commit()
    },
    mkstring() {
      assertHas(ydoc)
      let force = false
      if (args[0] === '-f') {
        args.shift()
        force = true
      }
      if (args.length < 2) {
        error('mkstring needs a name and a value')
        return commit()
      }
      const current = getY(ydoc, cwd)
      if (current === undefined) {
        error(`Current working ${type} lost: ${cwd}`)
        return commit()
      }
      if (!isYMap(current)) {
        error(`Current working ${type} is not a map: ${cwd} (${state.cwdType})`)
        return commit()
      }
      const name = args[0]
      if (current.has(name) && !force) {
        error(`Key already exists: ${name}`)
        return commit()
      }
      const value = args.slice(1).join(' ')
      current.set(name, value)
      state.output += `String created: ${name}\n`
      return commit()
    },
    initbox() {
      assertHas(ydoc)
      let willCd = false
      if (args[0] === 'cd') {
        willCd = true
        args.shift()
      }
      if (args.length !== 0) {
        error('initbox takes no arguments')
        return commit()
      }
      const current = getY(ydoc, cwd)
      if (current === undefined) {
        error(`Current working ${type} lost: ${cwd}`)
        return commit()
      }
      if (!isYMap(current)) {
        error(`Current working ${type} is not a map: ${cwd} (${state.cwdType})`)
        return commit()
      }
      if ([...current.keys()].length > 0) {
        error(`Current working ${type} is not empty: ${[...current.keys()].join(' ')}`)
        return commit()
      }
      const root = new YMap<YAny>()
      root.set('type', 'directory')
      root.set('parent', '')
      root.set('children', new YMap<YAny>())
      root.set('ctime', Date.now())
      root.set('mtime', Date.now())
      current.set(ROOT_ID, root)

      state.output += `Box created: ${cwd}/@\n`
      if (willCd) {
        state.cwd = cwd + (cwd.endsWith('/') ? '' : '/') + '@'
      }
      return commit()
    },
    initbox2() {
      assertHas(ydoc)
      let willCd = false
      if (args[0] === 'cd') {
        willCd = true
        args.shift()
      }
      if (args.length !== 0) {
        error('initbox2 takes no arguments')
        return commit()
      }
      const current = getY(ydoc, cwd)
      if (current === undefined) {
        error(`Current working ${type} lost: ${cwd}`)
        return commit()
      }
      if (!isYMap(current)) {
        error(`Current working ${type} is not a map: ${cwd} (${state.cwdType})`)
        return commit()
      }
      if ([...current.keys()].length > 0) {
        error(`Current working ${type} is not empty: ${[...current.keys()].join(' ')}`)
        return commit()
      }
      const root = new YMap<YAny>()
      root.set('type', 'directory')
      root.set('parent', '')
      root.set('children', new YMap<YAny>([['test.txt', 'id:TEST']]))
      root.set('ctime', Date.now())
      root.set('mtime', Date.now())
      current.set(ROOT_ID, root)

      const testFile = new YMap<YAny>()
      testFile.set('type', 'text')
      testFile.set('parent', ROOT_ID)
      testFile.set('ctime', Date.now())
      testFile.set('mtime', Date.now())
      const content = new YText()
      testFile.set('content', content)
      content.insert(0, 'This is a test file in the Yjs box.\nYou can edit it using Cody.js VSCode extension.\n')
      //testFile.set('content', 'not so empty')
      current.set('id:TEST', testFile)

      state.output += `Box created: ${cwd}/@\n`
      if (willCd) {
        state.cwd = cwd + (cwd.endsWith('/') ? '' : '/') + '@'
      }
      return commit()
    },
    unset() {
      assertHas(ydoc)
      if (args.length !== 1) {
        error('delete needs a name')
        return commit()
      }
      const name = args[0]
      const current = getY(ydoc, cwd)
      if (current === undefined) {
        error(`Current working ${type} lost: ${cwd}`)
        return commit()
      }
      if (!isYMap(current)) {
        error(`Current working ${type} is not a map: ${cwd} (${state.cwdType})`)
        return commit()
      }
      if (!current.has(name)) {
        error(`No such key: ${name}`)
        return commit()
      }
      current.delete(name)
      state.output += `Deleted: ${name}\n`
      return commit()
    },
    rm() {
      assertHas(ydoc)
      if (args.length !== 1) {
        error('delete needs a name')
        return commit()
      }
      const name = args[0]
      if (cwd === '/') {
        const rootTypes = Array.from(ydoc?.share?.keys() ?? []).filter(Boolean)
        if (!rootTypes.includes(name)) {
          error(`No such root key: ${name}`)
          return commit()
        }
        error(`Root keys cannot be deleted, empty the type and reconnect instead`)
        return commit()
      }
      const current = getY(ydoc, cwd)
      if (current === undefined) {
        error(`Current working ${type} lost: ${cwd}`)
        return commit()
      }
      if (!isYMap(current)) {
        error(`Current working ${type} is not a map: ${cwd} (${state.cwdType})`)
        return commit()
      }
      if (!current.has(name)) {
        error(`No such key: ${name}`)
        return commit()
      }
      current.delete(name)
      state.output += `Deleted: ${name}\n`
      return commit()
    },
    openbox() {
      assertHas(ydoc)
      const current = getY(ydoc, cwd)
      if (current === undefined) {
        error(`Current working ${type} lost: ${cwd}`)
        return commit()
      }
      if (!isYMap(current)) {
        error(`Current working ${type} is not a map: ${cwd} (${state.cwdType})`)
        return commit()
      }
      if (!current.has(ROOT_ID)) {
        error(`No box found at current working ${type}: ${cwd}`)
        return commit()
      }
      const local = useLocalStore()
      const cfg = local.config // ws://localhost:1234::TEST/cody::TEST_cody
      const url = `vscode://twitwi-heeere.codyjs/${cfg}::${cwd}`
      state.links.push(url)
      return commit()
    },
  }
  if (cmd in commands) {
    return commands[cmd]()
  } else {
    error(`Unknown command: ${cmd}\n`)
    return commit()
  }
}
