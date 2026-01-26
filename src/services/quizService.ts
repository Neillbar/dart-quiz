import { db } from '@/lib/firebase';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';

export interface QuizOption {
  id: number;
  name: string;
  darts: number;
  values: number[];
  isNoOutshot?: boolean;
  createdAt?: Date;
}

export async function fetchQuizOptions(): Promise<QuizOption[]> {
  try {
    const quizCollection = collection(db, 'dartQuizOptions');
    // Try without orderBy first to see if that's the issue
    const querySnapshot = await getDocs(quizCollection);
    
    
    const quizOptions: QuizOption[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      // Ensure name is a string
      const name = String(data.name || doc.id || '');
      
      quizOptions.push({
        id: parseInt(doc.id) || 0,
        name: name,
        darts: data.darts || 0,
        values: data.values || [],
        isNoOutshot: data.isNoOutshot || false,
        createdAt: data.createdAt?.toDate()
      });
    });
    
    // Sort by id after fetching
    quizOptions.sort((a, b) => a.id - b.id);
    
    return quizOptions;
  } catch (error) {
    throw error;
  }
}

export async function getRandomQuizQuestions(count: number = 10): Promise<QuizOption[]> {
  const allOptions = await fetchQuizOptions();
  
  
  if (allOptions.length === 0) {
    return [];
  }
  
  // Filter out NO OUTSHOT options for regular questions, and exclude numbers 1-60
  const validOptions = allOptions.filter(option => !option.isNoOutshot && option.darts > 0 && option.id > 60);

  // Also include some NO OUTSHOT questions (but only those above 60)
  const noOutshotOptions = allOptions.filter(option => (option.isNoOutshot || option.darts === 0) && option.id > 60);
  
  
  if (validOptions.length === 0) {
    return [];
  }
  
  // If count is 0, return all questions shuffled
  if (count === 0) {
    // Combine all questions and shuffle
    const allQuestions = [...validOptions, ...noOutshotOptions];
    return allQuestions.sort(() => Math.random() - 0.5);
  }
  
  // Calculate how many NO OUTSHOT questions to include (roughly 10-20% of total)
  const noOutshotCount = noOutshotOptions.length > 0 ? Math.max(1, Math.floor(count * 0.15)) : 0;
  const regularCount = count - noOutshotCount;
  
  // Shuffle and select regular questions
  const shuffled = [...validOptions].sort(() => Math.random() - 0.5);
  const selectedValid = shuffled.slice(0, Math.min(regularCount, validOptions.length));
  
  // Select random NO OUTSHOT questions if available
  const selectedNoOutshot = noOutshotCount > 0 && noOutshotOptions.length > 0
    ? [...noOutshotOptions].sort(() => Math.random() - 0.5).slice(0, Math.min(noOutshotCount, noOutshotOptions.length))
    : [];
  
  // Combine and shuffle final questions
  const questions = [...selectedValid, ...selectedNoOutshot];
  return questions.sort(() => Math.random() - 0.5);
}