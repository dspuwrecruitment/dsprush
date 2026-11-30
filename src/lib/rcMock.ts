import { classStanding } from './classStanding'
import { DEMO_CANDIDATES } from './demoData'
import type { RcApplicationInput } from './rcTest'

// Mock applications for the RC test flow, paired by name/email with the fake
// Test candidates. Entirely made up.

export const MOCK_RC_MEMBERS = ['Jordan Ellis', 'Priya Raman', 'Marcus Webb', 'Sofia Alvarez', 'Ben Katz', 'Tasha Nguyen']

const INVOLVEMENTS = [
  'Husky Finance Club — general member, attend weekly stock pitches. Residence Hall Council — floor representative. Part-time barista at a campus cafe.',
  'Intramural soccer — midfielder. Habitat for Humanity UW — volunteer on build days. Tutor for intro econ through the Odegaard Writing Center.',
  'Asian Student Commission — outreach committee member. Marketing intern at a family-owned restaurant. Church youth group — peer mentor.',
  'Consulting Club — case team member. UW Cheer — flyer, 10 hours a week. Research assistant in a behavioral economics lab.',
  'Accounting Society — member. Food bank volunteer every other Saturday. Works 15 hours a week at a campus bookstore.',
  'Student government — freshman senator. Debate club — member. Founded a small reselling business for thrifted clothing.',
  'Rowing club — novice rower. Math peer tutor. Hospital volunteer at the front desk on weekends.',
  'Entrepreneurship club — event planning. Campus tour guide. Family business bookkeeping, about 5 hours a week.',
]

const COMMUNITIES = [
  'My neighborhood church and the small business owners I grew up around taught me that opportunity is passed hand to hand. I would bring that same habit of showing up for people, especially newer members, and make sure no one feels like they are figuring the business world out alone.',
  'As a first-generation college student I relied on mentors who explained things nobody had explained to me. That shaped how I think about professional development: it should be shared openly. I would contribute by organizing informal prep sessions and offering what I have learned about recruiting.',
  'Growing up in a bilingual household and volunteering at a community center made me comfortable working across different perspectives. In DSP I would help bridge groups of friends who might not otherwise meet and push events to include people from different backgrounds.',
  'My high school robotics team taught me to value teammates with different strengths. The mentors who coached us stayed after practice for hours. I want to carry that generosity into DSP by supporting newer members through their first interviews and projects.',
  'Working at my family restaurant showed me how much a community depends on trust and consistency. I would bring that work ethic and a focus on follow-through, and I want to learn from brothers who have built careers in business.',
  'Tutoring younger students in my town showed me how much confidence grows when someone believes in you. I would bring patience and encouragement to DSP and help create a supportive environment for professional growth.',
]

const GOALS = [
  'I want to work in investment banking after graduation because I enjoy breaking down how companies create value. So far I have joined a finance club, completed an online valuation course, and reached out to three alumni for informal chats.',
  'My goal is to start a sustainable apparel business. I am pursuing it because I saw how much waste my family closet generated. I have sold over 200 secondhand items online and am learning basic accounting to track margins.',
  'I plan to become a CPA and eventually advise small businesses. I like the clarity of numbers and helping owners make confident decisions. I am enrolled in the accounting sequence and earned a bookkeeping certificate over the summer.',
  'I want to pursue a career in economic policy. I am drawn to how incentives shape behavior. This year I started helping in a research lab, learned to clean data in R, and plan to apply for a policy internship.',
  'My goal is to land a marketing internship by next summer. I enjoy telling a story about a product. I run social media for a student org, grew its following by 40 percent, and am building a small portfolio.',
  'I want to run a 10K and, more importantly, learn to stay consistent with hard things. I started with a mile in September and now run three times a week. It is teaching me discipline I want to bring to school.',
]

const WHY = [
  'I want a community that takes professional growth as seriously as friendship. After talking to two brothers at the info session, I was impressed by how openly they shared what they had learned. I want to grow alongside people like that and give back.',
  'DSP stood out because of the mix of business focus and genuine social connection. I am looking for mentors, accountability, and a group of people who will push me to take on opportunities I might otherwise talk myself out of.',
  'Being new to campus, I want a place that feels like a home base. DSP\'s emphasis on service and professional development matches what I value. I hope to contribute through event planning and by being a reliable teammate.',
  'I am looking for a professional community that is not just a resume line. The brothers I met cared about each other\'s success and that is rare. I would like to learn from older members and eventually be that person for someone else.',
  'I want to surround myself with driven people who are also kind. DSP\'s alumni network and the focus on leadership are big draws, but what convinced me was how welcoming everyone was during rush events.',
]

function pick<T>(items: T[], i: number, salt: number): T {
  return items[(i * 3 + salt) % items.length]
}

export function buildMockApplications(): RcApplicationInput[] {
  return DEMO_CANDIDATES.map((c, i) => ({
    first_name: c.first_name,
    last_name: c.last_name,
    email: c.email,
    year_in_school: classStanding(c.grad_year),
    grad_date: [c.grad_quarter, c.grad_year].filter(Boolean).join(' '),
    major: c.major,
    involvements: pick(INVOLVEMENTS, i, 1),
    q_communities: pick(COMMUNITIES, i, 2),
    q_goal: pick(GOALS, i, 0),
    q_why: pick(WHY, i, 4),
    gpa: (3.2 + ((i * 37) % 80) / 100).toFixed(2),
    rushed_prior: i % 9 === 4 ? 'Yes' : 'No',
  }))
}
