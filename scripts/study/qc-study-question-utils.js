/* Quiz Craft Study — Tiện ích chuẩn hóa dữ liệu câu hỏi dùng chung. */
(function initQCStudyQuestionUtils(root) {
  'use strict';

  function toText(value) {
    if (value === null || value === undefined) return '';
    if (typeof value === 'string' || typeof value === 'number') return String(value).trim();
    if (typeof value === 'object') {
      const candidate = value.text ?? value.label ?? value.value ?? value.content ?? value.statement;
      if (candidate !== undefined && candidate !== value) return toText(candidate);
    }
    return '';
  }

  function getPrompt(question) {
    if (!question || typeof question !== 'object') return '';
    return toText(question.prompt ?? question.question ?? question.questionText ?? question.question_text ?? question.content ?? question.stem ?? question.text ?? question.title);
  }

  function getRawOptions(question) {
    if (!question || typeof question !== 'object') return [];
    if (Array.isArray(question.options)) return question.options;
    if (Array.isArray(question.choices)) return question.choices;
    if (Array.isArray(question.answers)) return question.answers;
    if (question.choices && typeof question.choices === 'object') {
      return Object.keys(question.choices)
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
        .map(key => question.choices[key]);
    }
    return [question.a, question.b, question.c, question.d].filter(value => value !== undefined && value !== null);
  }

  function getOptionTexts(question) {
    return getRawOptions(question).map(toText).filter(Boolean);
  }

  function resolveAnswerIndex(question, rawOptions) {
    if (!question || typeof question !== 'object' || !Array.isArray(rawOptions)) return -1;
    let answer = question.answer;
    if (answer === undefined || answer === null || answer === '') answer = question.correctIndex;
    if (answer === undefined || answer === null || answer === '') answer = question.correct;
    if (answer === undefined || answer === null || answer === '') answer = question.correctAnswer;
    if (answer === undefined || answer === null || answer === '') answer = question.correct_answer;
    if (answer === undefined || answer === null || answer === '') answer = question.answerIndex;
    if (answer === undefined || answer === null || answer === '') answer = question.answer_index;
    if (answer === undefined || answer === null || answer === '') answer = question.correctOption;
    if (answer === undefined || answer === null || answer === '') answer = question.correct_option;
    if (answer === undefined || answer === null || answer === '') answer = question.key;

    if (answer && typeof answer === 'object') {
      if (answer.index !== undefined) answer = answer.index;
      else if (answer.value !== undefined) answer = answer.value;
      else if (answer.text !== undefined) answer = answer.text;
      else if (answer.label !== undefined) answer = answer.label;
      else if (answer.option !== undefined) answer = answer.option;
    }

    if (typeof answer === 'number' && Number.isInteger(answer)) {
      return answer >= 0 && answer < rawOptions.length ? answer : -1;
    }

    if (answer === undefined || answer === null || answer === '') {
      const marked = rawOptions.map((option, index) => ({ option, index }))
        .filter(item => item.option && typeof item.option === 'object' && (item.option.correct === true || item.option.isCorrect === true || item.option.is_correct === true));
      return marked.length === 1 ? marked[0].index : -1;
    }

    const text = toText(answer);
    if (!text) return -1;
    const numericAnswer = text.match(/^\s*(\d+)(?:[.)])?\s*$/);
    if (numericAnswer) {
      const index = Number(numericAnswer[1]);
      return index >= 0 && index < rawOptions.length ? index : -1;
    }

    const letter = text.toUpperCase().match(/(?:^|[:：=\s])([A-Z])(?:[.)]|\s|$)/);
    if (letter) {
      const index = letter[1].charCodeAt(0) - 65;
      return index >= 0 && index < rawOptions.length ? index : -1;
    }

    const expected = text.replace(/\s+/g, ' ').trim().toLocaleLowerCase();
    return rawOptions.findIndex(option => toText(option).replace(/\s+/g, ' ').trim().toLocaleLowerCase() === expected);
  }

  function normalizeMcqQuestion(question, index = 0) {
    if (!question || typeof question !== 'object') return null;
    const prompt = getPrompt(question);
    const rawOptions = getRawOptions(question);
    const answerRawIndex = resolveAnswerIndex(question, rawOptions);
    const entries = rawOptions
      .map((value, originalIndex) => ({ text: toText(value), originalIndex }))
      .filter(entry => entry.text);
    if (!prompt || entries.length < 2 || answerRawIndex < 0) return null;
    const answer = entries.findIndex(entry => entry.originalIndex === answerRawIndex);
    if (answer < 0) return null;

    return {
      id: toText(question.id) || `qc-study-q-${index + 1}`,
      prompt,
      question: prompt,
      options: entries.map(entry => entry.text),
      answer,
      explanation: toText(question.explanation ?? question.explain ?? question.note),
      type: 'mcq'
    };
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

  function toBoolean(value) {
    if (value === true || value === 1) return true;
    if (value === false || value === 0) return false;
    const text = toText(value).toLocaleLowerCase();
    if (['true', 'đúng', 'dung', '1', 'yes', 'có', 'co'].includes(text)) return true;
    if (['false', 'sai', '0', 'no', 'không', 'khong'].includes(text)) return false;
    return null;
  }

  function isTrue(value) {
    return toBoolean(value) === true;
  }

  root.QCStudyQuestionUtils = Object.freeze({
    toText,
    getPrompt,
    getRawOptions,
    getOptionTexts,
    resolveAnswerIndex,
    normalizeMcqQuestion,
    escapeHtml,
    isTrue,
    toBoolean
  });
})(window);
