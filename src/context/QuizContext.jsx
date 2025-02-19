import { createContext, useState, useEffect } from "react";
import questions from "../data/questions.json";

export const QuizContext = createContext();

export const QuizProvider = ({ children }) => {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [timeLeft, setTimeLeft] = useState(30);
  const [quizHistory, setQuizHistory] = useState([]);

  // Timer logic
  useEffect(() => {
    if (selectedAnswer !== null) return; // Stop timer if answer is selected

    if (timeLeft === 0) {
      nextQuestion();
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, selectedAnswer]);

  // Save quiz history when quiz is completed
  useEffect(() => {
    if (currentQuestion === questions.length) {
      saveQuizHistory(score);
    }
  }, [currentQuestion]);

  // Move to next question
  const nextQuestion = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion((prev) => prev + 1);
      setSelectedAnswer(null);
      setTimeLeft(30);
    }
  };

  // Check answer
  const checkAnswer = (answer) => {
    if (selectedAnswer !== null) return;

    if (answer === questions[currentQuestion].answer) {
      setScore((prev) => prev + 1);
    }
    setSelectedAnswer(answer);

    setTimeout(() => {
      nextQuestion();
    }, 1000);
  };

  // Restart quiz
  const restartQuiz = () => {
    setCurrentQuestion(0);
    setScore(0);
    setSelectedAnswer(null);
    setTimeLeft(30);
  };

  // Save quiz history using IndexedDB
  const saveQuizHistory = async (finalScore) => {
    const dbName = "QuizAppDB";
    const storeName = "quizHistory";

    const openRequest = indexedDB.open(dbName, 1);

    openRequest.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(storeName)) {
        db.createObjectStore(storeName, { keyPath: "id", autoIncrement: true });
      }
    };

    openRequest.onsuccess = (event) => {
      const db = event.target.result;
      const transaction = db.transaction(storeName, "readwrite");
      const store = transaction.objectStore(storeName);
      const quizData = {
        date: new Date().toLocaleString(),
        score: finalScore, // Ensure correct final score
        totalQuestions: questions.length,
      };
      store.add(quizData);

      // Update local state
      setQuizHistory((prev) => [...prev, quizData]);
    };

    openRequest.onerror = (event) => {
      console.error("IndexedDB error:", event.target.error);
    };
  };

  return (
    <QuizContext.Provider
      value={{
        questions,
        currentQuestion,
        score,
        selectedAnswer,
        timeLeft,
        quizHistory,
        nextQuestion,
        checkAnswer,
        restartQuiz,
      }}
    >
      {children}
    </QuizContext.Provider>
  );
};
