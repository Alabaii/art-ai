import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import './App.css';

const scenes = [
  {
    id: 'son',
    phrase: 'Что делать, если сын умирает?',
    image: '/images/son.jpg',
    alt: 'Selected cinematic frame',
    terms: [
      'сын',
      'ребенок',
      'мальчик',
      'умирает',
      'умерает',
      'смерть',
      'болезнь',
      'болен',
      'спасти',
      'помощь',
      'погибает',
      'сын умирает',
      'что делать если сын умирает'
    ]
  },
  {
    id: 'healer',
    phrase: 'Как выбрать хорошего целителя?',
    image: '/images/healer.jpg',
    alt: 'Selected cinematic frame',
    terms: [
      'целитель',
      'целителя',
      'лекарь',
      'знахарь',
      'врачеватель',
      'лечение',
      'исцеление',
      'лечить',
      'выбрать',
      'хороший целитель',
      'как выбрать хорошего целителя',
      'посоветуй лекаря'
    ]
  }
];

let idSeed = 0;

function createId() {
  idSeed += 1;
  return `artai-${Date.now()}-${idSeed}`;
}

function normalizeText(value) {
  return value
    .toLowerCase()
    .replaceAll('ё', 'е')
    .replace(/[^a-zа-я0-9\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshteinDistance(left, right) {
  if (left === right) {
    return 0;
  }

  if (!left.length) {
    return right.length;
  }

  if (!right.length) {
    return left.length;
  }

  const previousRow = Array.from({ length: right.length + 1 }, (_, index) => index);

  for (let leftIndex = 0; leftIndex < left.length; leftIndex += 1) {
    const currentRow = [leftIndex + 1];

    for (let rightIndex = 0; rightIndex < right.length; rightIndex += 1) {
      const insertCost = currentRow[rightIndex] + 1;
      const deleteCost = previousRow[rightIndex + 1] + 1;
      const replaceCost =
        previousRow[rightIndex] + (left[leftIndex] === right[rightIndex] ? 0 : 1);

      currentRow.push(Math.min(insertCost, deleteCost, replaceCost));
    }

    previousRow.splice(0, previousRow.length, ...currentRow);
  }

  return previousRow[right.length];
}

function scoreTerm(normalizedInput, inputWords, term) {
  const normalizedTerm = normalizeText(term);

  if (!normalizedTerm) {
    return 0;
  }

  if (normalizedInput === normalizedTerm) {
    return 140;
  }

  if (normalizedInput.includes(normalizedTerm)) {
    return 95;
  }

  if (normalizedTerm.includes(normalizedInput) && normalizedInput.length > 2) {
    return 65;
  }

  const termWords = normalizedTerm.split(' ');

  return termWords.reduce((score, termWord) => {
    const bestWordScore = inputWords.reduce((bestScore, inputWord) => {
      if (inputWord === termWord) {
        return Math.max(bestScore, 38);
      }

      if (
        (inputWord.length > 3 && termWord.includes(inputWord)) ||
        (termWord.length > 3 && inputWord.includes(termWord))
      ) {
        return Math.max(bestScore, 24);
      }

      const distance = levenshteinDistance(inputWord, termWord);
      const maxLength = Math.max(inputWord.length, termWord.length);

      if (maxLength >= 5 && distance <= 2) {
        return Math.max(bestScore, 20 - distance * 4);
      }

      if (maxLength >= 4 && distance === 1) {
        return Math.max(bestScore, 12);
      }

      return bestScore;
    }, 0);

    return score + bestWordScore;
  }, 0);
}

function findScene(message) {
  const normalizedInput = normalizeText(message);
  const inputWords = normalizedInput.split(' ').filter(Boolean);

  return scenes
    .map((scene) => ({
      scene,
      score: scene.terms.reduce(
        (total, term) => total + scoreTerm(normalizedInput, inputWords, term),
        0
      )
    }))
    .sort((left, right) => right.score - left.score)[0].scene;
}

function App() {
  const [input, setInput] = useState('');
  const [selection, setSelection] = useState(null);
  const [missingImageId, setMissingImageId] = useState(null);

  function sendMessage(event) {
    event.preventDefault();

    const prompt = input.trim();
    if (!prompt) {
      return;
    }

    setSelection({
      id: createId(),
      prompt,
      scene: findScene(prompt)
    });
    setMissingImageId(null);
    setInput('');
  }

  const activeScene = selection?.scene;

  return (
    <main className="app-shell">
      <section className="workspace" aria-label="ART.AI">
        <header className="topbar">
          <div>
            <p className="eyebrow">ART SYSTEM</p>
            <h1>ART.AI</h1>
          </div>
          <div className="signal" aria-hidden="true">
            LIVE
          </div>
        </header>

        <section className="stage" aria-label="Selected frame">
          {activeScene && missingImageId !== activeScene.id && (
            <img
              src={activeScene.image}
              alt={activeScene.alt}
              onError={() => setMissingImageId(activeScene.id)}
            />
          )}

          {activeScene && missingImageId === activeScene.id && (
            <div className="media-fallback">Media unavailable</div>
          )}

          {!activeScene && <div className="idle-mark">ART.AI</div>}
        </section>

        <section className="command-panel" aria-label="Input panel">
          <div className="selected-phrase" aria-live="polite">
            {activeScene?.phrase || ''}
          </div>

          <form className="prompt-form" onSubmit={sendMessage}>
            <input
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Введите запрос"
              aria-label="Scene request"
              autoComplete="off"
            />
            <button type="submit">Ввод</button>
          </form>
        </section>
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
