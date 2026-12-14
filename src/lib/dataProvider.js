import localContent from "../data/content.json";
import localAlgorithm from "../data/algorithm.json";
import config from "../data/app.config.json";
import { resultDimensions } from "./resultEncoder.js";

async function loadLocalData() {
  const [breeds, questions] = await Promise.all([
    import("../data/breeds.json"),
    import("../data/questions.json"),
  ]);
  return {
    breeds: breeds.default,
    questions: questions.default,
    content: localContent,
    algorithm: localAlgorithm,
  };
}

async function fetchJson(url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      cache: "no-cache",
    });
    if (!response.ok)
      throw new Error(`Не удалось загрузить ${url}: ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function loadAppData() {
  if (config.dataSource !== "remote") return { ...(await loadLocalData()), source: "local" };
  try {
    const entries = await Promise.all(
      Object.entries(config.remoteFiles).map(async ([key, file]) => {
        const url = `${config.remoteBaseUrl.replace(/\/$/, "")}/${file}`;
        return [key, await fetchJson(url, config.remoteTimeoutMs || 7000)];
      }),
    );
    const remote = Object.fromEntries(entries);
    if (!Array.isArray(remote.breeds) || remote.breeds.length < 1)
      throw new Error("Удалённый breeds.json не содержит пород");
    if (!Array.isArray(remote.questions) || remote.questions.length < 1)
      throw new Error("Удалённый questions.json не содержит вопросов");
    if (!remote.questions.every(question => question.textEn && question.categoryEn &&
      Array.isArray(question.answers) && question.answers.every(answer => answer.textEn)) ||
      !remote.breeds.every(breed => breed.descriptionEn && breed.personalityEn &&
        resultDimensions.every(key => Number.isFinite(breed.profile?.[key]))) ||
      !remote.content?.ru || !remote.content?.en ||
      remote.algorithm?.dimensions?.length !== resultDimensions.length ||
      !resultDimensions.every(key => remote.algorithm.dimensions.includes(key) &&
        remote.questions.some(question => question.answers.some(answer => Number.isFinite(answer.weights?.[key]) && answer.weights[key] !== 0))))
      throw new Error("Удалённая база не поддерживает текущий двуязычный профиль");
    const content = Object.fromEntries(["ru", "en"].map(language => [
      language,
      { ...localContent[language], ...remote.content[language],
        dimensions: { ...localContent[language].dimensions, ...remote.content[language].dimensions } },
    ]));
    return { ...remote, content, source: "remote" };
  } catch (error) {
    console.warn(
      "[Cat's Meow] Remote JSON недоступны, используем локальные данные.",
      error,
    );
    return {
      ...(await loadLocalData()),
      source: "local-fallback",
      remoteError: error.message,
    };
  }
}
