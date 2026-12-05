import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../components/useDocumentTitle';
import { useLang, useT } from '../i18n/LanguageContext';
import { getExhibit, getRoomExhibits, getRooms } from '../data/museum';
import { traverseePath } from '../routes';
import { firstSentence, generateQuiz } from '../traversee/quiz';
import type { QuizQuestion } from '../traversee/quiz';
import { readBestScore, writeBestScore } from '../traversee/storage';

function createSeed(): number {
  return Math.floor(Math.random() * 0x1_0000_0000);
}

function answerLabel(question: QuizQuestion, choice: string, t: ReturnType<typeof useT>): string {
  if (question.type === 'room') {
    return t.roomNames[choice as keyof typeof t.roomNames] ?? choice;
  }
  if (question.type === 'era') {
    return choice === 'future' ? t.quiz.future : t.quiz.past;
  }
  return choice;
}

export function QuizPage() {
  const t = useT();
  const lang = useLang();
  useDocumentTitle(t.quiz.title);
  const [seed, setSeed] = useState(createSeed);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [answer, setAnswer] = useState<string | null>(null);
  const [bestScore, setBestScore] = useState(readBestScore);
  const questionHeadingRef = useRef<HTMLHeadingElement>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const questions = useMemo(
    () => generateQuiz(getExhibits(), getRooms(), lang, seed),
    [lang, seed],
  );
  const question = questions[questionIndex];
  const exhibit = question ? getExhibit(question.exhibitId) : undefined;
  const isFinished = questionIndex >= questions.length && questions.length > 0;

  useEffect(() => {
    if (!isFinished || (bestScore !== null && score <= bestScore)) return;
    writeBestScore(score);
    setBestScore(score);
  }, [bestScore, isFinished, score]);

  useEffect(() => {
    if (isFinished) {
      resultHeadingRef.current?.focus();
    } else {
      questionHeadingRef.current?.focus();
    }
  }, [isFinished, questionIndex]);

  function choose(choice: string) {
    if (!question || answer !== null) return;
    setAnswer(choice);
    if (choice === question.correctChoice) setScore((current) => current + 1);
  }

  function nextQuestion() {
    setQuestionIndex((current) => current + 1);
    setAnswer(null);
  }

  function replay() {
    const nextSeed = createSeed();
    setSeed((current) => (nextSeed === current ? current + 1 : nextSeed));
    setQuestionIndex(0);
    setScore(0);
    setAnswer(null);
  }

  if (isFinished) {
    const ratio = score / questions.length;
    const badge = ratio < 0.5
      ? t.quiz.badgeApprentice
      : ratio < 0.8
        ? t.quiz.badgeKeeper
        : t.quiz.badgeMemory;

    return (
      <section className="section quiz-page">
        <h1 className="page-title">{t.quiz.title}</h1>
        <div className="panel quiz-result">
          <h2 ref={resultHeadingRef} className="panel__title" tabIndex={-1}>
            {badge}
          </h2>
          <p>{t.quiz.score(score, questions.length)}</p>
          {bestScore !== null ? <p>{t.quiz.bestScore(bestScore)}</p> : null}
          <button type="button" className="button button--primary" onClick={replay}>
            {t.quiz.replay}
          </button>
        </div>
        <div className="actions">
          <Link to={traverseePath} className="button button--ghost">{t.quiz.back}</Link>
        </div>
      </section>
    );
  }

  if (!question || !exhibit) {
    return (
      <section className="section quiz-page">
        <h1 className="page-title">{t.quiz.title}</h1>
        <p className="section__intro">{t.quiz.empty}</p>
        <Link to={traverseePath} className="button button--ghost">{t.quiz.back}</Link>
      </section>
    );
  }

  const questionText = question.type === 'year'
    ? t.quiz.questionYear(exhibit.title[lang])
    : question.type === 'room'
      ? t.quiz.questionRoom(exhibit.title[lang])
      : t.quiz.questionEra(exhibit.title[lang]);
  const correct = answer === question.correctChoice;
  const correctLabel = answerLabel(question, question.correctChoice, t);

  return (
    <section className="section quiz-page">
      <h1 className="page-title">{t.quiz.title}</h1>
      <p className="section__intro">{t.quiz.intro}</p>
      <section className="panel quiz-card" aria-labelledby="quiz-question">
        <p className="quiz-progress" aria-live="polite">
          {t.quiz.progress(questionIndex + 1, questions.length)}
        </p>
        <h2
          ref={questionHeadingRef}
          id="quiz-question"
          className="panel__title"
          tabIndex={-1}
        >
          {questionText}
        </h2>
        <div className="quiz-choices">
          {question.choices.map((choice) => {
            const isCorrect = choice === question.correctChoice;
            const isSelected = choice === answer;
            return (
              <button
                key={choice}
                type="button"
                className={`button quiz-choice${answer !== null && isCorrect ? ' quiz-choice--correct' : ''}${isSelected && !isCorrect ? ' quiz-choice--incorrect' : ''}`}
                onClick={() => choose(choice)}
                aria-disabled={answer !== null}
                aria-pressed={isSelected}
              >
                {answerLabel(question, choice, t)}
              </button>
            );
          })}
        </div>
        {answer !== null ? (
          <div role="status" aria-live="polite" className="quiz-feedback">
            <p><strong>{correct ? t.quiz.correct : t.quiz.incorrect(correctLabel)}</strong></p>
            <p lang={lang}>{firstSentence(exhibit.text[lang])}</p>
            <button type="button" className="button button--primary" onClick={nextQuestion}>
              {t.quiz.next}
            </button>
          </div>
        ) : null}
      </section>
      <div className="actions">
        <Link to={traverseePath} className="button button--ghost">{t.quiz.back}</Link>
      </div>
    </section>
  );
}

function getExhibits() {
  return getRooms().flatMap((room) => getRoomExhibits(room.id));
}
