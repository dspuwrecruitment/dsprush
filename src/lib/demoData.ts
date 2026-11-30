import type { Candidate } from './types'

// Fake candidates for the password-protected "Test" list. These live only in
// the client bundle — nothing here is ever read from or written to Supabase.

// Plain person-outline avatar (head + shoulders) used as every fake photo.
const AVATAR_SVG =
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'>" +
  "<rect width='100' height='100' fill='#e4e4e7'/>" +
  "<g fill='none' stroke='#71717a' stroke-width='3.5' stroke-linecap='round'>" +
  "<circle cx='50' cy='38' r='15'/>" +
  "<path d='M20 92c0-18 13-28 30-28s30 10 30 28'/>" +
  "</g></svg>"

const AVATAR_URL = `data:image/svg+xml;utf8,${encodeURIComponent(AVATAR_SVG)}`

const RAW: [string, string, string, number, 'Fall' | 'Winter' | 'Spring' | 'Summer'][] = [
  ['Ethan', 'Park', 'Business Administration', 2030, 'Spring'],
  ['Maya', 'Patel', 'Economics', 2030, 'Spring'],
  ['Lucas', 'Nguyen', 'Business Administration', 2030, 'Spring'],
  ['Olivia', 'Martinez', 'Accounting', 2030, 'Spring'],
  ['Noah', 'Kim', 'Economics', 2030, 'Spring'],
  ['Sophia', 'Chen', 'Marketing', 2030, 'Spring'],
  ['Jayden', 'Williams', 'Business Administration', 2030, 'Spring'],
  ['Ava', 'Thompson', 'Information Systems', 2030, 'Spring'],
  ['Daniel', 'Rossi', 'Economics', 2030, 'Spring'],
  ['Grace', 'Liu', 'Business Administration', 2030, 'Spring'],
  ['Aiden', 'Singh', 'Accounting', 2030, 'Spring'],
  ['Emma', 'Johnson', 'Business Administration', 2029, 'Spring'],
  ['Liam', 'Tran', 'Economics', 2029, 'Spring'],
  ['Chloe', 'Garcia', 'Marketing', 2029, 'Winter'],
  ['Owen', 'Brooks', 'Business Administration', 2029, 'Spring'],
  ['Isabella', 'Nakamura', 'Accounting', 2029, 'Spring'],
  ['Caleb', 'Anderson', 'Economics', 2029, 'Spring'],
  ['Mia', 'Hernandez', 'Information Systems', 2029, 'Spring'],
  ['Nathan', 'Cho', 'Business Administration', 2029, 'Spring'],
  ['Zoe', 'Fischer', 'Economics', 2029, 'Spring'],
  ['Ryan', 'Dang', 'Accounting', 2029, 'Spring'],
  ['Hannah', 'Lee', 'Business Administration', 2028, 'Spring'],
  ['Marcus', 'Reyes', 'Economics', 2028, 'Spring'],
  ['Priya', 'Shah', 'Information Systems', 2028, 'Spring'],
  ['Tyler', 'Bennett', 'Marketing', 2028, 'Spring'],
]

export const DEMO_CANDIDATES: Candidate[] = RAW.map(([first, last, major, year, quarter], i) => ({
  id: `demo-${i + 1}`,
  first_name: first,
  last_name: last,
  email: `${first}.${last}@example.com`.toLowerCase(),
  major,
  grad_year: year,
  grad_quarter: quarter,
  photo_url: AVATAR_URL,
  created_at: '2026-01-01T00:00:00Z',
  is_coffee_chat: false,
  is_rush_candidate: false,
})).sort((a, b) => a.first_name.localeCompare(b.first_name))
