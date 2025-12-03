import dotenv from 'dotenv'
import { supabase } from '../lib/supabase.js'

dotenv.config()

async function main() {
  if (!supabase) {
    console.error('Supabase not configured')
    process.exit(1)
  }

  const today = new Date().toISOString().split('T')[0]

  const { data: existing } = await supabase
    .from('challenges')
    .select('id')
    .eq('is_daily', true)
    .eq('challenge_date', today)
    .single()

  if (existing) {
    console.log('Daily challenge already exists:', existing.id)
    process.exit(0)
  }

  const { data: challenge, error: challengeError } = await supabase
    .from('challenges')
    .insert([
      {
        title: 'Daily Trivia',
        description: 'A quick set of questions for today',
        category: 'general',
        difficulty: 'easy',
        time_limit: 10,
        is_daily: true,
        challenge_date: today,
      },
    ])
    .select()
    .single()

  if (challengeError || !challenge) {
    console.error('Failed to create challenge', challengeError)
    process.exit(1)
  }

  const questionsInput = [
    {
      challenge_id: challenge.id,
      question_text: 'Which planet is known as the Red Planet?',
      question_type: 'multiple_choice',
      order_index: 1,
      points_value: 10,
    },
    {
      challenge_id: challenge.id,
      question_text: 'What is the capital of France?',
      question_type: 'multiple_choice',
      order_index: 2,
      points_value: 10,
    },
    {
      challenge_id: challenge.id,
      question_text: 'How many continents are there?',
      question_type: 'multiple_choice',
      order_index: 3,
      points_value: 10,
    },
    {
      challenge_id: challenge.id,
      question_text: 'What gas do plants absorb from the atmosphere?',
      question_type: 'multiple_choice',
      order_index: 4,
      points_value: 10,
    },
    {
      challenge_id: challenge.id,
      question_text: 'Which ocean is the largest?',
      question_type: 'multiple_choice',
      order_index: 5,
      points_value: 10,
    },
  ]

  const { data: questions, error: questionsError } = await supabase
    .from('questions')
    .insert(questionsInput)
    .select()

  if (questionsError || !questions || questions.length === 0) {
    console.error('Failed to create questions', questionsError)
    process.exit(1)
  }

  const qMap = new Map<string, { id: string; order_index: number }>()
  const sortedQuestions = (questions as Array<{ id: string; order_index: number }>).sort(
    (a, b) => a.order_index - b.order_index,
  )
  sortedQuestions.forEach((q) => qMap.set(String(q.order_index), q))

  const answersInput = [
    { question_id: qMap.get('1').id, answer_text: 'Mars', order_index: 1, is_correct: true },
    { question_id: qMap.get('1').id, answer_text: 'Venus', order_index: 2, is_correct: false },
    { question_id: qMap.get('1').id, answer_text: 'Jupiter', order_index: 3, is_correct: false },
    { question_id: qMap.get('1').id, answer_text: 'Saturn', order_index: 4, is_correct: false },

    { question_id: qMap.get('2').id, answer_text: 'Paris', order_index: 1, is_correct: true },
    { question_id: qMap.get('2').id, answer_text: 'Rome', order_index: 2, is_correct: false },
    { question_id: qMap.get('2').id, answer_text: 'Berlin', order_index: 3, is_correct: false },
    { question_id: qMap.get('2').id, answer_text: 'Madrid', order_index: 4, is_correct: false },

    { question_id: qMap.get('3').id, answer_text: '7', order_index: 1, is_correct: true },
    { question_id: qMap.get('3').id, answer_text: '6', order_index: 2, is_correct: false },
    { question_id: qMap.get('3').id, answer_text: '5', order_index: 3, is_correct: false },
    { question_id: qMap.get('3').id, answer_text: '8', order_index: 4, is_correct: false },

    { question_id: qMap.get('4').id, answer_text: 'Carbon Dioxide', order_index: 1, is_correct: true },
    { question_id: qMap.get('4').id, answer_text: 'Oxygen', order_index: 2, is_correct: false },
    { question_id: qMap.get('4').id, answer_text: 'Nitrogen', order_index: 3, is_correct: false },
    { question_id: qMap.get('4').id, answer_text: 'Hydrogen', order_index: 4, is_correct: false },

    { question_id: qMap.get('5').id, answer_text: 'Pacific Ocean', order_index: 1, is_correct: true },
    { question_id: qMap.get('5').id, answer_text: 'Atlantic Ocean', order_index: 2, is_correct: false },
    { question_id: qMap.get('5').id, answer_text: 'Indian Ocean', order_index: 3, is_correct: false },
    { question_id: qMap.get('5').id, answer_text: 'Arctic Ocean', order_index: 4, is_correct: false },
  ]

  const { error: answersError } = await supabase
    .from('answers')
    .insert(answersInput)

  if (answersError) {
    console.error('Failed to create answers', answersError)
    process.exit(1)
  }

  console.log('Seeded daily challenge:', challenge.id)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
