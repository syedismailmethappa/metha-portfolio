/**
 * Personal content for the whole site.
 * Update this file to change your name, links, portrait, projects, skills, and timeline.
 *
 * Add only real education and certification details. Each entry uses this shape:
 * {
 *   title: 'Role, degree, or certificate',
 *   organization: 'Company, school, or issuer',
 *   location: 'City',
 *   start: '2024',
 *   end: '2025',
 *   summary: 'One or two sentences.',
 * }
 *
 * Project links: set github and demo to full URLs, or leave them as empty strings.
 * Portrait: put an image in frontend/public and set portrait to '/your-photo.jpg'.
 * CV: replace frontend/public/cv.pdf, or change cvUrl.
 */

const site = {
  name: 'SYED ISMAIL METHAPPA',
  role: 'Python Full Stack Developer',
  location: 'Chennai, Tamil Nadu, India',
  email: 'ismailmethappa@gmail.com',
  available: true,
  availabilityLabel: 'Open to opportunities',
  github: 'https://github.com/syedismailmethappa/myportfolio',
  linkedin: 'https://www.linkedin.com/in/syed-ismail-methappa-undefined-8a1663457/',
  cvUrl: '/cv.pdf',
  portrait: '/syed-ismail-methappa-portfolio.jpeg',
  intro:
    'I design and ship web applications end to end, from the interface people touch to the APIs and databases underneath.',
  about: {
    summary:
      'I am a Python Full Stack Developer based in India. I build responsive web applications with React and Django, and I care about accessibility, clear structure, and software that stays dependable after launch.',
    journeyTitle: 'Developer journey',
    journey:
      'I enjoy working across the full stack: shaping clear interfaces, building dependable APIs, and keeping codebases easy to understand and evolve.',
    objectivesTitle: 'Career objectives',
    objectives: [
      {
        title: 'Clear interfaces',
        text: 'Build screens that stay readable, fast, and accessible on every device.',
      },
      {
        title: 'Reliable APIs',
        text: 'Design backends that are predictable for the people and products that depend on them.',
      },
      {
        title: 'Maintainable code',
        text: 'Leave projects smaller and easier to change than I found them.',
      },
    ],
  },
  skills: {
    frontend: {
      title: 'Frontend',
      summary: 'Layout, interaction, and the details people notice.',
      items: [
        {
          name: 'HTML',
          icon: 'Code2',
          language: 'html',
          example: `<form action="/contact" method="post">
  <label for="email">Email</label>
  <input id="email" name="email" type="email" required />
  <button type="submit">Send</button>
</form>`,
        },
        {
          name: 'CSS',
          icon: 'Palette',
          language: 'css',
          example: `.card {
  display: grid;
  gap: 1rem;
  padding: 1.5rem;
  border-radius: 1rem;
}`,
        },
        {
          name: 'JavaScript',
          icon: 'Braces',
          language: 'javascript',
          example: `function greet(name) {
  return "Hello, " + name
}

console.log(greet("Developer"))`,
        },
        {
          name: 'React',
          icon: 'Atom',
          language: 'jsx',
          example: `function Welcome({ name }) {
  return <h1>Hello, {name}</h1>
}`,
        },
        {
          name: 'Tailwind CSS',
          icon: 'Wind',
          language: 'jsx',
          example: `<button className="rounded-lg bg-red-600 px-4 py-2 text-white">
  Contact me
</button>`,
        },
      ],
    },
    backend: {
      title: 'Backend',
      summary: 'APIs and server-side application logic.',
      items: [
        {
          name: 'Python',
          icon: 'TerminalSquare',
          language: 'python',
          example: `def greet(name: str) -> str:
    return f"Hello, {name}!"

print(greet("Developer"))`,
        },
        {
          name: 'Django',
          icon: 'Server',
          language: 'python',
          example: `from django.db import models

class Message(models.Model):
    email = models.EmailField()
    body = models.TextField()`,
        },
        {
          name: 'Django REST Framework',
          icon: 'Workflow',
          language: 'python',
          example: `from rest_framework import serializers

class ContactSerializer(serializers.Serializer):
    email = serializers.EmailField()
    message = serializers.CharField(max_length=2000)`,
        },
        {
          name: 'REST APIs',
          icon: 'Cable',
          language: 'javascript',
          example: `const response = await fetch("/api/health/")

if (!response.ok) {
  throw new Error("Request failed")
}

const data = await response.json()
console.log(data)`,
        },
      ],
    },
    tools: {
      title: 'Database and Tools',
      summary: 'Data stores and the tools around the work.',
      items: [
        {
          name: 'PostgreSQL',
          icon: 'Database',
          language: 'sql',
          example: `CREATE TABLE messages (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email TEXT NOT NULL
);`,
        },
        {
          name: 'MySQL',
          icon: 'Database',
          language: 'sql',
          example: `CREATE TABLE messages (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(254) NOT NULL
);`,
        },
        {
          name: 'SQLite',
          icon: 'Database',
          language: 'sql',
          example: `CREATE TABLE messages (
    id INTEGER PRIMARY KEY,
    email TEXT NOT NULL
);`,
        },
        {
          name: 'Git',
          icon: 'GitBranch',
          language: 'shell',
          example: `git add .
git commit -m "Add a feature"
git push origin main`,
        },
        {
          name: 'GitHub',
          icon: 'Github',
          language: 'yaml',
          example: `name: Build
on: [push, pull_request]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - run: npm run build`,
        },
        {
          name: 'Postman',
          icon: 'Send',
          language: 'http',
          example: `POST {{baseUrl}}/api/contact/
Content-Type: application/json

{
  "name": "Ada",
  "email": "ada@example.com",
  "subject": "Hello",
  "message": "I would like to connect."
}`,
        },
      ],
    },
  },
  projects: [
    {
      id: 'instapilot',
      title: 'InstaPilot AI',
      summary:
        'Multi-tenant SaaS for connecting Instagram professional accounts and automating customer conversations with Claude AI, real-time messaging, background workers, and Razorpay billing.',
      stack: [
        'React',
        'TypeScript',
        'Django REST Framework',
        'Django Channels',
        'Celery',
        'PostgreSQL',
      ],
      github: 'https://github.com/syedismailmethappa/MethaAi',
      demo: 'https://instapilot-nknd.onrender.com/',
      image: '/projects/instapilot-preview.jpg',
      accent: ['#7F1D1D', '#EF4444'],
      featured: true,
    },
    {
      id: 'daily-365',
      title: 'Daily 365',
      summary:
        'Employee attendance and HR portal with leave workflows, work schedules, analytics charts, Row Level Security, and Brevo transactional email via Supabase Edge Functions.',
      stack: ['React', 'Tailwind CSS', 'Supabase', 'PostgreSQL', 'Recharts', 'Three.js'],
      github: 'https://github.com/syedismailmethappa/Daily-365',
      demo: 'https://syedismailmethappa.github.io/Daily-365/',
      image: '/projects/daily-365-preview.jpg',
      accent: ['#0F2A2E', '#22D3EE'],
      featured: false,
    },
    {
      id: 'fullstack-dealshop',
      title: 'ShopSpot Showcase',
      summary:
        'Full-stack e-commerce storefront paired with a Django REST API backend featuring PostgreSQL support, Gunicorn, and WhiteNoise deployment configuration.',
      stack: ['React', 'TypeScript', 'Django', 'Django REST Framework', 'PostgreSQL'],
      github: 'https://github.com/syedismailmethappa/fullstack-dealshop',
      demo: '',
      image: '/projects/shopspot-preview.jpg',
      accent: ['#2F2416', '#AF8D4F'],
      featured: false,
    },
    {
      id: 'teakadi',
      title: 'Kōcha & Co.',
      summary:
        'Full-stack Django tea house storefront combining a glassmorphism menu with a staff admin dashboard for editing items, uploading photos, and reviewing contact enquiries.',
      stack: ['Python', 'Django', 'Pillow', 'HTML', 'CSS'],
      github: 'https://github.com/syedismailmethappa/teakadi',
      demo: '',
      image: '/projects/kocha-preview.jpg',
      accent: ['#1F2A1C', '#8CA87A'],
      featured: false,
    },
    {
      id: 'student-portal-login',
      title: 'Student Portal Login',
      summary:
        'A student sign-in experience built with React, Supabase authentication, and Brevo email delivery.',
      stack: ['React', 'Supabase', 'Brevo'],
      github: 'https://github.com/syedismailmethappa/mohammed',
      demo: 'https://syedismailmethappa.github.io/mohammed/',
      image: '/projects/student-portal-preview.jpg',
      accent: ['#312E81', '#7C3AED'],
      featured: false,
    },
    {
      id: 'tasks',
      title: 'Task Management Application',
      summary:
        'A focused task workspace for creating, updating, completing, and removing tasks.',
      stack: ['React', 'Django', 'Django REST Framework', 'SQLite'],
      github: 'https://github.com/syedismailmethappa/tudo',
      demo: '',
      image: '/projects/task-workspace-preview.jpg',
      accent: ['#171510', '#6E512B'],
      featured: false,
    },
    {
      id: 'portfolio',
      title: 'Portfolio Website',
      summary:
        'A personal portfolio featuring an interactive 3D hero, selected projects, and a contact form connected to a Django REST API.',
      stack: ['React', 'Tailwind CSS', 'Three.js', 'Django', 'Django REST Framework'],
      github: 'https://github.com/syedismailmethappa/metha-portfolio',
      demo: '',
      image: '/projects/portfolio-3d-preview.jpg',
      accent: ['#11100D', '#C6A86B'],
      featured: false,
    },
  ],
  timeline: {
    note: 'Education and certification details from my academic and training background.',
    education: [
      {
        title: 'Bachelor of Computer Application (BCA)',
        organization: 'Mar Gregorios College of Arts and Science',
        start: 'Jul 2022',
        end: 'May 2025',
        summary: 'University of Madras (UG) · CGPA: 7.02',
      },
      {
        title: 'Class XII',
        organization: 'Harvard Hi-tech Matric Higher Secondary School',
        start: 'Jun 2021',
        end: 'May 2022',
        summary: 'Percentage: 63%',
      },
      {
        title: 'Class X',
        organization: 'Harvard Hi-tech Matric Higher Secondary School',
        start: 'Jun 2019',
        end: 'May 2020',
        summary: 'Percentage: 77%',
      },
    ],
    certifications: [
      {
        title: 'Python Full Stack with JS & React',
        organization: 'FITA Training & Placement',
        location: 'Anna Nagar, Chennai',
        start: 'Sep 2025',
        summary: 'Certificate of Excellence for completing the 3.5-month training program.',
        image: '/certificates/certificate-fita.jpeg',
        imageAlt: 'FITA Certificate of Excellence for Python Full Stack with JS and React training.',
      },
    ],
  },
}

export default site

export const SECTION_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'experience', label: 'Education' },
  { id: 'contact', label: 'Contact' },
]
