export function calculateProfile(questions, answers, dimensions) {
  return Object.fromEntries(dimensions.map(dimension => {
    let total = 0
    let expected = 0
    let variance = 0

    questions.forEach((question, index) => {
      const chosen = question.answers.find(answer => answer.id === answers[index])
      if (!chosen) return
      const weights = question.answers.map(answer => answer.weights[dimension] ?? 0)
      const mean = weights.reduce((sum, weight) => sum + weight, 0) / weights.length

      total += chosen.weights[dimension] ?? 0
      expected += mean
      variance += weights.reduce((sum, weight) => sum + (weight - mean) ** 2, 0) / weights.length
    })

    // A neutral distribution centers on 50, regardless of how often the trait appears.
    const score = variance ? 50 + 20 * (total - expected) / Math.sqrt(variance) : 50
    return [dimension, Math.round(Math.max(0, Math.min(100, score)))]
  }))
}

export function findBreed(profile, breeds, dimensions) {
  const ranked = breeds.map(breed => {
    const squared = dimensions.reduce((sum, key) =>
      sum + (Number(profile[key] ?? 50) - Number(breed.profile[key] ?? 50)) ** 2, 0)
    return { breed, distance: Math.sqrt(squared / dimensions.length) }
  }).sort((a, b) => a.distance - b.distance || a.breed.id.localeCompare(b.breed.id))

  const best = ranked[0]
  return {
    breed: best.breed,
    match: Math.max(1, Math.round(100 - best.distance)),
    alternatives: ranked.slice(1, 4).map(item => item.breed),
  }
}
