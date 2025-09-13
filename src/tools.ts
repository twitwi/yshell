
// General utility functions
import stringify from 'json-stable-stringify'
export const stringifyStable = stringify

export function groupBy<T>(data: T[], keyFn: (d: T) => string): Record<string, T[]> {
  const groups: Record<string, typeof data> = {}
  for (const d of data) {
    const k = keyFn(d)
    if (!groups[k]) {
      groups[k] = []
    }
    groups[k].push(d)
  }
  return groups
}

export function partition<T>(filter: (a: T) => boolean, arr: T[]) {
  return arr.reduce(
    (acc, e) => {
      acc[filter(e) ? 0 : 1].push(e)
      return acc
    },
    [[] as T[], [] as T[]]
  )
}

export function isIn<T>(e: T | undefined, arr: T[]) {
  return e !== undefined && arr.indexOf(e) !== -1
}

export function jsonRoundTrip<T>(o: T): T {
  if (o === undefined) {
    return o
  }
  return JSON.parse(stringifyStable(o)!)
}

export function stringifyNice<T>(o: T) {
  return JSON.stringify(o, null, 2)
}

export function objectDiff(oldDoc: any, newDoc: any) {
  const changes = {} as Record<string, any>
  let changed = false
  for (const k in oldDoc) {
    if (stringify(oldDoc[k]) !== stringify(newDoc[k])) {
      changed = true
      changes[k] = jsonRoundTrip(newDoc[k])
    }
  }
  for (const k in newDoc) {
    if (stringify(oldDoc[k]) !== stringify(newDoc[k])) {
      changed = true
      changes[k] = jsonRoundTrip(newDoc[k])
    }
  }
  return changed ? changes : null
}


export function lazy<T>(get: ()=>T) {
  let v: T | undefined = undefined
  return () => {
    if (v === undefined) {
      v = get()
    }
    return v
  }
}

