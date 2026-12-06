export interface MotivationQuote {
  text: string
  author: string
}

export type AgeGroup = 'kids' | 'teens' | 'youngAdults' | 'adults' | 'seniors' | 'default'

export const MOTIVATION_QUOTES: Record<AgeGroup, MotivationQuote[]> = {
  kids: [
    { text: 'Believe you can and you’re halfway there.', author: 'Theodore Roosevelt' },
    { text: 'You are braver than you believe, stronger than you seem.', author: 'A.A. Milne' },
    { text: 'Every day is a chance to learn something new.', author: 'Unknown' },
    { text: 'The future belongs to those who believe in their dreams.', author: 'Eleanor Roosevelt' },
  ],
  teens: [
    { text: 'The only way to do great work is to love what you do.', author: 'Steve Jobs' },
    { text: 'Don’t watch the clock; do what it does. Keep going.', author: 'Sam Levenson' },
    { text: 'Dream big and dare to fail.', author: 'Norman Vaughan' },
    { text: 'Your limitation is only your imagination.', author: 'Unknown' },
  ],
  youngAdults: [
    { text: 'It always seems impossible until it’s done.', author: 'Nelson Mandela' },
    { text: 'Success is not final, failure is not fatal: it is the courage to continue that counts.', author: 'Winston Churchill' },
    { text: 'Act as if what you do makes a difference. It does.', author: 'William James' },
    { text: 'The future belongs to those who believe in the beauty of their dreams.', author: 'Eleanor Roosevelt' },
  ],
  adults: [
    { text: 'It’s never too late to be what you might have been.', author: 'George Eliot' },
    { text: 'The best time to plant a tree was 20 years ago. The second best time is now.', author: 'Chinese Proverb' },
    { text: 'What lies behind us and before us are tiny matters compared to what lies within us.', author: 'Ralph Waldo Emerson' },
    { text: 'Life is what happens when you’re busy making other plans.', author: 'John Lennon' },
  ],
  seniors: [
    { text: 'Age is an issue of mind over matter. If you don’t mind, it doesn’t matter.', author: 'Mark Twain' },
    { text: 'You don’t stop laughing because you grow old; you grow old because you stop laughing.', author: 'George Bernard Shaw' },
    { text: 'The best is yet to be.', author: 'Robert Browning' },
    { text: 'Wrinkles should merely indicate where smiles have been.', author: 'Mark Twain' },
  ],
  default: [
    { text: 'The only way to do great work is to love what you do.', author: 'Steve Jobs' },
    { text: 'Believe you can and you’re halfway there.', author: 'Theodore Roosevelt' },
    { text: 'It always seems impossible until it’s done.', author: 'Nelson Mandela' },
  ],
}

export const getAgeGroup = (age: number | null): AgeGroup => {
  if (age === null) return 'default'
  if (age < 13) return 'kids'
  if (age < 20) return 'teens'
  if (age < 36) return 'youngAdults'
  if (age < 56) return 'adults'
  return 'seniors'
}

export const getAge = (birthday?: string | null): number | null => {
  if (!birthday) return null
  const birthDate = new Date(birthday)
  if (Number.isNaN(birthDate.getTime())) return null

  const today = new Date()
  let age = today.getFullYear() - birthDate.getFullYear()
  const monthDiff = today.getMonth() - birthDate.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--
  }
  return age >= 0 ? age : null
}

/** Pick a quote for the given age, stable for the day so it doesn't change on every render */
export const getQuoteOfTheDay = (age: number | null): MotivationQuote => {
  const group = getAgeGroup(age)
  const quotes = MOTIVATION_QUOTES[group]
  const dayOfYear = Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24)
  )
  return quotes[dayOfYear % quotes.length]
}
