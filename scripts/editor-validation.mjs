const editorId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function invalid(message) {
  throw Object.assign(new Error(message), { status: 422 })
}

function validate(name, data, dimensions) {
  const object = item => item && typeof item === 'object' && !Array.isArray(item)
  const hasText = (item, keys) => keys.every(key => typeof item[key] === 'string' && item[key].trim())
  const uniqueIds = items => items.every(item => object(item) && typeof item.id === 'string' && editorId.test(item.id) && item.id.length <= 64)
    && new Set(items.map(item => item.id)).size === items.length
  if (name === 'breeds' || name === 'questions') {
    if (!Array.isArray(data) || !data.length || !uniqueIds(data)) {
      invalid('Нужен непустой массив с уникальными идентификаторами из латиницы, цифр и дефисов.')
    }
  } else if (!object(data)) invalid('В этом файле ожидается объект JSON.')

  if (name === 'breeds') {
    for (const breed of data) {
      const fields = ['name', 'nameEn', 'description', 'descriptionEn', 'personality', 'personalityEn', 'rarity']
      if (!hasText(breed, fields) || !Array.isArray(breed.tags) || !Array.isArray(breed.tagsEn)
        || [...breed.tags, ...breed.tagsEn].some(tag => typeof tag !== 'string')
        || !object(breed.profile) || !dimensions.every(key =>
          Number.isFinite(breed.profile[key]) && breed.profile[key] >= 0 && breed.profile[key] <= 100)) {
        invalid(`Порода ${breed.id}. Проверь названия, описания, теги и профиль (0–100).`)
      }
      if (breed.image && (typeof breed.image !== 'string'
        || !/^(?:https?:\/\/|\/?cats\/)/i.test(breed.image))) invalid(`Недопустимый путь к картинке у ${breed.id}.`)
    }
  }
  if (name === 'questions') {
    for (const question of data) {
      if (!hasText(question, ['text', 'textEn', 'category', 'categoryEn']) || !Array.isArray(question.answers)
        || question.answers.length < 2 || !uniqueIds(question.answers)
        || !question.answers.every(answer => hasText(answer, ['text', 'textEn'])
          && object(answer.weights) && Object.entries(answer.weights)
            .every(([key, weight]) => dimensions.includes(key) && Number.isFinite(weight)))) {
        invalid(`Вопрос ${question.id}. Проверь тексты, ответы и числовые веса.`)
      }
    }
  }
  if (name === 'content' && (!object(data.ru) || !object(data.en))) invalid('Нужны разделы ru и en.')
  if (name === 'algorithm' && (!Array.isArray(data.dimensions) || data.dimensions.length !== dimensions.length
    || new Set(data.dimensions).size !== dimensions.length || !data.dimensions.every(key => dimensions.includes(key)))) {
    invalid('Список измерений используется в сохранённых карточках. Можно поменять их порядок.')
  }
  if (name === 'app.config' && !['local', 'remote'].includes(data.dataSource)) invalid('dataSource должен быть local или remote.')
}

export { validate }
