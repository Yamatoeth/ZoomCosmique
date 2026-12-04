// The build-time pages read catalog files with these two Node functions; the project has no @types/node.
declare module 'node:fs' {
  export function readFileSync(path: string, encoding: 'utf8'): string
}
declare module 'node:path' {
  export function resolve(...segments: string[]): string
}
