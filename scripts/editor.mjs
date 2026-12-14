import { createHash, randomUUID } from 'node:crypto'
import { readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { basename, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { validate } from './editor-validation.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const editor = join(root, 'editor.html')
const documents = new Set(['breeds', 'questions', 'content', 'algorithm', 'app.config'])
const images = join(root, 'public', 'cats')
const imageTypes = { '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif' }
const safeImageName = /^[a-z0-9][a-z0-9._-]*\.(jpg|png|webp|gif|avif)$/i
const safeId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const port = 4174
const origin = `http://127.0.0.1:${port}`
const runningWrites = new Set()

function reply(response, status, body, type = 'application/json; charset=utf-8') {
  response.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' })
  response.end(type.startsWith('application/json') ? JSON.stringify(body) : body)
}

function fail(status, message) {
  throw Object.assign(new Error(message), { status })
}

async function body(request, maxSize) {
  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size <= maxSize) chunks.push(chunk)
  }
  if (size > maxSize) fail(413, 'Превышен допустимый размер файла.')
  return Buffer.concat(chunks)
}

async function readDocument(name) {
  const file = join(root, 'src', 'data', `${name}.json`)
  const text = await readFile(file, 'utf8')
  return { file, data: JSON.parse(text), revision: createHash('sha256').update(text).digest('hex') }
}

async function writeDocument(file, data) {
  const formatted = JSON.stringify(data, null, 2) + '\n'
  const temporary = `${file}.${randomUUID()}.tmp`
  try {
    await writeFile(temporary, formatted, { flag: 'wx' })
    await rename(temporary, file)
  } finally {
    await rm(temporary, { force: true })
  }
  return createHash('sha256').update(formatted).digest('hex')
}

async function saveDocument(request, name) {
  let payload
  try { payload = JSON.parse((await body(request, 4_000_000)).toString()) } catch (error) {
    if (error.status) throw error
    fail(400, 'Не удалось прочитать JSON.')
  }
  if (!payload || typeof payload.revision !== 'string') fail(400, 'Открой файл перед сохранением.')
  if (runningWrites.has(name)) fail(409, 'Файл уже сохраняется. Повтори попытку.')
  runningWrites.add(name)
  try {
    const current = await readDocument(name)
    if (payload.revision !== current.revision) {
      fail(409, 'Файл изменился на диске. Скопируй свою правку, обнови файл и примени её снова.')
    }
    const dimensions = (await readDocument('algorithm')).data.dimensions
    validate(name, payload.data, dimensions)
    return { data: payload.data, revision: await writeDocument(current.file, payload.data) }
  } finally {
    runningWrites.delete(name)
  }
}

function identifyImage(buffer) {
  if (buffer.length < 12) return ''
  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return '.jpg'
  if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return '.png'
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return '.webp'
  if (/^GIF8[79]a$/.test(buffer.toString('ascii', 0, 6))) return '.gif'
  if (/^ftypavi[fs]$/.test(buffer.toString('ascii', 4, 12))) return '.avif'
  return ''
}

async function uploadImage(request, breed, replace) {
  if (!breed || breed.length > 64 || !safeId.test(breed)) fail(400, 'Укажи корректный ID породы.')
  const buffer = await body(request, 8_000_000)
  const extension = identifyImage(buffer)
  if (!extension) fail(415, 'Поддерживаются JPEG, PNG, WebP, GIF и AVIF.')
  const name = `${breed}-${randomUUID().slice(0, 8)}${extension}`
  const path = join(images, name)
  const image = `/cats/${name}`
  if (!replace) {
    await writeFile(path, buffer, { flag: 'wx' })
    return { image }
  }
  if (runningWrites.has('breeds')) fail(409, 'Дождись сохранения файла пород.')
  runningWrites.add('breeds')
  try {
    const current = await readDocument('breeds')
    if (request.headers['if-match'] !== current.revision) {
      fail(409, 'Файл пород изменился на диске. Обнови его и повтори загрузку.')
    }
    const record = current.data.find(item => item.id === breed)
    if (!record) fail(404, 'Сохрани породу перед заменой изображения.')
    await writeFile(path, buffer, { flag: 'wx' })
    record.image = image
    try {
      return { image, revision: await writeDocument(current.file, current.data) }
    } catch (error) {
      await rm(path, { force: true })
      throw error
    }
  } finally {
    runningWrites.delete('breeds')
  }
}

async function deleteImage(name) {
  // A concurrent breed save must not reattach an image while it is being removed.
  if (runningWrites.has('breeds')) fail(409, 'Дождись сохранения файла пород.')
  runningWrites.add('breeds')
  try {
    const { data } = await readDocument('breeds')
    const used = data.some(breed => (breed.image ?? `/cats/${breed.id}.webp`).replace(/^\//, '') === `cats/${name}`)
    if (used) fail(409, 'Изображение используется породой. Сначала измени ссылку и сохрани breeds.json.')
    await rm(join(images, name))
  } finally {
    runningWrites.delete('breeds')
  }
}

const template = await readFile(join(root, 'scripts', 'editor.template.html'), 'utf8')
const validation = await readFile(join(root, 'scripts', 'editor-validation.mjs'), 'utf8')
await writeFile(editor, template.replace('/* EDITOR_VALIDATION */', () => validation.replace('export { validate }', '')))
if (process.argv.includes('--prepare')) process.exit(0)

createServer(async (request, response) => {
  try {
    if (request.headers.host !== `127.0.0.1:${port}`) fail(403, 'Открой редактор по локальному адресу.')
    const { pathname, searchParams } = new URL(request.url, origin)
    const method = request.method
    if (!['GET', 'HEAD'].includes(method) && request.headers.origin !== origin) fail(403, 'Запрос должен исходить из редактора.')
    if (method === 'GET' && ['/', '/editor.html'].includes(pathname)) {
      return reply(response, 200, await readFile(editor), 'text/html; charset=utf-8')
    }

    const document = pathname.startsWith('/api/data/') ? pathname.slice(10) : ''
    if (documents.has(document)) {
      if (method === 'GET') {
        const { data, revision } = await readDocument(document)
        return reply(response, 200, { data, revision })
      }
      if (method === 'PUT') return reply(response, 200, await saveDocument(request, document))
    }
    if (pathname === '/api/images') {
      if (method === 'GET') return reply(response, 200, (await readdir(images, { withFileTypes: true }))
        .filter(item => item.isFile() && safeImageName.test(item.name)).map(item => item.name).sort())
      if (method === 'POST') return reply(response, 201, await uploadImage(request, searchParams.get('breed'), searchParams.has('replace')))
      if (method === 'DELETE') {
        const name = searchParams.get('name') || ''
        if (!safeImageName.test(name)) fail(400, 'Недопустимое имя файла.')
        await deleteImage(name)
        return reply(response, 200, { removed: true })
      }
    }
    if (method === 'GET' && pathname.startsWith('/cats/')) {
      const name = basename(pathname)
      if (safeImageName.test(name) && pathname === `/cats/${name}`) {
        return reply(response, 200, await readFile(join(images, name)), imageTypes[extname(name).toLowerCase()])
      }
    }
    fail(404, 'Такого файла нет.')
  } catch (error) {
    const status = error.status || (error.code === 'ENOENT' ? 404 : 500)
    reply(response, status, { error: status === 500 ? 'Не удалось выполнить операцию. Подробности в терминале.' : error.message })
    if (status === 500) console.error(error)
  }
}).listen(port, '127.0.0.1', () => console.log(`Редактор Cat's Meow · ${origin}/editor.html`))
